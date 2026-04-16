/* eslint-disable @typescript-eslint/no-explicit-any */
import { router, publicProcedure, protectedProcedure } from "@/server/trpc"
import { z } from "zod"
import { TRPCError } from "@trpc/server"
import { throwDatabaseError, uniqueStrings } from "@/server/supabase"

async function hydrateReviews(supabase: any, reviews: any[]) {
  if (reviews.length === 0) return []

  const customerIds = uniqueStrings(reviews.map((review: any) => review.customerId))
  const { data: customers, error } = customerIds.length
    ? await supabase.from("users").select("id, fullName, avatar").in("id", customerIds)
    : { data: [], error: null }

  if (error) throwDatabaseError(error, "Failed to load review authors")

  const customerMap = new Map((customers ?? []).map((customer: any) => [customer.id, customer]))
  return reviews.map((review: any) => ({
    ...review,
    customer: customerMap.get(review.customerId) ?? null,
  }))
}

export const reviewRouter = router({
  create: protectedProcedure
    .input(
      z.object({
        restaurantId: z.string(),
        rating: z.number().int().min(1).max(5),
        comment: z.string().max(2000).trim().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const [{ data: restaurant, error: restaurantError }, { data: completedBookings, error: bookingsError }, { data: existingReviews, error: existingError }] =
        await Promise.all([
          ctx.supabase
            .from("restaurants")
            .select("id")
            .eq("id", input.restaurantId)
            .maybeSingle(),
          ctx.supabase
            .from("bookings")
            .select("id")
            .eq("customerId", ctx.session.user.id)
            .eq("restaurantId", input.restaurantId)
            .eq("status", "COMPLETED")
            .limit(1),
          ctx.supabase
            .from("reviews")
            .select("id")
            .eq("customerId", ctx.session.user.id)
            .eq("restaurantId", input.restaurantId)
            .limit(1),
        ])

      if (restaurantError) throwDatabaseError(restaurantError, "Failed to load restaurant")
      if (bookingsError) throwDatabaseError(bookingsError, "Failed to validate booking history")
      if (existingError) throwDatabaseError(existingError, "Failed to load existing reviews")

      if (!restaurant) {
        throw new TRPCError({ code: "NOT_FOUND" })
      }
      if (!completedBookings?.length) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "You can only review restaurants you have visited",
        })
      }
      if (existingReviews?.length) {
        throw new TRPCError({
          code: "CONFLICT",
          message: "You have already reviewed this restaurant",
        })
      }

      const { data: review, error: createError } = await ctx.supabase
        .from("reviews")
        .insert({
          customerId: ctx.session.user.id,
          restaurantId: input.restaurantId,
          rating: input.rating,
          comment: input.comment,
        })
        .select("*")
        .single()

      if (createError) throwDatabaseError(createError, "Failed to create review")

      const { data: reviews, error: reviewsError } = await ctx.supabase
        .from("reviews")
        .select("rating")
        .eq("restaurantId", input.restaurantId)

      if (reviewsError) throwDatabaseError(reviewsError, "Failed to load restaurant reviews")

      const averageRating =
        reviews && reviews.length > 0
          ? reviews.reduce((sum: number, entry: any) => sum + entry.rating, 0) / reviews.length
          : 0

      const { error: updateError } = await ctx.supabase
        .from("restaurants")
        .update({ averageRating })
        .eq("id", input.restaurantId)

      if (updateError) throwDatabaseError(updateError, "Failed to update restaurant rating")

      return review
    }),

  getByRestaurant: publicProcedure
    .input(
      z.object({
        restaurantId: z.string(),
        limit: z.number().optional(),
        cursor: z.string().optional(),
      })
    )
    .query(async ({ ctx, input }) => {
      const { data, error } = await ctx.supabase
        .from("reviews")
        .select("*")
        .eq("restaurantId", input.restaurantId)
        .order("createdAt", { ascending: false })
        .limit(input.limit ?? 10)

      if (error) throwDatabaseError(error, "Failed to load reviews")
      return hydrateReviews(ctx.supabase, data ?? [])
    }),

  getByCustomer: protectedProcedure.query(async ({ ctx }) => {
    const { data: reviews, error } = await ctx.supabase
      .from("reviews")
      .select("*")
      .eq("customerId", ctx.session.user.id)

    if (error) throwDatabaseError(error, "Failed to load reviews")

    const restaurantIds = uniqueStrings((reviews ?? []).map((review: any) => review.restaurantId))
    const { data: restaurants, error: restaurantError } = restaurantIds.length
      ? await ctx.supabase.from("restaurants").select("id, name").in("id", restaurantIds)
      : { data: [], error: null }

    if (restaurantError) throwDatabaseError(restaurantError, "Failed to load restaurants")

    const restaurantMap = new Map((restaurants ?? []).map((restaurant: any) => [restaurant.id, restaurant]))
    return (reviews ?? []).map((review: any) => ({
      ...review,
      restaurant: restaurantMap.get(review.restaurantId) ?? null,
    }))
  }),
})
