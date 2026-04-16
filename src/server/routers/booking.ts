/* eslint-disable @typescript-eslint/no-explicit-any */
import { router, publicProcedure, protectedProcedure, repProcedure } from "@/server/trpc"
import { z } from "zod"
import { TRPCError } from "@trpc/server"
import { throwDatabaseError, uniqueStrings } from "@/server/supabase"

async function requireOwnedRestaurant(supabase: any, restaurantId: string, ownerId: string) {
  const { data: restaurant, error } = await supabase
    .from("restaurants")
    .select("*")
    .eq("id", restaurantId)
    .maybeSingle()

  if (error) throwDatabaseError(error, "Failed to load restaurant")
  if (!restaurant || restaurant.ownerId !== ownerId) {
    throw new TRPCError({ code: "FORBIDDEN" })
  }

  return restaurant
}

async function hydrateBookings(supabase: any, bookings: any[]) {
  if (bookings.length === 0) return []

  const restaurantIds = uniqueStrings(bookings.map((booking: any) => booking.restaurantId))
  const tableIds = uniqueStrings(bookings.map((booking: any) => booking.tableId))
  const customerIds = uniqueStrings(bookings.map((booking: any) => booking.customerId))

  const [
    { data: restaurants, error: restaurantError },
    { data: tables, error: tableError },
    { data: customers, error: customerError },
  ] = await Promise.all([
    restaurantIds.length
      ? supabase.from("restaurants").select("*").in("id", restaurantIds)
      : Promise.resolve({ data: [], error: null }),
    tableIds.length
      ? supabase.from("restaurant_tables").select("*").in("id", tableIds)
      : Promise.resolve({ data: [], error: null }),
    customerIds.length
      ? supabase
          .from("users")
          .select("id, fullName, email, avatar")
          .in("id", customerIds)
      : Promise.resolve({ data: [], error: null }),
  ])

  if (restaurantError) throwDatabaseError(restaurantError, "Failed to load restaurants")
  if (tableError) throwDatabaseError(tableError, "Failed to load tables")
  if (customerError) throwDatabaseError(customerError, "Failed to load customers")

  const restaurantMap = new Map((restaurants ?? []).map((restaurant: any) => [restaurant.id, restaurant]))
  const tableMap = new Map((tables ?? []).map((table: any) => [table.id, table]))
  const customerMap = new Map((customers ?? []).map((customer: any) => [customer.id, customer]))

  return bookings.map((booking: any) => ({
    ...booking,
    restaurant: restaurantMap.get(booking.restaurantId) ?? null,
    table: tableMap.get(booking.tableId) ?? null,
    customer: customerMap.get(booking.customerId) ?? null,
  }))
}

export const bookingRouter = router({
  create: protectedProcedure
    .input(
      z.object({
        restaurantId: z.string(),
        tableId: z.string(),
        bookingDate: z.string(),
        bookingTime: z.string(),
        guestCount: z.number(),
        specialRequests: z.string().optional(),
        allergensDeclared: z.array(z.string()),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const { data: restaurant, error: restaurantError } = await ctx.supabase
        .from("restaurants")
        .select("*")
        .eq("id", input.restaurantId)
        .maybeSingle()

      if (restaurantError) throwDatabaseError(restaurantError, "Failed to load restaurant")
      if (!restaurant || !restaurant.isVerified) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Restaurant not found" })
      }

      const { data: table, error: tableError } = await ctx.supabase
        .from("restaurant_tables")
        .select("*")
        .eq("id", input.tableId)
        .maybeSingle()

      if (tableError) throwDatabaseError(tableError, "Failed to load table")
      if (!table) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Table not found" })
      }
      if (table.restaurantId !== input.restaurantId) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Table does not belong to this restaurant",
        })
      }

      const { data: booking, error: createError } = await ctx.supabase
        .from("bookings")
        .insert({
          customerId: ctx.session.user.id,
          restaurantId: input.restaurantId,
          tableId: input.tableId,
          bookingDate: input.bookingDate,
          bookingTime: input.bookingTime,
          guestCount: input.guestCount,
          specialRequests: input.specialRequests,
          allergensDeclared: JSON.stringify(input.allergensDeclared),
          status: "PENDING",
        })
        .select("*")
        .single()

      if (createError) throwDatabaseError(createError, "Failed to create booking")

      const [hydratedBooking] = await hydrateBookings(ctx.supabase, [booking])

      try {
        const { error: notificationError } = await ctx.supabase
          .from("notifications")
          .insert({
            userId: restaurant.ownerId,
            title: "New Booking",
            body: `New booking from ${hydratedBooking.customer?.fullName ?? "a customer"} for ${booking.guestCount} guests`,
          })

        if (notificationError) {
          console.error("Failed to create notification:", notificationError)
        }
      } catch (error) {
        console.error("Failed to create notification:", error)
      }

      return hydratedBooking
    }),

  getById: protectedProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ ctx, input }) => {
      const { data: booking, error } = await ctx.supabase
        .from("bookings")
        .select("*")
        .eq("id", input.id)
        .maybeSingle()

      if (error) throwDatabaseError(error, "Failed to load booking")
      if (!booking) throw new TRPCError({ code: "NOT_FOUND" })

      const [hydratedBooking] = await hydrateBookings(ctx.supabase, [booking])

      if (
        hydratedBooking.customerId !== ctx.session.user.id &&
        hydratedBooking.restaurant?.ownerId !== ctx.session.user.id &&
        ctx.session.user.role !== "ADMIN"
      ) {
        throw new TRPCError({ code: "FORBIDDEN" })
      }

      return hydratedBooking
    }),

  getCustomerBookings: protectedProcedure
    .input(
      z.object({
        status: z.string().optional(),
      }).optional()
    )
    .query(async ({ ctx, input }) => {
      let query = ctx.supabase
        .from("bookings")
        .select("*")
        .eq("customerId", ctx.session.user.id)
        .order("bookingDate", { ascending: false })

      if (input?.status) {
        query = query.eq("status", input.status)
      }

      const { data, error } = await query
      if (error) throwDatabaseError(error, "Failed to load bookings")

      return hydrateBookings(ctx.supabase, data ?? [])
    }),

  getRestaurantBookings: repProcedure
    .input(
      z.object({
        restaurantId: z.string(),
        date: z.string().optional(),
        status: z.string().optional(),
      })
    )
    .query(async ({ ctx, input }) => {
      await requireOwnedRestaurant(ctx.supabase, input.restaurantId, ctx.session.user.id)

      let query = ctx.supabase
        .from("bookings")
        .select("*")
        .eq("restaurantId", input.restaurantId)
        .order("createdAt", { ascending: false })

      if (input.date) {
        query = query.eq("bookingDate", input.date)
      }
      if (input.status) {
        query = query.eq("status", input.status)
      }

      const { data, error } = await query
      if (error) throwDatabaseError(error, "Failed to load bookings")

      return hydrateBookings(ctx.supabase, data ?? [])
    }),

  updateStatus: repProcedure
    .input(
      z.object({
        id: z.string(),
        status: z.enum(["CONFIRMED", "REJECTED", "CANCELLED", "COMPLETED"]),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const { data: booking, error: bookingError } = await ctx.supabase
        .from("bookings")
        .select("*")
        .eq("id", input.id)
        .maybeSingle()

      if (bookingError) throwDatabaseError(bookingError, "Failed to load booking")
      if (!booking) throw new TRPCError({ code: "NOT_FOUND" })

      const restaurant = await requireOwnedRestaurant(
        ctx.supabase,
        booking.restaurantId,
        ctx.session.user.id
      )

      const { data: updated, error } = await ctx.supabase
        .from("bookings")
        .update({ status: input.status })
        .eq("id", input.id)
        .select("*")
        .single()

      if (error) throwDatabaseError(error, "Failed to update booking")

      const { error: notificationError } = await ctx.supabase
        .from("notifications")
        .insert({
          userId: booking.customerId,
          title: `Booking ${input.status}`,
          body: `Your booking at ${restaurant.name} has been ${input.status.toLowerCase()}`,
        })

      if (notificationError) {
        throwDatabaseError(notificationError, "Failed to notify customer")
      }

      return updated
    }),

  cancel: protectedProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const { data: booking, error: bookingError } = await ctx.supabase
        .from("bookings")
        .select("*")
        .eq("id", input.id)
        .maybeSingle()

      if (bookingError) throwDatabaseError(bookingError, "Failed to load booking")
      if (!booking) throw new TRPCError({ code: "NOT_FOUND" })
      if (booking.customerId !== ctx.session.user.id) {
        throw new TRPCError({ code: "FORBIDDEN" })
      }

      const { data, error } = await ctx.supabase
        .from("bookings")
        .update({ status: "CANCELLED" })
        .eq("id", input.id)
        .select("*")
        .single()

      if (error) throwDatabaseError(error, "Failed to cancel booking")
      return data
    }),

  getAvailableTables: publicProcedure
    .input(
      z.object({
        restaurantId: z.string(),
        date: z.string(),
        time: z.string(),
      })
    )
    .query(async ({ ctx, input }) => {
      const [{ data: existingBookings, error: bookingsError }, { data: tables, error: tablesError }] =
        await Promise.all([
          ctx.supabase
            .from("bookings")
            .select("tableId")
            .eq("restaurantId", input.restaurantId)
            .eq("bookingDate", input.date)
            .eq("bookingTime", input.time)
            .in("status", ["PENDING", "CONFIRMED"]),
          ctx.supabase
            .from("restaurant_tables")
            .select("*")
            .eq("restaurantId", input.restaurantId),
        ])

      if (bookingsError) throwDatabaseError(bookingsError, "Failed to load bookings")
      if (tablesError) throwDatabaseError(tablesError, "Failed to load tables")

      const bookedTableIds = new Set((existingBookings ?? []).map((booking: any) => booking.tableId))
      return (tables ?? []).map((table: any) => ({
        ...table,
        isAvailable: !bookedTableIds.has(table.id),
      }))
    }),

  export: repProcedure
    .input(
      z.object({
        restaurantId: z.string(),
        startDate: z.string().optional(),
        endDate: z.string().optional(),
      })
    )
    .query(async ({ ctx, input }) => {
      await requireOwnedRestaurant(ctx.supabase, input.restaurantId, ctx.session.user.id)

      let query = ctx.supabase
        .from("bookings")
        .select("*")
        .eq("restaurantId", input.restaurantId)
        .order("bookingDate", { ascending: true })

      if (input.startDate && input.endDate) {
        query = query
          .gte("bookingDate", input.startDate)
          .lte("bookingDate", input.endDate)
      }

      const { data, error } = await query
      if (error) throwDatabaseError(error, "Failed to export bookings")

      const hydrated = await hydrateBookings(ctx.supabase, data ?? [])

      return hydrated.map((booking: any) => ({
        reference: booking.id,
        customerName: booking.customer?.fullName ?? "",
        customerEmail: booking.customer?.email ?? "",
        date: booking.bookingDate,
        time: booking.bookingTime,
        table: booking.table?.tableNumber ?? "",
        guests: booking.guestCount,
        status: booking.status,
        allergens: booking.allergensDeclared,
        specialRequests: booking.specialRequests,
      }))
    }),
})
