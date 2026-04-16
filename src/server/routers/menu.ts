/* eslint-disable @typescript-eslint/no-explicit-any */
import { router, repProcedure } from "@/server/trpc"
import { z } from "zod"
import { TRPCError } from "@trpc/server"
import { throwDatabaseError } from "@/server/supabase"

async function requireOwnedRestaurant(supabase: any, restaurantId: string, ownerId: string) {
  const { data: restaurant, error } = await supabase
    .from("restaurants")
    .select("id, ownerId")
    .eq("id", restaurantId)
    .maybeSingle()

  if (error) throwDatabaseError(error, "Failed to load restaurant")
  if (!restaurant || restaurant.ownerId !== ownerId) {
    throw new TRPCError({ code: "FORBIDDEN" })
  }

  return restaurant
}

export const menuRouter = router({
  getCategories: repProcedure
    .input(z.object({ restaurantId: z.string() }))
    .query(async ({ ctx, input }) => {
      await requireOwnedRestaurant(ctx.supabase, input.restaurantId, ctx.session.user.id)

      const [{ data: categories, error: categoriesError }, { data: items, error: itemsError }] =
        await Promise.all([
          ctx.supabase
            .from("menu_categories")
            .select("*")
            .eq("restaurantId", input.restaurantId)
            .order("displayOrder", { ascending: true }),
          ctx.supabase
            .from("menu_items")
            .select("*")
            .eq("restaurantId", input.restaurantId)
            .order("name", { ascending: true }),
        ])

      if (categoriesError) throwDatabaseError(categoriesError, "Failed to load menu categories")
      if (itemsError) throwDatabaseError(itemsError, "Failed to load menu items")

      const itemsByCategoryId = new Map<string, any[]>()
      for (const item of items ?? []) {
        const list = itemsByCategoryId.get(item.categoryId) ?? []
        list.push(item)
        itemsByCategoryId.set(item.categoryId, list)
      }

      return (categories ?? []).map((category: any) => ({
        ...category,
        items: itemsByCategoryId.get(category.id) ?? [],
      }))
    }),

  createCategory: repProcedure
    .input(
      z.object({
        restaurantId: z.string(),
        name: z.string(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      await requireOwnedRestaurant(ctx.supabase, input.restaurantId, ctx.session.user.id)

      const { data: existing, error: countError } = await ctx.supabase
        .from("menu_categories")
        .select("id")
        .eq("restaurantId", input.restaurantId)

      if (countError) throwDatabaseError(countError, "Failed to load menu categories")

      const { data, error } = await ctx.supabase
        .from("menu_categories")
        .insert({
          restaurantId: input.restaurantId,
          name: input.name,
          displayOrder: existing?.length ?? 0,
        })
        .select("*")
        .single()

      if (error) throwDatabaseError(error, "Failed to create category")
      return data
    }),

  updateCategory: repProcedure
    .input(
      z.object({
        id: z.string(),
        name: z.string().optional(),
        displayOrder: z.number().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const { id, ...data } = input

      const { data: category, error: categoryError } = await ctx.supabase
        .from("menu_categories")
        .select("*")
        .eq("id", id)
        .maybeSingle()

      if (categoryError) throwDatabaseError(categoryError, "Failed to load category")
      if (!category) throw new TRPCError({ code: "NOT_FOUND" })

      await requireOwnedRestaurant(ctx.supabase, category.restaurantId, ctx.session.user.id)

      const { data: updated, error } = await ctx.supabase
        .from("menu_categories")
        .update(data)
        .eq("id", id)
        .select("*")
        .single()

      if (error) throwDatabaseError(error, "Failed to update category")
      return updated
    }),

  deleteCategory: repProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const { data: category, error: categoryError } = await ctx.supabase
        .from("menu_categories")
        .select("*")
        .eq("id", input.id)
        .maybeSingle()

      if (categoryError) throwDatabaseError(categoryError, "Failed to load category")
      if (!category) throw new TRPCError({ code: "NOT_FOUND" })

      await requireOwnedRestaurant(ctx.supabase, category.restaurantId, ctx.session.user.id)

      const { data, error } = await ctx.supabase
        .from("menu_categories")
        .delete()
        .eq("id", input.id)
        .select("*")
        .single()

      if (error) throwDatabaseError(error, "Failed to delete category")
      return data
    }),

  createItem: repProcedure
    .input(
      z.object({
        categoryId: z.string(),
        restaurantId: z.string(),
        name: z.string().min(1).max(100).trim(),
        description: z.string().max(500).trim().optional(),
        price: z.number().min(0).max(10_000),
        imageUrl: z.string().url().max(500).optional(),
        allergens: z.array(z.string().max(50)).max(20).optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      await requireOwnedRestaurant(ctx.supabase, input.restaurantId, ctx.session.user.id)

      const { data, error } = await ctx.supabase
        .from("menu_items")
        .insert({
          ...input,
          allergens: JSON.stringify(input.allergens ?? []),
        })
        .select("*")
        .single()

      if (error) throwDatabaseError(error, "Failed to create menu item")
      return data
    }),

  updateItem: repProcedure
    .input(
      z.object({
        id: z.string(),
        name: z.string().min(1).max(100).trim().optional(),
        description: z.string().max(500).trim().optional(),
        price: z.number().min(0).max(10_000).optional(),
        imageUrl: z.string().url().max(500).optional(),
        allergens: z.array(z.string().max(50)).max(20).optional(),
        isAvailable: z.boolean().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const { id, allergens, ...data } = input

      const { data: item, error: itemError } = await ctx.supabase
        .from("menu_items")
        .select("*")
        .eq("id", id)
        .maybeSingle()

      if (itemError) throwDatabaseError(itemError, "Failed to load menu item")
      if (!item) throw new TRPCError({ code: "NOT_FOUND" })

      await requireOwnedRestaurant(ctx.supabase, item.restaurantId, ctx.session.user.id)

      const { data: updated, error } = await ctx.supabase
        .from("menu_items")
        .update({
          ...data,
          allergens: allergens ? JSON.stringify(allergens) : undefined,
        })
        .eq("id", id)
        .select("*")
        .single()

      if (error) throwDatabaseError(error, "Failed to update menu item")
      return updated
    }),

  deleteItem: repProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const { data: item, error: itemError } = await ctx.supabase
        .from("menu_items")
        .select("*")
        .eq("id", input.id)
        .maybeSingle()

      if (itemError) throwDatabaseError(itemError, "Failed to load menu item")
      if (!item) throw new TRPCError({ code: "NOT_FOUND" })

      await requireOwnedRestaurant(ctx.supabase, item.restaurantId, ctx.session.user.id)

      const { data, error } = await ctx.supabase
        .from("menu_items")
        .delete()
        .eq("id", input.id)
        .select("*")
        .single()

      if (error) throwDatabaseError(error, "Failed to delete menu item")
      return data
    }),
})
