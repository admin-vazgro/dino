"use client"

import Link from "next/link"
import { inferRouterOutputs } from "@trpc/server"
import { Heart, Star, MapPin } from "lucide-react"
import { useState } from "react"
import { trpc } from "@/lib/trpc"
import type { AppRouter } from "@/server"

type RouterOutputs = inferRouterOutputs<AppRouter>
type RestaurantSummary = NonNullable<RouterOutputs["restaurant"]["list"]>[number]

interface RestaurantCardProps {
  restaurant: RestaurantSummary
  isFavourited: boolean
  onFavouriteChange?: () => void
  featured?: boolean
}

export function RestaurantCard({ restaurant, isFavourited, onFavouriteChange, featured }: RestaurantCardProps) {
  const [pendingFavourite, setPendingFavourite] = useState<boolean | null>(null)
  const optimistic = pendingFavourite ?? isFavourited

  const addFav = trpc.user.addFavourite.useMutation({
    onSuccess: () => onFavouriteChange?.(),
    onError: () => setPendingFavourite(false),
    onSettled: () => setPendingFavourite(null),
  })
  const removeFav = trpc.user.removeFavourite.useMutation({
    onSuccess: () => onFavouriteChange?.(),
    onError: () => setPendingFavourite(true),
    onSettled: () => setPendingFavourite(null),
  })

  const handleToggle = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    const next = !optimistic
    setPendingFavourite(next)
    if (next) addFav.mutate({ restaurantId: restaurant.id })
    else removeFav.mutate({ restaurantId: restaurant.id })
  }

  const cuisineTags: string[] = (() => {
    try { return JSON.parse(restaurant.cuisineTags || "[]") } catch { return [] }
  })()

  const priceLabel =
    restaurant.priceRange === "LOW"    ? "GBP 10–20" :
    restaurant.priceRange === "MEDIUM" ? "GBP 20–40" : "GBP 40+"

  return (
    <Link href={`/restaurants/${restaurant.id}`} className="group block">
      {/* Card shell */}
      <div className="bg-white border border-[#d6d6d6] rounded-[20px] overflow-hidden">
        {/* Image */}
        <div className="relative h-[170px] sm:h-[208px] w-full rounded-t-[20px] overflow-hidden">
          {restaurant.images?.[0]?.imageUrl ? (
            <img
              src={restaurant.images[0].imageUrl}
              alt={restaurant.name}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-gray-100 to-gray-200 flex items-center justify-center">
              <span className="text-5xl">🍽️</span>
            </div>
          )}

          {/* Heart */}
          <button
            onClick={handleToggle}
            className="absolute top-3 right-3 w-8 h-8 rounded-full bg-white/80 backdrop-blur-sm flex items-center justify-center hover:scale-110 transition-transform shadow-sm"
            aria-label={optimistic ? "Remove from favourites" : "Add to favourites"}
          >
            <Heart
              className={`w-4 h-4 transition-colors ${optimistic ? "fill-rose-500 text-rose-500" : "text-gray-500"}`}
            />
          </button>

          {/* Rating badge */}
          {restaurant.averageRating != null && (
            <div className="absolute bottom-3 left-3 flex items-center gap-1 bg-white rounded-lg px-2 py-1 shadow-md">
              <Star className="w-3 h-3 text-yellow-400 fill-yellow-400" />
              <span className="text-xs font-semibold text-gray-800">{restaurant.averageRating.toFixed(1)}</span>
            </div>
          )}
        </div>

        {/* Body */}
        <div className="px-4 py-3 flex flex-col gap-[6px]">
          <p className="text-[12px] font-medium text-[#9ba5b5]">
            {cuisineTags.length > 0 ? cuisineTags[0] : "Restaurant"}
          </p>
          <p className="text-[16px] font-bold text-[#111827] truncate">{restaurant.name}</p>
          <p className="text-[13px] font-medium text-[#6b7280] flex items-center gap-1">
            <MapPin className="w-3 h-3 shrink-0" />
            {restaurant.city}
          </p>
          <p className="text-[13px] font-medium text-[#374151]">{priceLabel}</p>
        </div>
      </div>
    </Link>
  )
}
