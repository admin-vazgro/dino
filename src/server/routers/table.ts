import { router, repProcedure } from "@/server/trpc"
import { z } from "zod"
import { TRPCError } from "@trpc/server"
import { throwDatabaseError } from "@/server/supabase"

export const tableRouter = router({
  list: repProcedure
    .input(z.object({ restaurantId: z.string() }))
    .query(async ({ ctx, input }) => {
      const { data, error } = await ctx.supabase
        .from("restaurant_tables")
        .select("*")
        .eq("restaurantId", input.restaurantId)
        .order("tableNumber", { ascending: true })

      if (error) throwDatabaseError(error, "Failed to load tables")
      return data ?? []
    }),

  create: repProcedure
    .input(
      z.object({
        restaurantId: z.string(),
        tableNumber: z.string(),
        capacity: z.number(),
        positionX: z.number().optional(),
        positionY: z.number().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const { data: restaurant, error: restaurantError } = await ctx.supabase
        .from("restaurants")
        .select("id, ownerId")
        .eq("id", input.restaurantId)
        .maybeSingle()

      if (restaurantError) throwDatabaseError(restaurantError, "Failed to load restaurant")
      if (!restaurant || restaurant.ownerId !== ctx.session.user.id) {
        throw new TRPCError({ code: "FORBIDDEN" })
      }

      const { data, error } = await ctx.supabase
        .from("restaurant_tables")
        .insert(input)
        .select("*")
        .single()

      if (error) throwDatabaseError(error, "Failed to create table")
      return data
    }),

  update: repProcedure
    .input(
      z.object({
        id: z.string(),
        tableNumber: z.string().optional(),
        capacity: z.number().optional(),
        positionX: z.number().optional(),
        positionY: z.number().optional(),
        isAvailable: z.boolean().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const { id, ...data } = input

      const { data: table, error: tableError } = await ctx.supabase
        .from("restaurant_tables")
        .select("*")
        .eq("id", id)
        .maybeSingle()

      if (tableError) throwDatabaseError(tableError, "Failed to load table")
      if (!table) throw new TRPCError({ code: "NOT_FOUND" })

      const { data: restaurant, error: restaurantError } = await ctx.supabase
        .from("restaurants")
        .select("id, ownerId")
        .eq("id", table.restaurantId)
        .maybeSingle()

      if (restaurantError) throwDatabaseError(restaurantError, "Failed to load restaurant")
      if (!restaurant || restaurant.ownerId !== ctx.session.user.id) {
        throw new TRPCError({ code: "FORBIDDEN" })
      }

      const { data: updated, error } = await ctx.supabase
        .from("restaurant_tables")
        .update(data)
        .eq("id", id)
        .select("*")
        .single()

      if (error) throwDatabaseError(error, "Failed to update table")
      return updated
    }),

  delete: repProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const { data: table, error: tableError } = await ctx.supabase
        .from("restaurant_tables")
        .select("*")
        .eq("id", input.id)
        .maybeSingle()

      if (tableError) throwDatabaseError(tableError, "Failed to load table")
      if (!table) throw new TRPCError({ code: "NOT_FOUND" })

      const { data: restaurant, error: restaurantError } = await ctx.supabase
        .from("restaurants")
        .select("id, ownerId")
        .eq("id", table.restaurantId)
        .maybeSingle()

      if (restaurantError) throwDatabaseError(restaurantError, "Failed to load restaurant")
      if (!restaurant || restaurant.ownerId !== ctx.session.user.id) {
        throw new TRPCError({ code: "FORBIDDEN" })
      }

      const { data, error } = await ctx.supabase
        .from("restaurant_tables")
        .delete()
        .eq("id", input.id)
        .select("*")
        .single()

      if (error) throwDatabaseError(error, "Failed to delete table")
      return data
    }),

  toggleAvailability: repProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const { data: table, error: tableError } = await ctx.supabase
        .from("restaurant_tables")
        .select("*")
        .eq("id", input.id)
        .maybeSingle()

      if (tableError) throwDatabaseError(tableError, "Failed to load table")
      if (!table) throw new TRPCError({ code: "NOT_FOUND" })

      const { data: restaurant, error: restaurantError } = await ctx.supabase
        .from("restaurants")
        .select("id, ownerId")
        .eq("id", table.restaurantId)
        .maybeSingle()

      if (restaurantError) throwDatabaseError(restaurantError, "Failed to load restaurant")
      if (!restaurant || restaurant.ownerId !== ctx.session.user.id) {
        throw new TRPCError({ code: "FORBIDDEN" })
      }

      const { data, error } = await ctx.supabase
        .from("restaurant_tables")
        .update({ isAvailable: !table.isAvailable })
        .eq("id", input.id)
        .select("*")
        .single()

      if (error) throwDatabaseError(error, "Failed to toggle table availability")
      return data
    }),

  uploadMap: repProcedure
    .input(
      z.object({
        restaurantId: z.string(),
        mapImageUrl: z.string(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const { data: restaurant, error: restaurantError } = await ctx.supabase
        .from("restaurants")
        .select("id, ownerId")
        .eq("id", input.restaurantId)
        .maybeSingle()

      if (restaurantError) throwDatabaseError(restaurantError, "Failed to load restaurant")
      if (!restaurant || restaurant.ownerId !== ctx.session.user.id) {
        throw new TRPCError({ code: "FORBIDDEN" })
      }

      const { data, error } = await ctx.supabase
        .from("table_maps")
        .insert(input)
        .select("*")
        .single()

      if (error) throwDatabaseError(error, "Failed to upload table map")
      return data
    }),
})
