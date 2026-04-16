/* eslint-disable @typescript-eslint/no-explicit-any */
import { router, protectedProcedure } from "@/server/trpc"
import { z } from "zod"
import { TRPCError } from "@trpc/server"
import { throwDatabaseError, uniqueStrings } from "@/server/supabase"

export const userRouter = router({
  me: protectedProcedure.query(async ({ ctx }) => {
    const userId = ctx.session.user.id

    const [{ data: user, error: userError }, { data: restaurantRows, error: restaurantError }, { data: bookings, error: bookingsError }] =
      await Promise.all([
        ctx.supabase.from("users").select("*").eq("id", userId).maybeSingle(),
        ctx.supabase.from("restaurants").select("*").eq("ownerId", userId).limit(1),
        ctx.supabase
          .from("bookings")
          .select("*")
          .eq("customerId", userId)
          .order("createdAt", { ascending: false })
          .limit(5),
      ])

    if (userError) throwDatabaseError(userError, "Failed to load user profile")
    if (restaurantError) throwDatabaseError(restaurantError, "Failed to load restaurant")
    if (bookingsError) throwDatabaseError(bookingsError, "Failed to load bookings")

    return {
      ...user,
      restaurant: restaurantRows?.[0] ?? null,
      bookings: bookings ?? [],
    }
  }),

  update: protectedProcedure
    .input(
      z.object({
        fullName: z.string().min(2).max(100).trim().optional(),
        avatar: z
          .string()
          .url()
          .max(500)
          .refine(
            (url) =>
              url.startsWith("https://") &&
              !url.includes("javascript:") &&
              !url.includes("data:"),
            "Invalid avatar URL"
          )
          .optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const { data: user, error } = await ctx.supabase
        .from("users")
        .update(input)
        .eq("id", ctx.session.user.id)
        .select("*")
        .single()

      if (error) throwDatabaseError(error, "Failed to update profile")
      return user
    }),

  getFavourites: protectedProcedure.query(async ({ ctx }) => {
    const { data: favourites, error } = await ctx.supabase
      .from("favourite_restaurants")
      .select("restaurantId")
      .eq("userId", ctx.session.user.id)
      .order("createdAt", { ascending: false })

    if (error) throwDatabaseError(error, "Failed to load favourites")

    const restaurantIds = uniqueStrings((favourites ?? []).map((f: any) => f.restaurantId))
    if (restaurantIds.length === 0) return []

    const { data: restaurants, error: restaurantError } = await ctx.supabase
      .from("restaurants")
      .select("*")
      .in("id", restaurantIds)

    if (restaurantError) throwDatabaseError(restaurantError, "Failed to load favourite restaurants")

    const restaurantMap = new Map((restaurants ?? []).map((restaurant: any) => [restaurant.id, restaurant]))
    return restaurantIds
      .map((restaurantId: string) => restaurantMap.get(restaurantId))
      .filter((restaurant): restaurant is NonNullable<typeof restaurant> => Boolean(restaurant))
  }),

  addFavourite: protectedProcedure
    .input(z.object({ restaurantId: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const { data: existing, error: existingError } = await ctx.supabase
        .from("favourite_restaurants")
        .select("*")
        .eq("userId", ctx.session.user.id)
        .eq("restaurantId", input.restaurantId)
        .maybeSingle()

      if (existingError) throwDatabaseError(existingError, "Failed to load favourite")
      if (existing) return existing

      const { data, error } = await ctx.supabase
        .from("favourite_restaurants")
        .insert({
          userId: ctx.session.user.id,
          restaurantId: input.restaurantId,
        })
        .select("*")
        .single()

      if (error) throwDatabaseError(error, "Failed to save favourite")
      return data
    }),

  removeFavourite: protectedProcedure
    .input(z.object({ restaurantId: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const { data, error } = await ctx.supabase
        .from("favourite_restaurants")
        .delete()
        .eq("userId", ctx.session.user.id)
        .eq("restaurantId", input.restaurantId)
        .select("*")
        .single()

      if (error) throwDatabaseError(error, "Failed to remove favourite")
      return data
    }),

  isFavourite: protectedProcedure
    .input(z.object({ restaurantId: z.string() }))
    .query(async ({ ctx, input }) => {
      const { data, error } = await ctx.supabase
        .from("favourite_restaurants")
        .select("id")
        .eq("userId", ctx.session.user.id)
        .eq("restaurantId", input.restaurantId)
        .maybeSingle()

      if (error) throwDatabaseError(error, "Failed to check favourite")
      return !!data
    }),

  getBookings: protectedProcedure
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

      const { data: bookings, error } = await query
      if (error) throwDatabaseError(error, "Failed to load bookings")

      const restaurantIds = uniqueStrings((bookings ?? []).map((booking: any) => booking.restaurantId))
      const tableIds = uniqueStrings((bookings ?? []).map((booking: any) => booking.tableId))

      const [{ data: restaurants, error: restaurantError }, { data: tables, error: tableError }] =
        await Promise.all([
          restaurantIds.length
            ? ctx.supabase.from("restaurants").select("*").in("id", restaurantIds)
            : Promise.resolve({ data: [], error: null }),
          tableIds.length
            ? ctx.supabase.from("restaurant_tables").select("*").in("id", tableIds)
            : Promise.resolve({ data: [], error: null }),
        ])

      if (restaurantError) throwDatabaseError(restaurantError, "Failed to load restaurants")
      if (tableError) throwDatabaseError(tableError, "Failed to load tables")

      const restaurantMap = new Map((restaurants ?? []).map((restaurant: any) => [restaurant.id, restaurant]))
      const tableMap = new Map((tables ?? []).map((table: any) => [table.id, table]))

      return (bookings ?? []).map((booking: any) => ({
        ...booking,
        restaurant: restaurantMap.get(booking.restaurantId) ?? null,
        table: tableMap.get(booking.tableId) ?? null,
      }))
    }),

  getNotifications: protectedProcedure.query(async ({ ctx }) => {
    const { data, error } = await ctx.supabase
      .from("notifications")
      .select("*")
      .eq("userId", ctx.session.user.id)
      .order("createdAt", { ascending: false })
      .limit(20)

    if (error) throwDatabaseError(error, "Failed to load notifications")
    return data ?? []
  }),

  markNotificationRead: protectedProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const { data: notification, error: notificationError } = await ctx.supabase
        .from("notifications")
        .select("*")
        .eq("id", input.id)
        .maybeSingle()

      if (notificationError) throwDatabaseError(notificationError, "Failed to load notification")
      if (!notification) throw new TRPCError({ code: "NOT_FOUND" })
      if (notification.userId !== ctx.session.user.id) {
        throw new TRPCError({ code: "FORBIDDEN" })
      }

      const { data, error } = await ctx.supabase
        .from("notifications")
        .update({ isRead: true })
        .eq("id", input.id)
        .select("*")
        .single()

      if (error) throwDatabaseError(error, "Failed to update notification")
      return data
    }),
})
