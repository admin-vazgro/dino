"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useSession } from "next-auth/react"
import { inferRouterOutputs } from "@trpc/server"
import { Navbar } from "@/components/layout/Navbar"
import { trpc } from "@/lib/trpc"
import type { AppRouter } from "@/server"
import { Search } from "lucide-react"
import { RestaurantCard } from "@/components/RestaurantCard"

const CUISINE_CHIPS = [
  { label: "Italian",  emoji: "🍝" },
  { label: "Japanese", emoji: "🍣" },
  { label: "French",   emoji: "🥐" },
  { label: "Indian",   emoji: "🍜" },
  { label: "Chinese",  emoji: "🍛" },
  { label: "Thai",     emoji: "🫖" },
  { label: "British",  emoji: "🥩" },
  { label: "Mexican",  emoji: "🌮" },
]

const DEFAULT_LOCATION = { lat: 51.5074, lng: -0.1278 }

type RouterOutputs = inferRouterOutputs<AppRouter>
type RestaurantSummary = NonNullable<RouterOutputs["restaurant"]["list"]>[number]
type FavouriteRestaurant = RouterOutputs["user"]["getFavourites"][number]

export default function CustomerHomePage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [searchQuery, setSearchQuery] = useState("")
  const [userLocation, setUserLocation] = useState(DEFAULT_LOCATION)

  const { data: newlyAdded, isLoading: loadingNewlyAdded } = trpc.restaurant.getNewlyAdded.useQuery()
  const { data: topRated, isLoading: loadingTopRated } = trpc.restaurant.getTopRated.useQuery()
  const { data: nearby, isLoading: loadingNearby } = trpc.restaurant.getNearby.useQuery(
    { lat: userLocation.lat, lng: userLocation.lng, radius: 10 },
    { enabled: true }
  )
  const { data: favourites, refetch: refetchFavourites } = trpc.user.getFavourites.useQuery()
  const favouriteIds = new Set((favourites ?? []).map((f: FavouriteRestaurant) => f.id))

  useEffect(() => {
    if (status === "unauthenticated") router.push("/login")
  }, [status, router])

  useEffect(() => {
    if (!navigator.geolocation) return

    navigator.geolocation.getCurrentPosition((pos) => {
      setUserLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude })
    })
  }, [])

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    router.push(`/explore?q=${encodeURIComponent(searchQuery)}`)
  }

  if (status === "loading") {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-gray-900 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  if (!session) return null

  return (
    <div className="min-h-screen bg-white">
      <Navbar />

      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8">
        {/* Hero Banner */}
        <div className="bg-[#f0f0f0] rounded-[16px] sm:rounded-[20px] overflow-hidden relative mt-4 mb-8 sm:mb-10">
          {/* Banner image — desktop only */}
          <div
            className="hidden sm:block absolute right-0 top-0 h-full w-[55%] pointer-events-none select-none"
            style={{
              backgroundImage: "url('/images/banner.png')",
              backgroundSize: "contain",
              backgroundRepeat: "no-repeat",
              backgroundPosition: "center right",
            }}
          />

          {/* Content */}
          <div className="relative z-10 flex flex-col gap-4 sm:gap-6 justify-center px-5 py-10 sm:px-10 sm:py-14 lg:pl-14 lg:py-0 lg:h-[446px] max-w-full sm:max-w-[640px]">
            <h1 className="text-[26px] sm:text-[38px] lg:text-[49px] font-semibold text-black leading-[1.1] tracking-[-0.03em] sm:tracking-[-0.05em]">
              Find your perfect dining experience
            </h1>
            <p className="text-sm text-[#5f6367] max-w-sm sm:max-w-md">
              Discover the best restaurants near you, browse menus, and book a table in seconds.
            </p>
            <form
              onSubmit={handleSearch}
              className="bg-white border border-[#d8d8d8] rounded-[14px] h-[50px] sm:h-[53px] w-full sm:max-w-[491px] relative flex items-center overflow-hidden"
            >
              <input
                type="text"
                placeholder="Search location / name"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="flex-1 h-full px-4 text-sm text-gray-700 placeholder-[#5f6367] outline-none bg-transparent"
              />
              <button
                type="submit"
                className="absolute right-[5px] top-[5px] bg-black rounded-[11px] sm:rounded-[13px] w-[38px] sm:w-[41px] h-[38px] sm:h-[39px] flex items-center justify-center hover:bg-gray-800 transition-colors shrink-0"
              >
                <Search className="w-4 h-4 text-white" />
              </button>
            </form>
          </div>
        </div>

        {/* Page sections */}
        <div className="space-y-8 sm:space-y-10 pb-12">
          <Section
            title="Newly Added"
            link="/explore"
            loading={loadingNewlyAdded}
            restaurants={newlyAdded?.slice(0, 4)}
            favouriteIds={favouriteIds}
            onFavouriteChange={refetchFavourites}
          />

          {/* Top Rated */}
          <Section
            title="Top Rated"
            link="/explore?sort=top-rated"
            loading={loadingTopRated}
            restaurants={topRated?.slice(0, 4)}
            favouriteIds={favouriteIds}
            onFavouriteChange={refetchFavourites}
          />

          {/* Browse by Category */}
          <div>
            <div className="flex items-center justify-between mb-4 sm:mb-6">
              <h2 className="text-[16px] sm:text-[18px] font-semibold text-black">Browse by Category</h2>
              <Link href="/explore" className="text-[13px] sm:text-[14px] text-black hover:underline">
                View All
              </Link>
            </div>
            {/* Horizontally scrollable on mobile */}
            <div className="flex gap-2 sm:gap-4 overflow-x-auto pb-1 -mx-4 px-4 sm:mx-0 sm:px-0 sm:flex-wrap scrollbar-none">
              {CUISINE_CHIPS.map(({ label, emoji }) => (
                <Link
                  key={label}
                  href={`/explore?cuisine=${encodeURIComponent(label)}`}
                  className="flex gap-2 items-center px-[13px] py-[9px] bg-white border border-[#e5e7eb] rounded-full hover:border-gray-400 hover:bg-gray-50 transition-colors shrink-0"
                >
                  <span className="text-[16px] sm:text-[18px] leading-none">{emoji}</span>
                  <span className="text-[11px] sm:text-[12px] font-medium text-[#374151] whitespace-nowrap">{label}</span>
                </Link>
              ))}
            </div>
          </div>

          {/* Near You */}
          <Section
            title="Near you"
            link="/explore"
            loading={loadingNearby}
            restaurants={nearby?.slice(0, 4)}
            favouriteIds={favouriteIds}
            onFavouriteChange={refetchFavourites}
          />
        </div>
      </div>
    </div>
  )
}

function Section({
  title,
  link,
  loading,
  restaurants,
  favouriteIds,
  onFavouriteChange,
}: {
  title: string
  link: string
  loading: boolean
  restaurants?: RestaurantSummary[]
  favouriteIds: Set<string>
  onFavouriteChange: () => void
}) {
  if (!loading && (!restaurants || restaurants.length === 0)) return null

  return (
    <div>
      <div className="flex items-center justify-between mb-4 sm:mb-6">
        <h2 className="text-[16px] sm:text-[18px] font-semibold text-black">{title}</h2>
        <Link href={link} className="text-[13px] sm:text-[14px] text-black hover:underline">
          View All
        </Link>
      </div>

      {loading ? (
        /* Horizontal scroll skeleton on mobile, wrap on desktop */
        <div className="flex gap-4 overflow-x-auto -mx-4 px-4 sm:mx-0 sm:px-0 sm:flex-wrap pb-1 scrollbar-none">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="w-[260px] sm:w-[280px] lg:w-[320px] shrink-0 rounded-[16px] sm:rounded-[20px] border border-[#d6d6d6] overflow-hidden">
              <div className="h-[170px] sm:h-[208px] bg-gray-100 animate-pulse" />
              <div className="p-4 space-y-2">
                <div className="h-3 bg-gray-100 animate-pulse rounded w-1/4" />
                <div className="h-4 bg-gray-100 animate-pulse rounded w-3/4" />
                <div className="h-3 bg-gray-100 animate-pulse rounded w-1/2" />
                <div className="h-3 bg-gray-100 animate-pulse rounded w-1/3" />
              </div>
            </div>
          ))}
        </div>
      ) : (
        /* Horizontal scroll on mobile, wrap on desktop */
        <div className="flex gap-4 overflow-x-auto -mx-4 px-4 sm:mx-0 sm:px-0 sm:flex-wrap pb-1 scrollbar-none">
          {restaurants?.map((restaurant) => (
            <div key={restaurant.id} className="w-[260px] sm:w-[280px] lg:w-[320px] shrink-0">
              <RestaurantCard
                restaurant={restaurant}
                isFavourited={favouriteIds.has(restaurant.id)}
                onFavouriteChange={onFavouriteChange}
              />
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
