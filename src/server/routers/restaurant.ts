/* eslint-disable @typescript-eslint/no-explicit-any */
import { router, publicProcedure, repProcedure } from "@/server/trpc"
import { z } from "zod"
import { TRPCError } from "@trpc/server"
import { throwDatabaseError, uniqueStrings } from "@/server/supabase"

async function hydrateRestaurants(
  supabase: any,
  restaurants: any[],
  options: { includeOwner?: boolean; includeImages?: boolean } = {}
) {
  if (restaurants.length === 0) return []

  const restaurantIds = restaurants.map((restaurant: any) => restaurant.id)
  const ownerIds = uniqueStrings(restaurants.map((restaurant: any) => restaurant.ownerId))

  const [{ data: owners, error: ownerError }, { data: images, error: imageError }] =
    await Promise.all([
      options.includeOwner && ownerIds.length
        ? supabase.from("users").select("id, fullName, email, avatar").in("id", ownerIds)
        : Promise.resolve({ data: [], error: null }),
      options.includeImages && restaurantIds.length
        ? supabase
            .from("restaurant_images")
            .select("*")
            .in("restaurantId", restaurantIds)
            .order("displayOrder", { ascending: true })
        : Promise.resolve({ data: [], error: null }),
    ])

  if (ownerError) throwDatabaseError(ownerError, "Failed to load restaurant owners")
  if (imageError) throwDatabaseError(imageError, "Failed to load restaurant images")

  const ownerMap = new Map((owners ?? []).map((owner: any) => [owner.id, owner]))
  const imageMap = new Map<string, any[]>()

  for (const image of images ?? []) {
    const list = imageMap.get(image.restaurantId) ?? []
    list.push(image)
    imageMap.set(image.restaurantId, list)
  }

  return restaurants.map((restaurant: any) => ({
    ...restaurant,
    owner: options.includeOwner ? ownerMap.get(restaurant.ownerId) ?? null : undefined,
    images: options.includeImages ? imageMap.get(restaurant.id) ?? [] : undefined,
  }))
}

async function getDetailedRestaurant(
  supabase: any,
  restaurant: any,
  options: { onlyAvailableMenuItems?: boolean } = {}
) {
  const [
    { data: images, error: imagesError },
    { data: tableMaps, error: tableMapsError },
    { data: tables, error: tablesError },
    { data: categories, error: categoriesError },
    { data: items, error: itemsError },
    { data: reviews, error: reviewsError },
    { data: owner, error: ownerError },
  ] = await Promise.all([
    supabase
      .from("restaurant_images")
      .select("*")
      .eq("restaurantId", restaurant.id)
      .order("displayOrder", { ascending: true }),
    supabase
      .from("table_maps")
      .select("*")
      .eq("restaurantId", restaurant.id)
      .order("uploadedAt", { ascending: false })
      .limit(1),
    supabase
      .from("restaurant_tables")
      .select("*")
      .eq("restaurantId", restaurant.id)
      .order("tableNumber", { ascending: true }),
    supabase
      .from("menu_categories")
      .select("*")
      .eq("restaurantId", restaurant.id)
      .order("displayOrder", { ascending: true }),
    (() => {
      let query = supabase
        .from("menu_items")
        .select("*")
        .eq("restaurantId", restaurant.id)
        .order("name", { ascending: true })
      if (options.onlyAvailableMenuItems) {
        query = query.eq("isAvailable", true)
      }
      return query
    })(),
    supabase
      .from("reviews")
      .select("*")
      .eq("restaurantId", restaurant.id)
      .order("createdAt", { ascending: false })
      .limit(10),
    supabase
      .from("users")
      .select("id, fullName, email, avatar")
      .eq("id", restaurant.ownerId)
      .maybeSingle(),
  ])

  if (imagesError) throwDatabaseError(imagesError, "Failed to load restaurant images")
  if (tableMapsError) throwDatabaseError(tableMapsError, "Failed to load table map")
  if (tablesError) throwDatabaseError(tablesError, "Failed to load tables")
  if (categoriesError) throwDatabaseError(categoriesError, "Failed to load menu categories")
  if (itemsError) throwDatabaseError(itemsError, "Failed to load menu items")
  if (reviewsError) throwDatabaseError(reviewsError, "Failed to load reviews")
  if (ownerError) throwDatabaseError(ownerError, "Failed to load restaurant owner")

  const reviewCustomerIds = uniqueStrings((reviews ?? []).map((review: any) => review.customerId))
  const { data: reviewCustomers, error: reviewCustomersError } = reviewCustomerIds.length
    ? await supabase
        .from("users")
        .select("id, fullName, avatar")
        .in("id", reviewCustomerIds)
    : { data: [], error: null }

  if (reviewCustomersError) {
    throwDatabaseError(reviewCustomersError, "Failed to load review authors")
  }

  const customerMap = new Map((reviewCustomers ?? []).map((customer: any) => [customer.id, customer]))
  const itemsByCategoryId = new Map<string, any[]>()

  for (const item of items ?? []) {
    const list = itemsByCategoryId.get(item.categoryId) ?? []
    list.push(item)
    itemsByCategoryId.set(item.categoryId, list)
  }

  return {
    ...restaurant,
    images: images ?? [],
    tableMaps: tableMaps ?? [],
    tables: tables ?? [],
    menuCategories: (categories ?? []).map((category: any) => ({
      ...category,
      items: itemsByCategoryId.get(category.id) ?? [],
    })),
    reviews: (reviews ?? []).map((review: any) => ({
      ...review,
      customer: customerMap.get(review.customerId) ?? null,
    })),
    owner,
  }
}

function withRestaurantFilters(query: any, input?: {
  city?: string
  cuisine?: string
  occasion?: string
  priceRange?: string
  minRating?: number
  search?: string
}) {
  let nextQuery = query.eq("isVerified", true).eq("isActive", true)

  if (input?.city) {
    nextQuery = nextQuery.ilike("city", `%${input.city}%`)
  }
  if (input?.priceRange) {
    nextQuery = nextQuery.eq("priceRange", input.priceRange)
  }
  if (input?.minRating) {
    nextQuery = nextQuery.gte("averageRating", input.minRating)
  }
  if (input?.cuisine) {
    nextQuery = nextQuery.ilike("cuisineTags", `%${input.cuisine}%`)
  }
  if (input?.occasion) {
    nextQuery = nextQuery.ilike("occasionTags", `%${input.occasion}%`)
  }
  if (input?.search) {
    nextQuery = nextQuery.or(
      `name.ilike.%${input.search}%,cuisineTags.ilike.%${input.search}%`
    )
  }

  return nextQuery
}

export const restaurantRouter = router({
  list: publicProcedure
    .input(
      z.object({
        city: z.string().optional(),
        cuisine: z.string().optional(),
        occasion: z.string().optional(),
        priceRange: z.string().optional(),
        minRating: z.number().optional(),
        search: z.string().optional(),
        limit: z.number().min(1).max(50).default(20),
        cursor: z.string().optional(),
      }).optional()
    )
    .query(async ({ ctx, input }) => {
      const query = withRestaurantFilters(ctx.supabase.from("restaurants").select("*"), input)
        .order("averageRating", { ascending: false })
        .limit(input?.limit ?? 20)

      const { data, error } = await query
      if (error) throwDatabaseError(error, "Failed to load restaurants")

      return hydrateRestaurants(ctx.supabase, data ?? [], {
        includeOwner: true,
        includeImages: true,
      })
    }),

  getById: publicProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ ctx, input }) => {
      const { data: restaurant, error } = await ctx.supabase
        .from("restaurants")
        .select("*")
        .eq("id", input.id)
        .maybeSingle()

      if (error) throwDatabaseError(error, "Failed to load restaurant")
      if (!restaurant) throw new TRPCError({ code: "NOT_FOUND" })

      return getDetailedRestaurant(ctx.supabase, restaurant, {
        onlyAvailableMenuItems: true,
      })
    }),

  search: publicProcedure
    .input(z.object({ query: z.string() }))
    .query(async ({ ctx, input }) => {
      const { data, error } = await ctx.supabase
        .from("restaurants")
        .select("id, name, city, cuisineTags")
        .eq("isVerified", true)
        .eq("isActive", true)
        .or(
          `name.ilike.%${input.query}%,city.ilike.%${input.query}%,cuisineTags.ilike.%${input.query}%`
        )
        .limit(10)

      if (error) throwDatabaseError(error, "Failed to search restaurants")
      return data ?? []
    }),

  getNearby: publicProcedure
    .input(
      z.object({
        lat: z.number(),
        lng: z.number(),
        radius: z.number().default(10),
      })
    )
    .query(async ({ ctx, input }) => {
      const { data, error } = await ctx.supabase
        .from("restaurants")
        .select("*")
        .eq("isVerified", true)
        .eq("isActive", true)

      if (error) throwDatabaseError(error, "Failed to load restaurants")

      const restaurants = await hydrateRestaurants(ctx.supabase, data ?? [], {
        includeImages: true,
      })

      return restaurants
        .filter((restaurant) => {
          const distance = getDistance(
            input.lat,
            input.lng,
            restaurant.latitude,
            restaurant.longitude
          )
          return distance <= input.radius
        })
        .map((restaurant: any) => ({
          ...restaurant,
          distance: getDistance(
            input.lat,
            input.lng,
            restaurant.latitude,
            restaurant.longitude
          ),
        }))
        .sort((a, b) => a.distance - b.distance)
    }),

  getFeatured: publicProcedure.query(async ({ ctx }) => {
    const { data, error } = await ctx.supabase
      .from("restaurants")
      .select("*")
      .eq("isVerified", true)
      .eq("isActive", true)
      .order("averageRating", { ascending: false })
      .limit(10)

    if (error) throwDatabaseError(error, "Failed to load featured restaurants")
    return hydrateRestaurants(ctx.supabase, data ?? [], { includeImages: true })
  }),

  getByCuisine: publicProcedure
    .input(z.object({ cuisine: z.string() }))
    .query(async ({ ctx, input }) => {
      const { data, error } = await ctx.supabase
        .from("restaurants")
        .select("*")
        .eq("isVerified", true)
        .eq("isActive", true)
        .ilike("cuisineTags", `%${input.cuisine}%`)
        .limit(20)

      if (error) throwDatabaseError(error, "Failed to load restaurants")
      return hydrateRestaurants(ctx.supabase, data ?? [], { includeImages: true })
    }),

  getByOccasion: publicProcedure
    .input(z.object({ occasion: z.string() }))
    .query(async ({ ctx, input }) => {
      const { data, error } = await ctx.supabase
        .from("restaurants")
        .select("*")
        .eq("isVerified", true)
        .eq("isActive", true)
        .ilike("occasionTags", `%${input.occasion}%`)
        .limit(20)

      if (error) throwDatabaseError(error, "Failed to load restaurants")
      return hydrateRestaurants(ctx.supabase, data ?? [], { includeImages: true })
    }),

  getTopRated: publicProcedure.query(async ({ ctx }) => {
    const { data, error } = await ctx.supabase
      .from("restaurants")
      .select("*")
      .eq("isVerified", true)
      .eq("isActive", true)
      .order("averageRating", { ascending: false })
      .limit(10)

    if (error) throwDatabaseError(error, "Failed to load top rated restaurants")
    return hydrateRestaurants(ctx.supabase, data ?? [], { includeImages: true })
  }),

  getNewlyAdded: publicProcedure.query(async ({ ctx }) => {
    const { data, error } = await ctx.supabase
      .from("restaurants")
      .select("*")
      .eq("isVerified", true)
      .eq("isActive", true)
      .order("createdAt", { ascending: false })
      .limit(10)

    if (error) throwDatabaseError(error, "Failed to load new restaurants")
    return hydrateRestaurants(ctx.supabase, data ?? [], { includeImages: true })
  }),

  create: repProcedure
    .input(
      z.object({
        name: z.string(),
        description: z.string(),
        address: z.string(),
        city: z.string(),
        postcode: z.string(),
        latitude: z.number(),
        longitude: z.number(),
        phone: z.string(),
        email: z.string().email(),
        website: z.string().optional(),
        priceRange: z.string(),
        cuisineTags: z.array(z.string()),
        occasionTags: z.array(z.string()),
        coverImage: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const { data: existing, error: existingError } = await ctx.supabase
        .from("restaurants")
        .select("id")
        .eq("ownerId", ctx.session.user.id)
        .maybeSingle()

      if (existingError) throwDatabaseError(existingError, "Failed to check existing restaurant")
      if (existing) {
        throw new TRPCError({
          code: "CONFLICT",
          message: "You already have a restaurant",
        })
      }

      const { data, error } = await ctx.supabase
        .from("restaurants")
        .insert({
          ...input,
          ownerId: ctx.session.user.id,
          cuisineTags: JSON.stringify(input.cuisineTags),
          occasionTags: JSON.stringify(input.occasionTags),
        })
        .select("*")
        .single()

      if (error) throwDatabaseError(error, "Failed to create restaurant")
      return data
    }),

  update: repProcedure
    .input(
      z.object({
        id: z.string(),
        name: z.string().optional(),
        description: z.string().optional(),
        address: z.string().optional(),
        city: z.string().optional(),
        postcode: z.string().optional(),
        latitude: z.number().optional(),
        longitude: z.number().optional(),
        phone: z.string().optional(),
        email: z.string().email().optional(),
        website: z.string().optional(),
        priceRange: z.string().optional(),
        cuisineTags: z.array(z.string()).optional(),
        occasionTags: z.array(z.string()).optional(),
        coverImage: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const { id, cuisineTags, occasionTags, ...data } = input

      const { data: restaurant, error: restaurantError } = await ctx.supabase
        .from("restaurants")
        .select("*")
        .eq("id", id)
        .maybeSingle()

      if (restaurantError) throwDatabaseError(restaurantError, "Failed to load restaurant")
      if (!restaurant || restaurant.ownerId !== ctx.session.user.id) {
        throw new TRPCError({ code: "FORBIDDEN" })
      }

      const { data: updated, error } = await ctx.supabase
        .from("restaurants")
        .update({
          ...data,
          cuisineTags: cuisineTags ? JSON.stringify(cuisineTags) : undefined,
          occasionTags: occasionTags ? JSON.stringify(occasionTags) : undefined,
        })
        .eq("id", id)
        .select("*")
        .single()

      if (error) throwDatabaseError(error, "Failed to update restaurant")
      return updated
    }),

  addImage: repProcedure
    .input(
      z.object({
        restaurantId: z.string(),
        imageUrl: z.string(),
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

      const { data: existingImages, error: countError } = await ctx.supabase
        .from("restaurant_images")
        .select("id")
        .eq("restaurantId", input.restaurantId)

      if (countError) throwDatabaseError(countError, "Failed to load restaurant images")

      const { data, error } = await ctx.supabase
        .from("restaurant_images")
        .insert({
          restaurantId: input.restaurantId,
          imageUrl: input.imageUrl,
          displayOrder: existingImages?.length ?? 0,
        })
        .select("*")
        .single()

      if (error) throwDatabaseError(error, "Failed to add restaurant image")
      return data
    }),

  deleteImage: repProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const { data: image, error: imageError } = await ctx.supabase
        .from("restaurant_images")
        .select("*")
        .eq("id", input.id)
        .maybeSingle()

      if (imageError) throwDatabaseError(imageError, "Failed to load image")
      if (!image) {
        throw new TRPCError({ code: "NOT_FOUND" })
      }

      const { data: restaurant, error: restaurantError } = await ctx.supabase
        .from("restaurants")
        .select("id, ownerId")
        .eq("id", image.restaurantId)
        .maybeSingle()

      if (restaurantError) throwDatabaseError(restaurantError, "Failed to load restaurant")
      if (!restaurant || restaurant.ownerId !== ctx.session.user.id) {
        throw new TRPCError({ code: "FORBIDDEN" })
      }

      const { data, error } = await ctx.supabase
        .from("restaurant_images")
        .delete()
        .eq("id", input.id)
        .select("*")
        .single()

      if (error) throwDatabaseError(error, "Failed to delete image")
      return data
    }),

  getMyRestaurant: repProcedure.query(async ({ ctx }) => {
    const { data: restaurant, error } = await ctx.supabase
      .from("restaurants")
      .select("*")
      .eq("ownerId", ctx.session.user.id)
      .maybeSingle()

    if (error) throwDatabaseError(error, "Failed to load restaurant")
    if (!restaurant) return null

    return getDetailedRestaurant(ctx.supabase, restaurant)
  }),
})

function getDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371
  const dLat = toRad(lat2 - lat1)
  const dLon = toRad(lon2 - lon1)
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2)
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  return R * c
}

function toRad(deg: number): number {
  return deg * (Math.PI / 180)
}
