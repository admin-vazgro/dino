"use client"

import { Suspense, useEffect, useRef, useState, type Dispatch, type SetStateAction } from "react"
import Link from "next/link"
import { Bricolage_Grotesque, Manrope } from "next/font/google"
import { useSearchParams } from "next/navigation"
import { signOut, useSession } from "next-auth/react"
import { inferRouterOutputs } from "@trpc/server"
import type { AppRouter } from "@/server"
import { trpc } from "@/lib/trpc"
import { cn, getInitials } from "@/lib/utils"
import { Bell, ChevronDown, Heart, LogOut, Search, Settings, User, X } from "lucide-react"

const bricolage = Bricolage_Grotesque({
  subsets: ["latin"],
  weight: ["500"],
})

const manrope = Manrope({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
})

const CATEGORY_CHIPS = [
  { label: "All", value: "", icon: "🍽️" },
  { label: "Italian", value: "Italian", icon: "🍝" },
  { label: "Japanese", value: "Japanese", icon: "🍣" },
  { label: "Indian", value: "Indian", icon: "🍛" },
  { label: "Seafood", value: "Seafood", icon: "🦞" },
  { label: "Steakhouse", value: "Steakhouse", icon: "🥩" },
  { label: "British", value: "British", icon: "🫖" },
  { label: "French", value: "French", icon: "🥐" },
  { label: "Chinese", value: "Chinese", icon: "🥟" },
  { label: "Thai", value: "Thai", icon: "🍜" },
  { label: "Mexican", value: "Mexican", icon: "🌮" },
  { label: "Vegan", value: "Vegan", icon: "🥗" },
  { label: "Mediterranean", value: "Mediterranean", icon: "🫒" },
]

const PARTY_SIZES = ["Any", "2", "4", "6", "8", "10+"]

const VIBE_OPTIONS = [
  { value: "Date Night", label: "Date", icon: "💕" },
  { value: "Business", label: "Business", icon: "💼" },
  { value: "Family", label: "Family", icon: "👨‍👩‍👧‍👦" },
  { value: "Group", label: "Group", icon: "👥" },
  { value: "Vegan Friendly", label: "Vegan", icon: "🥗" },
]

const FEATURE_OPTIONS = [
  "Outdoor Seating",
  "Private Dining",
  "Cocktail Bar",
  "Vegan Options",
  "Live Music",
  "Parking",
]

const BOOKING_OPTIONS = [
  { value: "available_tonight", label: "Available Tonight" },
  { value: "instant_confirm", label: "Instant Confirmation" },
]

type RouterOutputs = inferRouterOutputs<AppRouter>
type RestaurantListItem = NonNullable<RouterOutputs["restaurant"]["list"]>[number]
type FavouriteRestaurant = RouterOutputs["user"]["getFavourites"][number]
type NotificationItem = RouterOutputs["user"]["getNotifications"][number]
type SearchResultItem = RouterOutputs["restaurant"]["search"][number]

type StringSetter = Dispatch<SetStateAction<string>>
type StringArraySetter = Dispatch<SetStateAction<string[]>>

function getPriceBounds(priceRange: string) {
  if (priceRange === "LOW") return { min: 0, max: 1 }
  if (priceRange === "MEDIUM") return { min: 1, max: 2 }
  if (priceRange === "HIGH") return { min: 2, max: 3 }
  return { min: 0, max: 3 }
}

function getPriceRangeFromBounds(min: number, max: number) {
  if (min === 0 && max === 3) return ""
  if (max <= 1) return "LOW"
  if (min >= 2) return "HIGH"
  return "MEDIUM"
}

function FilterToggle({
  value,
  onChange,
}: {
  value: boolean
  onChange: (next: boolean) => void
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={value}
      onClick={() => onChange(!value)}
      className={cn(
        "relative shrink-0 h-[26px] w-[46px] rounded-full transition-colors duration-200",
        value ? "bg-[#111827]" : "bg-[#e5e7eb]"
      )}
    >
      <span
        className={cn(
          "absolute top-[3px] h-[20px] w-[20px] rounded-full bg-white shadow-sm transition-all duration-200",
          value ? "left-[23px]" : "left-[3px]"
        )}
      />
    </button>
  )
}

function Sidebar({
  selectedPrice,
  setSelectedPrice,
  minPricePosition,
  setMinPricePosition,
  maxPricePosition,
  setMaxPricePosition,
  partySize,
  setPartySize,
  selectedCuisine,
  setSelectedCuisine,
  selectedOccasion,
  setSelectedOccasion,
  features,
  setFeatures,
}: {
  selectedPrice: string
  setSelectedPrice: StringSetter
  minPricePosition: number
  setMinPricePosition: Dispatch<SetStateAction<number>>
  maxPricePosition: number
  setMaxPricePosition: Dispatch<SetStateAction<number>>
  partySize: string
  setPartySize: StringSetter
  selectedCuisine: string
  setSelectedCuisine: StringSetter
  selectedOccasion: string
  setSelectedOccasion: StringSetter
  features: string[]
  setFeatures: StringArraySetter
}) {
  const [showMoreCuisine, setShowMoreCuisine] = useState(false)
  const [showMoreVibes, setShowMoreVibes] = useState(false)
  const [showMoreFeatures, setShowMoreFeatures] = useState(false)

  const visibleCuisines = showMoreCuisine ? CATEGORY_CHIPS.slice(1) : CATEGORY_CHIPS.slice(1, 5)
  const visibleVibes = showMoreVibes ? VIBE_OPTIONS : VIBE_OPTIONS.slice(0, 4)
  const visibleFeatures = showMoreFeatures ? FEATURE_OPTIONS : FEATURE_OPTIONS.slice(0, 4)

  const minimumLabel =
    minPricePosition === 0
      ? "Any"
      : minPricePosition === 1
        ? "GBP 10"
        : minPricePosition === 2
          ? "GBP 20"
          : "GBP 40"
  const maximumLabel =
    maxPricePosition === 0
      ? "GBP 10"
      : maxPricePosition === 1
        ? "GBP 20"
        : maxPricePosition === 2
          ? "GBP 40"
          : "GBP 80+"

  return (
    <div className="rounded-[10px] bg-[#f6f6f6] px-4 py-6">
      <div className="space-y-8">
        <section className="space-y-6">
          <p className={cn("text-[12px] font-medium leading-4 text-[#323439]", manrope.className)}>
            Price range
          </p>

          <div className="space-y-[18px]">
            <div className="relative h-5 flex items-center">
              {/* Full track */}
              <div className="absolute left-0 right-0 top-1/2 -translate-y-1/2 h-[3px] rounded-full bg-[#e5e7eb]" />
              {/* Active track */}
              <div
                className="absolute top-1/2 -translate-y-1/2 h-[3px] rounded-full bg-[#111827]"
                style={{
                  left: `${(minPricePosition / 3) * 100}%`,
                  right: `${100 - (maxPricePosition / 3) * 100}%`,
                }}
              />
              {/* Min thumb */}
              <input
                type="range"
                min={0}
                max={3}
                step={1}
                value={minPricePosition}
                onChange={(e) => {
                  const nextMin = Math.min(Number(e.target.value), maxPricePosition)
                  setMinPricePosition(nextMin)
                  setSelectedPrice(getPriceRangeFromBounds(nextMin, maxPricePosition))
                }}
                style={{ zIndex: minPricePosition === maxPricePosition ? 5 : 3 }}
                className="pointer-events-none absolute inset-0 h-full w-full appearance-none bg-transparent
                  [&::-webkit-slider-runnable-track]:appearance-none [&::-webkit-slider-runnable-track]:bg-transparent [&::-webkit-slider-runnable-track]:h-0
                  [&::-moz-range-track]:bg-transparent [&::-moz-range-track]:h-0
                  [&::-webkit-slider-thumb]:pointer-events-auto
                  [&::-webkit-slider-thumb]:h-[18px] [&::-webkit-slider-thumb]:w-[18px]
                  [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full
                  [&::-webkit-slider-thumb]:bg-[#111827] [&::-webkit-slider-thumb]:cursor-pointer
                  [&::-moz-range-thumb]:pointer-events-auto
                  [&::-moz-range-thumb]:h-[18px] [&::-moz-range-thumb]:w-[18px]
                  [&::-moz-range-thumb]:appearance-none [&::-moz-range-thumb]:rounded-full
                  [&::-moz-range-thumb]:bg-[#111827] [&::-moz-range-thumb]:border-0
                  [&::-moz-range-thumb]:cursor-pointer"
                aria-label="Minimum price"
              />
              {/* Max thumb */}
              <input
                type="range"
                min={0}
                max={3}
                step={1}
                value={maxPricePosition}
                onChange={(e) => {
                  const nextMax = Math.max(Number(e.target.value), minPricePosition)
                  setMaxPricePosition(nextMax)
                  setSelectedPrice(getPriceRangeFromBounds(minPricePosition, nextMax))
                }}
                style={{ zIndex: 4 }}
                className="pointer-events-none absolute inset-0 h-full w-full appearance-none bg-transparent
                  [&::-webkit-slider-runnable-track]:appearance-none [&::-webkit-slider-runnable-track]:bg-transparent [&::-webkit-slider-runnable-track]:h-0
                  [&::-moz-range-track]:bg-transparent [&::-moz-range-track]:h-0
                  [&::-webkit-slider-thumb]:pointer-events-auto
                  [&::-webkit-slider-thumb]:h-[18px] [&::-webkit-slider-thumb]:w-[18px]
                  [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full
                  [&::-webkit-slider-thumb]:bg-[#111827] [&::-webkit-slider-thumb]:cursor-pointer
                  [&::-moz-range-thumb]:pointer-events-auto
                  [&::-moz-range-thumb]:h-[18px] [&::-moz-range-thumb]:w-[18px]
                  [&::-moz-range-thumb]:appearance-none [&::-moz-range-thumb]:rounded-full
                  [&::-moz-range-thumb]:bg-[#111827] [&::-moz-range-thumb]:border-0
                  [&::-moz-range-thumb]:cursor-pointer"
                aria-label="Maximum price"
              />
            </div>

            <div className="flex justify-between text-[11px] text-[#9ba5b5]">
              <span>£10</span>
              <span>£20</span>
              <span>£40</span>
              <span>£80+</span>
            </div>

            <div className="flex gap-[10px]">
              <div className="flex h-[50px] flex-1 flex-col justify-center rounded-[10px] border border-[#e5e7eb] bg-white px-[11px] py-[9px]">
                <span className={cn("text-[10px] leading-[14px] text-[#d1d5db]", manrope.className)}>Minimum</span>
                <span className={cn("text-[13px] leading-[18px] text-[#374151]", manrope.className)}>{minimumLabel}</span>
              </div>
              <div className="flex h-[50px] flex-1 flex-col justify-center rounded-[10px] border border-[#e5e7eb] bg-white px-[11px] py-[9px]">
                <span className={cn("text-[10px] leading-[14px] text-[#d1d5db]", manrope.className)}>Maximum</span>
                <span className={cn("text-[13px] leading-[18px] text-[#374151]", manrope.className)}>{maximumLabel}</span>
              </div>
            </div>
          </div>
        </section>

        <section className="space-y-6">
          <p className={cn("text-[12px] font-medium leading-4 text-[#323439]", manrope.className)}>Party size</p>
          <div className="flex flex-wrap gap-2">
            {PARTY_SIZES.map((size) => {
              const active = size === "Any" ? partySize === "" : partySize === size

              return (
                <button
                  key={size}
                  type="button"
                  onClick={() => setPartySize(size === "Any" ? "" : active ? "" : size)}
                  className={cn(
                    "flex h-10 items-center justify-center rounded-full border text-[13px] font-medium leading-[18px] transition-colors",
                    size === "Any" ? "px-4" : size === "10+" ? "px-3.5" : "w-10",
                    active
                      ? "border-[#111827] bg-[#111827] text-white"
                      : "border-[#e5e7eb] bg-white text-[#6b7280] hover:border-[#d1d5db]",
                    manrope.className
                  )}
                >
                  {size}
                </button>
              )
            })}
          </div>
        </section>

        <section className="space-y-[18px] border-t border-[#f1f2f4] pt-[18px]">
          <div className="space-y-6">
            <p className={cn("text-[12px] font-medium leading-4 text-[#323439]", manrope.className)}>Cuisine</p>
            <div className="flex flex-wrap gap-[8px]">
              {visibleCuisines.map((cuisine) => {
                const active = selectedCuisine === cuisine.value

                return (
                  <button
                    key={cuisine.value}
                    type="button"
                    onClick={() => setSelectedCuisine(active ? "" : cuisine.value)}
                    className={cn(
                      "inline-flex items-center gap-2 rounded-[12px] border px-3 py-[9px] transition-colors",
                      active ? "border-[#111827] bg-white" : "border-[#e5e7eb] bg-white hover:border-[#d1d5db]"
                    )}
                  >
                    <span className="text-[16px] leading-5">{cuisine.icon}</span>
                    <span className={cn("text-[12px] font-medium leading-4 text-[#374151]", manrope.className)}>
                      {cuisine.label}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>

          {CATEGORY_CHIPS.length > 5 && (
            <button
              type="button"
              onClick={() => setShowMoreCuisine((open) => !open)}
              className={cn("text-[13px] font-bold leading-[18px] text-[#111827]", manrope.className)}
            >
              {showMoreCuisine ? "Show less" : "Show more +"}
            </button>
          )}
        </section>

        <section className="space-y-[18px] border-t border-[#f1f2f4] pt-[18px]">
          <div className="space-y-6">
            <p className={cn("text-[12px] font-medium leading-4 text-[#323439]", manrope.className)}>Vibe</p>
            <div className="grid grid-cols-2 gap-[8px]">
              {visibleVibes.map((occasion) => {
                const active = selectedOccasion === occasion.value

                return (
                  <button
                    key={occasion.value}
                    type="button"
                    onClick={() => setSelectedOccasion(active ? "" : occasion.value)}
                    className={cn(
                      "flex items-center gap-2 rounded-[12px] border px-3 py-[9px] transition-colors",
                      active ? "border-[#111827] bg-white" : "border-[#e5e7eb] bg-white hover:border-[#d1d5db]"
                    )}
                  >
                    <span className="text-[14px] leading-none shrink-0">{occasion.icon}</span>
                    <span className={cn("text-[12px] font-medium leading-4 text-[#374151] truncate", manrope.className)}>
                      {occasion.label}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>

          {VIBE_OPTIONS.length > 4 && (
            <button
              type="button"
              onClick={() => setShowMoreVibes((open) => !open)}
              className={cn("text-[13px] font-bold leading-[18px] text-[#111827]", manrope.className)}
            >
              {showMoreVibes ? "Show less" : "Show more +"}
            </button>
          )}
        </section>

        <section className="space-y-[18px] border-t border-[#f1f2f4] pt-[18px]">
          <div className="space-y-6">
            <p className={cn("text-[12px] font-medium leading-4 text-[#9ba5b5]", manrope.className)}>Features</p>
            <div className="space-y-3">
              {visibleFeatures.map((feature) => {
                const active = features.includes(feature)

                return (
                  <div key={feature} className="flex items-center justify-between gap-3">
                    <span className={cn("text-[14px] leading-[19px] text-[#374151]", manrope.className)}>
                      {feature}
                    </span>
                    <FilterToggle
                      value={active}
                      onChange={(nextValue) =>
                        setFeatures((previous) =>
                          nextValue ? [...previous, feature] : previous.filter((item) => item !== feature)
                        )
                      }
                    />
                  </div>
                )
              })}
            </div>
          </div>

          {FEATURE_OPTIONS.length > 4 && (
            <button
              type="button"
              onClick={() => setShowMoreFeatures((open) => !open)}
              className={cn("text-[13px] font-bold leading-[18px] text-[#111827]", manrope.className)}
            >
              {showMoreFeatures ? "Show less" : "Show more +"}
            </button>
          )}
        </section>

        <section className="space-y-6 border-t border-[#f1f2f4] pt-[18px]">
          <p className={cn("text-[12px] font-medium leading-4 text-[#9ba5b5]", manrope.className)}>
            Booking options
          </p>
          <div className="space-y-3">
            {BOOKING_OPTIONS.map((option) => {
              const active = features.includes(option.value)

              return (
                <div key={option.value} className="flex items-center justify-between gap-3">
                  <span className={cn("text-[14px] leading-[19px] text-[#374151]", manrope.className)}>
                    {option.label}
                  </span>
                  <FilterToggle
                    value={active}
                    onChange={(nextValue) =>
                      setFeatures((previous) =>
                        nextValue ? [...previous, option.value] : previous.filter((item) => item !== option.value)
                      )
                    }
                  />
                </div>
              )
            })}
          </div>
        </section>
      </div>
    </div>
  )
}

function ExploreRestaurantCard({
  restaurant,
  isFavourited,
  onFavouriteChange,
}: {
  restaurant: RestaurantListItem
  isFavourited: boolean
  onFavouriteChange: () => void
}) {
  const [pendingFavourite, setPendingFavourite] = useState<boolean | null>(null)

  const addFavourite = trpc.user.addFavourite.useMutation({
    onSuccess: () => {
      setPendingFavourite(null)
      onFavouriteChange()
    },
    onError: () => setPendingFavourite(null),
  })

  const removeFavourite = trpc.user.removeFavourite.useMutation({
    onSuccess: () => {
      setPendingFavourite(null)
      onFavouriteChange()
    },
    onError: () => setPendingFavourite(null),
  })

  const displayedFavourite = pendingFavourite ?? isFavourited

  const cuisineTags: string[] = (() => {
    try {
      return JSON.parse(restaurant.cuisineTags || "[]") as string[]
    } catch {
      return []
    }
  })()

  const priceLabel =
    restaurant.priceRange === "LOW" ? "GBP 10-20" :
    restaurant.priceRange === "MEDIUM" ? "GBP 20-40" :
    "GBP 40+"

  return (
    <Link href={`/restaurants/${restaurant.id}`} className="group block">
      <div className="overflow-hidden rounded-[16px] bg-white">
        {/* Image */}
        <div className="relative h-[200px] overflow-hidden rounded-[16px]">
          {restaurant.images?.[0]?.imageUrl ? (
            <img
              src={restaurant.images[0].imageUrl}
              alt={restaurant.name}
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#f7d4be] via-[#f0e2cc] to-[#dce7e1] text-5xl">
              🍽️
            </div>
          )}
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault()
              e.stopPropagation()
              const next = !displayedFavourite
              setPendingFavourite(next)
              if (next) addFavourite.mutate({ restaurantId: restaurant.id })
              else removeFavourite.mutate({ restaurantId: restaurant.id })
            }}
            aria-label={displayedFavourite ? "Remove from favourites" : "Add to favourites"}
            className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-white/85 shadow-sm backdrop-blur-sm transition-transform hover:scale-105"
          >
            <Heart className={cn("h-4 w-4 text-[#6b7280]", displayedFavourite && "fill-rose-500 text-rose-500")} />
          </button>
        </div>

        {/* Info */}
        <div className="pt-3 pb-1">
          <p className={cn("truncate text-[15px] font-semibold text-[#111827]", manrope.className)}>
            {restaurant.name}
          </p>
          <div className="mt-1 flex items-center gap-2">
            <span className={cn("text-[13px] text-[#6b7280]", manrope.className)}>{restaurant.city}</span>
            {restaurant.averageRating > 0 && (
              <>
                <span className="text-[#d1d5db]">·</span>
                <span className="text-[#f59e0b] text-[13px]">★</span>
                <span className={cn("text-[13px] font-medium text-[#374151]", manrope.className)}>
                  {restaurant.averageRating.toFixed(1)}
                </span>
              </>
            )}
          </div>
          <p className={cn("mt-1 text-[13px] text-[#6b7280]", manrope.className)}>{priceLabel}</p>
        </div>
      </div>
    </Link>
  )
}

function SkeletonGrid() {
  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: 9 }).map((_, index) => (
        <div key={index} className="overflow-hidden rounded-[16px] bg-white">
          <div className="h-[200px] animate-pulse rounded-[16px] bg-gray-100" />
          <div className="space-y-2 px-4 pt-3">
            <div className="h-3 w-20 animate-pulse rounded bg-gray-100" />
            <div className="h-4 w-36 animate-pulse rounded bg-gray-100" />
            <div className="h-3 w-24 animate-pulse rounded bg-gray-100" />
            <div className="h-3 w-20 animate-pulse rounded bg-gray-100" />
          </div>
        </div>
      ))}
    </div>
  )
}

function EmptyState({
  activeFilterCount,
  clearAll,
}: {
  activeFilterCount: number
  clearAll: () => void
}) {
  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center rounded-[20px] border border-dashed border-[#d6d6d6] px-6 text-center">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[#f6f6f6]">
        <Search className="h-6 w-6 text-[#9ba5b5]" />
      </div>
      <h3 className={cn("text-lg font-semibold text-[#111827]", manrope.className)}>No restaurants found</h3>
      <p className={cn("mt-2 max-w-sm text-sm text-[#6b7280]", manrope.className)}>
        Try another search or loosen one of your filters to see more places.
      </p>
      {activeFilterCount > 0 && (
        <button
          type="button"
          onClick={clearAll}
          className={cn("mt-5 text-sm font-semibold text-[#111827] underline", manrope.className)}
        >
          Clear all filters
        </button>
      )}
    </div>
  )
}

function ExploreContent() {
  const searchParams = useSearchParams()
  const { data: session } = useSession()
  const [searchQuery, setSearchQuery] = useState(searchParams.get("q") || "")
  const [searchFocused, setSearchFocused] = useState(false)
  const [selectedCuisine, setSelectedCuisine] = useState(searchParams.get("cuisine") || "")
  const [selectedOccasion, setSelectedOccasion] = useState(searchParams.get("occasion") || "")
  const [selectedPrice, setSelectedPrice] = useState("")
  const initialPriceBounds = getPriceBounds("")
  const [minPricePosition, setMinPricePosition] = useState(initialPriceBounds.min)
  const [maxPricePosition, setMaxPricePosition] = useState(initialPriceBounds.max)
  const [partySize, setPartySize] = useState("")
  const [features, setFeatures] = useState<string[]>([])
  const [showMobileFilters, setShowMobileFilters] = useState(false)
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const [notifOpen, setNotifOpen] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)
  const notifRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    function handleOutsideClick(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setDropdownOpen(false)
      }

      if (notifRef.current && !notifRef.current.contains(event.target as Node)) {
        setNotifOpen(false)
      }
    }

    document.addEventListener("mousedown", handleOutsideClick)
    return () => document.removeEventListener("mousedown", handleOutsideClick)
  }, [])

  const { data: restaurants, isLoading } = trpc.restaurant.list.useQuery({
    search: searchQuery || undefined,
    cuisine: selectedCuisine || undefined,
    occasion: selectedOccasion || undefined,
    priceRange: selectedPrice || undefined,
  })

  const { data: favourites = [], refetch: refetchFavourites } = trpc.user.getFavourites.useQuery(undefined, {
    enabled: !!session,
  })

  const { data: notifications = [], refetch: refetchNotifications } = trpc.user.getNotifications.useQuery(undefined, {
    enabled: !!session,
  })

  const markRead = trpc.user.markNotificationRead.useMutation({
    onSuccess: () => refetchNotifications(),
  })

  const { data: searchResults = [] } = trpc.restaurant.search.useQuery(
    { query: searchQuery },
    { enabled: searchQuery.length > 2 }
  )

  const favouriteIds = new Set(favourites.map((restaurant: FavouriteRestaurant) => restaurant.id))
  const unreadCount = notifications.filter((notification: NotificationItem) => !notification.isRead).length
  const initials = getInitials(session?.user?.name || "User")

  const activeFilterCount = [selectedCuisine, selectedOccasion, selectedPrice, partySize]
    .filter(Boolean)
    .length + features.length

  function clearAll() {
    setSelectedCuisine("")
    setSelectedOccasion("")
    setSelectedPrice("")
    setMinPricePosition(0)
    setMaxPricePosition(3)
    setPartySize("")
    setFeatures([])
  }

  const userMenu = session ? (
    <div className="absolute right-0 top-full z-50 mt-3 w-56 rounded-3xl border border-gray-100 bg-white py-1 shadow-[0_24px_50px_rgba(0,0,0,0.12)]">
      <div className="border-b border-gray-100 px-4 py-3">
        <p className="truncate text-sm font-semibold text-gray-900">{session.user?.name}</p>
        <p className="truncate text-xs text-gray-400">{session.user?.email}</p>
      </div>
      <Link
        href="/profile"
        className="flex items-center gap-3 px-4 py-3 text-sm text-gray-700 transition-colors hover:bg-gray-50"
        onClick={() => setDropdownOpen(false)}
      >
        <User className="h-4 w-4" />
        Profile
      </Link>
      <Link
        href="/profile"
        className="flex items-center gap-3 px-4 py-3 text-sm text-gray-700 transition-colors hover:bg-gray-50"
        onClick={() => setDropdownOpen(false)}
      >
        <Settings className="h-4 w-4" />
        Settings
      </Link>
      <button
        type="button"
        onClick={() => signOut({ redirectTo: "/" })}
        className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm text-red-600 transition-colors hover:bg-red-50"
      >
        <LogOut className="h-4 w-4" />
        Logout
      </button>
    </div>
  ) : null

  const notificationMenu = (
    <div className="absolute right-0 top-full z-50 mt-3 w-80 max-h-96 overflow-y-auto rounded-3xl border border-gray-100 bg-white shadow-[0_24px_50px_rgba(0,0,0,0.12)]">
      <div className="flex items-center justify-between border-b border-gray-100 px-4 py-3">
        <h3 className="text-sm font-semibold text-gray-900">Notifications</h3>
        <span className="text-xs text-gray-500">{unreadCount} unread</span>
      </div>

      {notifications.length > 0 ? (
        <div className="divide-y divide-gray-100">
          {notifications.map((notification: NotificationItem) => (
            <button
              key={notification.id}
              type="button"
              onClick={() => {
                if (!notification.isRead) {
                  markRead.mutate({ id: notification.id })
                }
              }}
              className={cn(
                "block w-full px-4 py-3 text-left transition-colors hover:bg-gray-50",
                !notification.isRead && "bg-primary/5"
              )}
            >
              <p className="text-sm font-medium text-gray-900">{notification.title}</p>
              <p className="mt-1 text-xs text-gray-500">{notification.body}</p>
              <p className="mt-1 text-xs text-gray-400">
                {new Date(notification.createdAt).toLocaleDateString()}
              </p>
            </button>
          ))}
        </div>
      ) : (
        <div className="px-4 py-8 text-center text-sm text-gray-500">No notifications yet</div>
      )}
    </div>
  )

  return (
    <div className="min-h-screen bg-white overflow-x-hidden">
      <header className="sticky top-0 z-40 border-b border-[#ececec] bg-white">
        <div className="mx-auto max-w-[1600px] px-4 sm:px-6 lg:px-[92px]">

          {/* Main nav row */}
          <div className="flex items-center gap-3 py-3 lg:py-5">
            {/* Logo */}
            <Link
              href="/home"
              className={cn("shrink-0 text-[28px] leading-none tracking-[-0.12em] text-black sm:text-[32px]", bricolage.className)}
            >
              Dino
            </Link>

            {/* Search — fills available space */}
            <div className="relative flex-1">
              {/* Mobile search */}
              <div className="lg:hidden relative">
                <input
                  type="text"
                  placeholder="Search restaurants..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className={cn(
                    "h-10 w-full rounded-full border border-[#d8d8d8] bg-white pl-4 pr-10 text-sm text-[#111827] outline-none placeholder:text-[#9ca3af]",
                    manrope.className
                  )}
                />
                <button
                  type="button"
                  className="absolute right-1 top-1 flex h-8 w-8 items-center justify-center rounded-full bg-black text-white"
                  aria-label="Search"
                >
                  <Search className="h-[14px] w-[14px]" />
                </button>
              </div>

              {/* Desktop search */}
              <div className="hidden lg:block relative">
                <input
                  type="text"
                  placeholder="Search location / name"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onFocus={() => setSearchFocused(true)}
                  onBlur={() => setTimeout(() => setSearchFocused(false), 150)}
                  className={cn(
                    "h-[53px] w-full rounded-[16px] border border-[#d8d8d8] bg-white pl-4 pr-14 text-[13px] text-[#111827] outline-none placeholder:text-[#5f6367]",
                    manrope.className
                  )}
                />
                <button
                  type="button"
                  className="absolute right-[6px] top-[6px] flex h-[39px] w-[41px] items-center justify-center rounded-[13px] bg-black text-white transition-colors hover:bg-[#222]"
                  aria-label="Search restaurants"
                >
                  <Search className="h-4 w-4" />
                </button>
                {searchFocused && searchQuery.length > 2 && (
                  <div className="absolute left-0 right-0 top-full z-50 mt-2 overflow-hidden rounded-[16px] border border-gray-100 bg-white shadow-[0_24px_50px_rgba(0,0,0,0.12)]">
                    {searchResults.length > 0 ? (
                      searchResults.slice(0, 5).map((result: SearchResultItem) => (
                        <Link
                          key={result.id}
                          href={`/restaurants/${result.id}`}
                          className="block border-b border-gray-100 px-4 py-3 text-sm text-[#111827] transition-colors hover:bg-gray-50 last:border-b-0"
                        >
                          <p className={cn("font-semibold", manrope.className)}>{result.name}</p>
                          <p className={cn("text-xs text-[#6b7280]", manrope.className)}>{result.city}</p>
                        </Link>
                      ))
                    ) : (
                      <div className="px-4 py-6 text-center text-sm text-[#6b7280]">
                        {`No restaurants found for "${searchQuery}"`}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* My Bookings — desktop only */}
            <Link
              href="/bookings"
              className={cn("hidden lg:block whitespace-nowrap px-2 text-[13px] text-black transition-opacity hover:opacity-70 shrink-0", manrope.className)}
            >
              My Bookings
            </Link>

            {/* Right actions */}
            <div className="flex items-center gap-2 shrink-0">
              {session ? (
                <>
                  {/* Bell */}
                  <div className="relative" ref={notifRef}>
                    <button
                      type="button"
                      onClick={() => setNotifOpen((o) => !o)}
                      className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-[#f4f4f4] text-black lg:h-[44px] lg:w-[44px] lg:rounded-2xl"
                      aria-label="Notifications"
                    >
                      <Bell className="h-[16px] w-[16px] stroke-[1.75] lg:h-[18px] lg:w-[18px]" />
                      {unreadCount > 0 && (
                        <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-[#f97316]" />
                      )}
                    </button>
                    {notifOpen && notificationMenu}
                  </div>

                  {/* Avatar */}
                  <div className="relative" ref={dropdownRef}>
                    <button
                      type="button"
                      onClick={() => setDropdownOpen((o) => !o)}
                      className="flex items-center gap-1.5"
                      aria-label="User menu"
                    >
                      {session.user?.image ? (
                        <img
                          src={session.user.image}
                          alt={session.user.name || "User"}
                          className="h-9 w-9 rounded-xl object-cover lg:h-[44px] lg:w-[40px] lg:rounded-2xl"
                        />
                      ) : (
                        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#f59e0b] text-sm font-semibold text-white lg:h-[44px] lg:w-[40px] lg:rounded-2xl">
                          {initials}
                        </span>
                      )}
                      <ChevronDown className="hidden h-4 w-4 text-[#9ca3af] lg:block" />
                    </button>
                    {dropdownOpen && userMenu}
                  </div>
                </>
              ) : null}
            </div>
          </div>

        </div>
      </header>

      {/* Category chips — full width */}
      <section className="border-b border-[#f3f3f3] bg-white">
        <div className="mx-auto max-w-[1600px] px-4 sm:px-6 lg:px-[92px]">
          <div className="overflow-x-auto no-scrollbar">
            <div className="flex min-w-max items-end gap-[6px] py-3">
              {CATEGORY_CHIPS.map((chip) => {
                const active = selectedCuisine === chip.value
                return (
                  <button
                    key={chip.label}
                    type="button"
                    onClick={() => setSelectedCuisine(chip.value)}
                    className="flex flex-col items-center gap-[2px] px-3 pb-[2px] pt-1"
                  >
                    <span className={cn("text-[20px] leading-6", active ? "opacity-100" : "opacity-40")}>
                      {chip.icon}
                    </span>
                    <span className={cn("text-[12px] leading-4", manrope.className, active ? "font-semibold text-[#111827]" : "text-[#9ba5b5]")}>
                      {chip.label}
                    </span>
                    <span className={cn("mt-1 h-0.5 w-[18px] rounded-full", active ? "bg-[#111827]" : "bg-transparent")} />
                  </button>
                )
              })}
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-[1600px] px-4 py-6 sm:px-6 lg:px-[92px] lg:py-8">
        <div className="grid gap-7 lg:grid-cols-[300px_1fr]">
          {/* Sidebar — desktop only */}
          <aside className="hidden lg:block">
            {/* Filter header */}
            <div className="flex items-center justify-between mb-5">
              <p className={cn("text-[15px] font-semibold text-[#111827]", manrope.className)}>Filter</p>
              <button
                type="button"
                onClick={clearAll}
                className={cn("text-[13px] text-[#6b7280] underline hover:text-[#111827]", manrope.className)}
              >
                Clear all filters
              </button>
            </div>
            <Sidebar
              selectedPrice={selectedPrice}
              setSelectedPrice={setSelectedPrice}
              minPricePosition={minPricePosition}
              setMinPricePosition={setMinPricePosition}
              maxPricePosition={maxPricePosition}
              setMaxPricePosition={setMaxPricePosition}
              partySize={partySize}
              setPartySize={setPartySize}
              selectedCuisine={selectedCuisine}
              setSelectedCuisine={setSelectedCuisine}
              selectedOccasion={selectedOccasion}
              setSelectedOccasion={setSelectedOccasion}
              features={features}
              setFeatures={setFeatures}
            />
          </aside>

          <main>
            {isLoading ? (
              <SkeletonGrid />
            ) : restaurants && restaurants.length > 0 ? (
              <>
                <div className="flex items-center justify-between mb-4">
                  <p className={cn("text-[14px] leading-5 text-[#6b7280]", manrope.className)}>
                    {restaurants.length} restaurant{restaurants.length !== 1 ? "s" : ""} found
                    {activeFilterCount > 0 && <span className="text-[#111827]"> • Filters active</span>}
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowMobileFilters(true)}
                    className={cn(
                      "shrink-0 rounded-[14px] border border-[#e5e7eb] px-3 py-2 text-[13px] font-medium text-[#111827] lg:hidden",
                      manrope.className
                    )}
                  >
                    Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ""}
                  </button>
                </div>
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {restaurants.map((restaurant: RestaurantListItem) => (
                    <ExploreRestaurantCard
                      key={restaurant.id}
                      restaurant={restaurant}
                      isFavourited={favouriteIds.has(restaurant.id)}
                      onFavouriteChange={refetchFavourites}
                    />
                  ))}
                </div>
              </>
            ) : (
              <>
                <div className="flex justify-end mb-4 lg:hidden">
                  <button
                    type="button"
                    onClick={() => setShowMobileFilters(true)}
                    className={cn(
                      "shrink-0 rounded-[14px] border border-[#e5e7eb] px-3 py-2 text-[13px] font-medium text-[#111827]",
                      manrope.className
                    )}
                  >
                    Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ""}
                  </button>
                </div>
                <EmptyState activeFilterCount={activeFilterCount} clearAll={clearAll} />
              </>
            )}
          </main>
        </div>
      </div>

      {showMobileFilters && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            className="absolute inset-0 bg-black/35"
            onClick={() => setShowMobileFilters(false)}
            aria-label="Close filters"
          />

          <div className="absolute bottom-0 left-0 right-0 max-h-[85vh] overflow-y-auto rounded-t-[24px] bg-white p-4 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className={cn("text-base font-semibold text-[#111827]", manrope.className)}>Filters</h2>
              <button type="button" onClick={() => setShowMobileFilters(false)} className="rounded-full p-2 hover:bg-gray-100">
                <X className="h-5 w-5 text-gray-500" />
              </button>
            </div>

            <Sidebar
              selectedPrice={selectedPrice}
              setSelectedPrice={setSelectedPrice}
              minPricePosition={minPricePosition}
              setMinPricePosition={setMinPricePosition}
              maxPricePosition={maxPricePosition}
              setMaxPricePosition={setMaxPricePosition}
              partySize={partySize}
              setPartySize={setPartySize}
              selectedCuisine={selectedCuisine}
              setSelectedCuisine={setSelectedCuisine}
              selectedOccasion={selectedOccasion}
              setSelectedOccasion={setSelectedOccasion}
              features={features}
              setFeatures={setFeatures}
            />

            <div className="mt-4 flex gap-3">
              <button
                type="button"
                onClick={clearAll}
                className={cn(
                  "flex-1 rounded-[14px] border border-[#e5e7eb] px-4 py-3 text-sm font-medium text-[#111827]",
                  manrope.className
                )}
              >
                Clear
              </button>
              <button
                type="button"
                onClick={() => setShowMobileFilters(false)}
                className={cn("flex-1 rounded-[14px] bg-[#111827] px-4 py-3 text-sm font-medium text-white", manrope.className)}
              >
                Show results
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default function ExplorePage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-white">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-gray-900 border-t-transparent" />
        </div>
      }
    >
      <ExploreContent />
    </Suspense>
  )
}
