/* eslint-disable @typescript-eslint/no-explicit-any */
import { router, adminProcedure } from "@/server/trpc"
import { z } from "zod"
import { TRPCError } from "@trpc/server"
import { throwDatabaseError, uniqueStrings } from "@/server/supabase"

function countByKey<T extends string>(values: T[]) {
  return values.reduce<Record<string, number>>((acc, value) => {
    acc[value] = (acc[value] ?? 0) + 1
    return acc
  }, {})
}

export const adminRouter = router({
  getDashboard: adminProcedure.query(async ({ ctx }) => {
    const today = new Date().toISOString().split("T")[0]

    const [
      { count: totalUsers, error: usersError },
      { count: totalRestaurants, error: restaurantsError },
      { count: todayBookings, error: bookingsError },
      { count: pendingRestaurants, error: pendingRestaurantsError },
      { count: pendingRepApplications, error: pendingRepApplicationsError },
    ] = await Promise.all([
      ctx.supabase.from("users").select("*", { count: "exact", head: true }),
      ctx.supabase.from("restaurants").select("*", { count: "exact", head: true }),
      ctx.supabase
        .from("bookings")
        .select("*", { count: "exact", head: true })
        .eq("bookingDate", today),
      ctx.supabase
        .from("restaurants")
        .select("*", { count: "exact", head: true })
        .eq("isVerified", false),
      ctx.supabase
        .from("users")
        .select("*", { count: "exact", head: true })
        .eq("role", "HOTEL_REP")
        .eq("isActive", false),
    ])

    if (usersError) throwDatabaseError(usersError, "Failed to load users")
    if (restaurantsError) throwDatabaseError(restaurantsError, "Failed to load restaurants")
    if (bookingsError) throwDatabaseError(bookingsError, "Failed to load bookings")
    if (pendingRestaurantsError) throwDatabaseError(pendingRestaurantsError, "Failed to load verification queue")
    if (pendingRepApplicationsError) throwDatabaseError(pendingRepApplicationsError, "Failed to load verification queue")

    return {
      totalUsers: totalUsers ?? 0,
      totalRestaurants: totalRestaurants ?? 0,
      todayBookings: todayBookings ?? 0,
      pendingVerifications: (pendingRestaurants ?? 0) + (pendingRepApplications ?? 0),
    }
  }),

  getPendingRepApplications: adminProcedure.query(async ({ ctx }) => {
    const { data: users, error } = await ctx.supabase
      .from("users")
      .select("id, email, fullName, role, isActive, createdAt")
      .eq("role", "HOTEL_REP")
      .eq("isActive", false)
      .order("createdAt", { ascending: false })

    if (error) throwDatabaseError(error, "Failed to load pending applications")

    const userIds = uniqueStrings((users ?? []).map((user: any) => user.id))
    if (userIds.length === 0) {
      return []
    }

    const { data: restaurants, error: restaurantsError } = await ctx.supabase
      .from("restaurants")
      .select("ownerId")
      .in("ownerId", userIds)

    if (restaurantsError) {
      throwDatabaseError(restaurantsError, "Failed to load application records")
    }

    const ownerIdsWithRestaurants = new Set(
      (restaurants ?? []).map((restaurant: any) => restaurant.ownerId)
    )

    return (users ?? []).filter((user: any) => !ownerIdsWithRestaurants.has(user.id))
  }),

  reviewRepApplication: adminProcedure
    .input(
      z.object({
        id: z.string(),
        action: z.enum(["APPROVE", "REJECT"]),
        note: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const { data: user, error: userError } = await ctx.supabase
        .from("users")
        .select("*")
        .eq("id", input.id)
        .maybeSingle()

      if (userError) throwDatabaseError(userError, "Failed to load applicant")
      if (!user) throw new TRPCError({ code: "NOT_FOUND" })
      if (user.role !== "HOTEL_REP") {
        throw new TRPCError({ code: "BAD_REQUEST", message: "User is not a restaurant applicant" })
      }

      if (input.action === "APPROVE") {
        const { data, error } = await ctx.supabase
          .from("users")
          .update({ isActive: true })
          .eq("id", input.id)
          .select("*")
          .single()

        if (error) throwDatabaseError(error, "Failed to approve application")

        const { error: notificationError } = await ctx.supabase
          .from("notifications")
          .insert({
            userId: user.id,
            title: "Restaurant account approved",
            body: input.note || "Your restaurant representative account has been approved. You can now sign in.",
          })

        if (notificationError) {
          throwDatabaseError(notificationError, "Failed to notify applicant")
        }

        return data
      }

      const { data, error } = await ctx.supabase
        .from("users")
        .delete()
        .eq("id", input.id)
        .select("*")
        .single()

      if (error) throwDatabaseError(error, "Failed to reject application")
      return data
    }),

  getUsers: adminProcedure
    .input(
      z.object({
        role: z.string().optional(),
        isActive: z.boolean().optional(),
        search: z.string().optional(),
        limit: z.number().default(50),
        cursor: z.string().optional(),
      })
    )
    .query(async ({ ctx, input }) => {
      let query = ctx.supabase
        .from("users")
        .select("id, email, fullName, role, isActive, createdAt")
        .order("createdAt", { ascending: false })
        .limit(input.limit)

      if (input.role) {
        query = query.eq("role", input.role)
      }
      if (input.isActive !== undefined) {
        query = query.eq("isActive", input.isActive)
      }
      if (input.search) {
        query = query.or(`email.ilike.%${input.search}%,fullName.ilike.%${input.search}%`)
      }

      const { data: users, error } = await query
      if (error) throwDatabaseError(error, "Failed to load users")

      const userIds = uniqueStrings((users ?? []).map((user: any) => user.id))
      const { data: bookings, error: bookingsError } = userIds.length
        ? await ctx.supabase.from("bookings").select("customerId").in("customerId", userIds)
        : { data: [], error: null }

      if (bookingsError) throwDatabaseError(bookingsError, "Failed to load booking counts")

      const bookingCounts = countByKey((bookings ?? []).map((booking: any) => booking.customerId))
      return (users ?? []).map((user: any) => ({
        ...user,
        _count: {
          bookings: bookingCounts[user.id] ?? 0,
        },
      }))
    }),

  toggleUserStatus: adminProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const { data: user, error: userError } = await ctx.supabase
        .from("users")
        .select("*")
        .eq("id", input.id)
        .maybeSingle()

      if (userError) throwDatabaseError(userError, "Failed to load user")
      if (!user) throw new TRPCError({ code: "NOT_FOUND" })

      const { data, error } = await ctx.supabase
        .from("users")
        .update({ isActive: !user.isActive })
        .eq("id", input.id)
        .select("*")
        .single()

      if (error) throwDatabaseError(error, "Failed to update user")
      return data
    }),

  getRestaurants: adminProcedure
    .input(
      z.object({
        isVerified: z.boolean().optional(),
        isActive: z.boolean().optional(),
        search: z.string().optional(),
        limit: z.number().default(50),
        cursor: z.string().optional(),
      })
    )
    .query(async ({ ctx, input }) => {
      let query = ctx.supabase
        .from("restaurants")
        .select("*")
        .order("createdAt", { ascending: false })
        .limit(input.limit)

      if (input.isVerified !== undefined) {
        query = query.eq("isVerified", input.isVerified)
      }
      if (input.isActive !== undefined) {
        query = query.eq("isActive", input.isActive)
      }
      if (input.search) {
        query = query.or(`name.ilike.%${input.search}%,city.ilike.%${input.search}%`)
      }

      const { data: restaurants, error } = await query
      if (error) throwDatabaseError(error, "Failed to load restaurants")

      const ownerIds = uniqueStrings((restaurants ?? []).map((restaurant: any) => restaurant.ownerId))
      const restaurantIds = uniqueStrings((restaurants ?? []).map((restaurant: any) => restaurant.id))

      const [
        { data: owners, error: ownersError },
        { data: bookings, error: bookingsError },
        { data: reviews, error: reviewsError },
      ] = await Promise.all([
        ownerIds.length
          ? ctx.supabase
              .from("users")
              .select("id, email, fullName")
              .in("id", ownerIds)
          : Promise.resolve({ data: [], error: null }),
        restaurantIds.length
          ? ctx.supabase.from("bookings").select("restaurantId").in("restaurantId", restaurantIds)
          : Promise.resolve({ data: [], error: null }),
        restaurantIds.length
          ? ctx.supabase.from("reviews").select("restaurantId").in("restaurantId", restaurantIds)
          : Promise.resolve({ data: [], error: null }),
      ])

      if (ownersError) throwDatabaseError(ownersError, "Failed to load owners")
      if (bookingsError) throwDatabaseError(bookingsError, "Failed to load booking counts")
      if (reviewsError) throwDatabaseError(reviewsError, "Failed to load review counts")

      const ownerMap = new Map((owners ?? []).map((owner: any) => [owner.id, owner]))
      const bookingCounts = countByKey((bookings ?? []).map((booking: any) => booking.restaurantId))
      const reviewCounts = countByKey((reviews ?? []).map((review: any) => review.restaurantId))

      return (restaurants ?? []).map((restaurant: any) => ({
        ...restaurant,
        owner: ownerMap.get(restaurant.ownerId) ?? { email: "", fullName: "" },
        _count: {
          bookings: bookingCounts[restaurant.id] ?? 0,
          reviews: reviewCounts[restaurant.id] ?? 0,
        },
      }))
    }),

  verifyRestaurant: adminProcedure
    .input(
      z.object({
        id: z.string(),
        isVerified: z.boolean(),
        note: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const { data: restaurant, error: restaurantError } = await ctx.supabase
        .from("restaurants")
        .select("*")
        .eq("id", input.id)
        .maybeSingle()

      if (restaurantError) throwDatabaseError(restaurantError, "Failed to load restaurant")
      if (!restaurant) throw new TRPCError({ code: "NOT_FOUND" })

      const { error: updateError } = await ctx.supabase
        .from("restaurants")
        .update({ isVerified: input.isVerified })
        .eq("id", input.id)

      if (updateError) throwDatabaseError(updateError, "Failed to update restaurant")

      const { error: notificationError } = await ctx.supabase
        .from("notifications")
        .insert({
          userId: restaurant.ownerId,
          title: input.isVerified ? "Restaurant Verified" : "Verification Rejected",
          body:
            input.note ||
            (input.isVerified
              ? "Your restaurant has been verified"
              : "Your restaurant verification was rejected"),
        })

      if (notificationError) {
        throwDatabaseError(notificationError, "Failed to notify restaurant owner")
      }

      return { success: true }
    }),

  deactivateRestaurant: adminProcedure
    .input(
      z.object({
        id: z.string(),
        isActive: z.boolean(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const { data, error } = await ctx.supabase
        .from("restaurants")
        .update({ isActive: input.isActive })
        .eq("id", input.id)
        .select("*")
        .single()

      if (error) throwDatabaseError(error, "Failed to update restaurant")
      return data
    }),

  getBookings: adminProcedure
    .input(
      z.object({
        restaurantId: z.string().optional(),
        status: z.string().optional(),
        startDate: z.string().optional(),
        endDate: z.string().optional(),
        limit: z.number().default(50),
        cursor: z.string().optional(),
      })
    )
    .query(async ({ ctx, input }) => {
      let query = ctx.supabase
        .from("bookings")
        .select("*")
        .order("createdAt", { ascending: false })
        .limit(input.limit)

      if (input.restaurantId) query = query.eq("restaurantId", input.restaurantId)
      if (input.status) query = query.eq("status", input.status)
      if (input.startDate && input.endDate) {
        query = query.gte("bookingDate", input.startDate).lte("bookingDate", input.endDate)
      }

      const { data: bookings, error } = await query
      if (error) throwDatabaseError(error, "Failed to load bookings")

      const restaurantIds = uniqueStrings((bookings ?? []).map((booking: any) => booking.restaurantId))
      const tableIds = uniqueStrings((bookings ?? []).map((booking: any) => booking.tableId))
      const customerIds = uniqueStrings((bookings ?? []).map((booking: any) => booking.customerId))

      const [
        { data: restaurants, error: restaurantError },
        { data: tables, error: tableError },
        { data: customers, error: customerError },
      ] = await Promise.all([
        restaurantIds.length
          ? ctx.supabase.from("restaurants").select("id, name").in("id", restaurantIds)
          : Promise.resolve({ data: [], error: null }),
        tableIds.length
          ? ctx.supabase
              .from("restaurant_tables")
              .select("id, tableNumber")
              .in("id", tableIds)
          : Promise.resolve({ data: [], error: null }),
        customerIds.length
          ? ctx.supabase
              .from("users")
              .select("id, fullName, email")
              .in("id", customerIds)
          : Promise.resolve({ data: [], error: null }),
      ])

      if (restaurantError) throwDatabaseError(restaurantError, "Failed to load restaurants")
      if (tableError) throwDatabaseError(tableError, "Failed to load tables")
      if (customerError) throwDatabaseError(customerError, "Failed to load customers")

      const restaurantMap = new Map((restaurants ?? []).map((restaurant: any) => [restaurant.id, restaurant]))
      const tableMap = new Map((tables ?? []).map((table: any) => [table.id, table]))
      const customerMap = new Map((customers ?? []).map((customer: any) => [customer.id, customer]))

      return (bookings ?? []).map((booking: any) => ({
        ...booking,
        customer: customerMap.get(booking.customerId) ?? null,
        restaurant: restaurantMap.get(booking.restaurantId) ?? null,
        table: tableMap.get(booking.tableId) ?? null,
      }))
    }),

  getAnalytics: adminProcedure.query(async ({ ctx }) => {
    const { data: bookings, error } = await ctx.supabase
      .from("bookings")
      .select("bookingDate, tableId, guestCount")

    if (error) throwDatabaseError(error, "Failed to load analytics")

    const bookingDateCounts = countByKey((bookings ?? []).map((booking: any) => booking.bookingDate))
    const tableCounts = countByKey((bookings ?? []).map((booking: any) => booking.tableId))
    const totalGuests = (bookings ?? []).reduce((sum: number, booking: any) => sum + booking.guestCount, 0)
    const bookingCount = bookings?.length ?? 0

    const bookingsByDate = Object.entries(bookingDateCounts)
      .sort(([a], [b]) => b.localeCompare(a))
      .slice(0, 30)
      .map(([bookingDate, count]) => ({
        bookingDate,
        _count: count,
      }))

    const topTables = Object.entries(tableCounts)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 10)
      .map(([tableId, count]) => ({
        tableId,
        _count: count,
      }))

    const busyDays = Object.entries(bookingDateCounts)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 7)
      .map(([bookingDate, count]) => ({
        bookingDate,
        _count: count,
      }))

    return {
      bookingsByDate,
      topTables,
      busyDays,
      avgGuests: bookingCount > 0 ? totalGuests / bookingCount : null,
    }
  }),
})
