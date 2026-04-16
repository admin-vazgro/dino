/* eslint-disable @typescript-eslint/no-explicit-any */
"use client"

import { useState } from "react"
import { useRouter, useParams } from "next/navigation"
import { useSession } from "next-auth/react"
import Link from "next/link"
import { Navbar } from "@/components/layout/Navbar"
import { trpc } from "@/lib/trpc"
import {
  Star, MapPin, Phone, Mail, Globe, Users, Heart, Share2,
  UtensilsCrossed, ChevronDown, ChevronUp, Minus, Plus, CheckCircle2,
} from "lucide-react"

const TIME_SLOTS = [
  "12:00", "12:30", "13:00", "13:30", "14:00",
  "17:00", "17:30", "18:00", "18:30", "19:00", "19:30", "20:00", "20:30", "21:00",
]

export default function RestaurantPage() {
  const params = useParams()
  const router = useRouter()
  const { data: session } = useSession()
  const restaurantId = params.id as string

  const { data: restaurant, isLoading } = trpc.restaurant.getById.useQuery({ id: restaurantId })
  const { data: isFavourite } = trpc.user.isFavourite.useQuery({ restaurantId }, { enabled: !!session })
  const utils = trpc.useUtils()
  const addFav = trpc.user.addFavourite.useMutation({
    onSuccess: () => { utils.user.isFavourite.invalidate({ restaurantId }); utils.user.getFavourites.invalidate() },
  })
  const removeFav = trpc.user.removeFavourite.useMutation({
    onSuccess: () => { utils.user.isFavourite.invalidate({ restaurantId }); utils.user.getFavourites.invalidate() },
  })

  const [bookDate, setBookDate]     = useState("")
  const [bookTime, setBookTime]     = useState("")
  const [guestCount, setGuestCount] = useState(2)
  const [expandDesc, setExpandDesc] = useState(false)

  const toggleFav = () => {
    if (!session) { router.push("/login"); return }
    isFavourite ? removeFav.mutate({ restaurantId }) : addFav.mutate({ restaurantId })
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-white">
        <Navbar />
        <div className="max-w-[1316px] mx-auto px-4 sm:px-6 lg:px-[92px] py-10">
          <div className="h-5 w-48 bg-gray-100 animate-pulse rounded mb-8" />
          <div className="h-9 w-72 bg-gray-100 animate-pulse rounded mb-6" />
          <div className="grid grid-cols-1 sm:grid-cols-[57fr_43fr] gap-3 h-64 sm:h-[557px] rounded-[24px] overflow-hidden">
            <div className="bg-gray-100 animate-pulse" />
            <div className="hidden sm:grid grid-rows-2 gap-3">
              <div className="bg-gray-100 animate-pulse" />
              <div className="bg-gray-100 animate-pulse" />
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (!restaurant) {
    return (
      <div className="min-h-screen bg-white flex flex-col items-center justify-center">
        <p className="text-gray-400 mb-4">Restaurant not found</p>
        <Link href="/explore" className="text-sm font-medium underline text-gray-900">Browse restaurants</Link>
      </div>
    )
  }

  const cuisineTags: string[] = (() => { try { return JSON.parse(restaurant.cuisineTags || "[]") } catch { return [] } })()
  const occasionTags: string[] = (() => { try { return JSON.parse(restaurant.occasionTags || "[]") } catch { return [] } })()
  const allImages = restaurant.images ?? []
  const mainImage = allImages[0]?.imageUrl || restaurant.coverImage || null
  const img2      = allImages[1]?.imageUrl || null
  const img3      = allImages[2]?.imageUrl || null

  const priceLabel = restaurant.priceRange === "LOW" ? "£" : restaurant.priceRange === "MEDIUM" ? "££" : "£££"
  const priceDesc  = restaurant.priceRange === "LOW" ? "Budget friendly" : restaurant.priceRange === "MEDIUM" ? "Mid range" : "Fine dining"
  const ownerInitials = (restaurant.owner?.fullName || "R").split(" ").map((n: string) => n[0]).join("").slice(0, 2).toUpperCase()
  const maxCap = restaurant.tables.reduce((m: number, t: any) => Math.max(m, t.capacity), 0)

  const handleReserve = () => {
    const p = new URLSearchParams()
    if (bookDate) p.set("date", bookDate)
    if (bookTime) p.set("time", bookTime)
    p.set("guests", String(guestCount))
    const bookingUrl = `/book/${restaurantId}?${p.toString()}`
    if (!session) {
      router.push(`/login?callbackUrl=${encodeURIComponent(bookingUrl)}`)
      return
    }
    router.push(bookingUrl)
  }

  const allFeatures = [...occasionTags, ...cuisineTags.map(t => `${t} cuisine`)]

  return (
    <div className="min-h-screen bg-white">
      <Navbar />

      <div className="max-w-[1316px] mx-auto px-4 sm:px-6 lg:px-[92px]">

        {/* Breadcrumb */}
        <nav className="flex items-center gap-1.5 text-[12px] text-[#434343] py-4 sm:py-5 overflow-hidden">
          <Link href="/home" className="hover:text-black shrink-0">Home</Link>
          <span className="shrink-0">/</span>
          <Link href="/explore" className="hover:text-black shrink-0">Restaurants</Link>
          <span className="shrink-0">/</span>
          <Link href={`/explore?city=${restaurant.city}`} className="hover:text-black shrink-0">{restaurant.city}</Link>
          <span className="shrink-0">/</span>
          <span className="font-medium text-black truncate">{restaurant.name}</span>
        </nav>

        {/* Title row */}
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 mb-5 sm:mb-6">
          <div className="min-w-0">
            <h1 className="text-[26px] sm:text-[32px] font-bold text-[#111827] tracking-[-0.04em] leading-[1.2] mb-3">{restaurant.name}</h1>
            <div className="flex flex-wrap items-center gap-3 sm:gap-[18px]">
              {/* Rating */}
              <div className="flex items-center gap-[6px] text-[14px]">
                <span className="text-[#facf25]">★</span>
                <span className="font-bold text-[#111827]">{restaurant.averageRating?.toFixed(1) ?? "—"}</span>
                <span className="text-[#727272]">({restaurant.reviews.length} reviews)</span>
              </div>
              {/* Address */}
              <div className="flex items-center gap-[8px] min-w-0">
                <span className="text-[#d1d5db] text-[15px]">⌖</span>
                <span className="text-[14px] font-medium text-[#727272] truncate">{restaurant.address}, {restaurant.city}</span>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-[10px] shrink-0">
            <button
              onClick={() => navigator.clipboard?.writeText(window.location.href)}
              className="flex items-center gap-[8px] px-[15px] py-[11px] bg-white border border-[#e5e7eb] rounded-[14px] text-[14px] font-medium text-[#374151] hover:bg-gray-50 transition-colors"
            >
              <Share2 className="w-3.5 h-3.5 text-[#6b7280]" />
              Share
            </button>
            <button
              onClick={toggleFav}
              className="flex items-center gap-[8px] px-[15px] py-[11px] bg-white border border-[#e5e7eb] rounded-[14px] text-[14px] font-medium text-[#374151] hover:bg-gray-50 transition-colors"
            >
              <Heart className={`w-3.5 h-3.5 transition-colors ${isFavourite ? "fill-rose-500 text-rose-500" : "text-[#6b7280]"}`} />
              {isFavourite ? "Saved" : "Save"}
            </button>
          </div>
        </div>

        {/* Photo gallery */}
        <div className="mb-6 sm:mb-8">
          {/* Mobile — single image */}
          <div className="sm:hidden rounded-[20px] overflow-hidden bg-gray-100" style={{ height: 240 }}>
            {mainImage
              ? <img src={mainImage} alt={restaurant.name} className="w-full h-full object-cover" />
              : <div className="w-full h-full flex items-center justify-center text-5xl">🍽️</div>
            }
          </div>
          {/* Desktop — large left + 2 stacked right */}
          <div className="hidden sm:flex gap-3" style={{ height: 460 }}>
            {/* Main image */}
            <div className="rounded-[24px] overflow-hidden bg-gray-100" style={{ flex: '0 0 57%' }}>
              {mainImage
                ? <img src={mainImage} alt={restaurant.name} className="w-full h-full object-cover" />
                : <div className="w-full h-full flex items-center justify-center text-6xl">🍽️</div>
              }
            </div>
            {/* Two stacked images */}
            <div className="flex flex-col gap-3" style={{ flex: '0 0 calc(43% - 12px)' }}>
              <div className="rounded-[24px] overflow-hidden bg-gray-100" style={{ flex: 1 }}>
                {img2
                  ? <img src={img2} alt={restaurant.name} className="w-full h-full object-cover" />
                  : <div className="w-full h-full bg-gray-200" />
                }
              </div>
              <div className="rounded-[24px] overflow-hidden bg-gray-100" style={{ flex: 1 }}>
                {img3
                  ? <img src={img3} alt={restaurant.name} className="w-full h-full object-cover" />
                  : <div className="w-full h-full bg-gray-200" />
                }
              </div>
            </div>
          </div>
        </div>

        {/* Specs row */}
        <div className="flex flex-wrap items-center gap-x-7 gap-y-3 py-6 border-b border-gray-100">
          <div className="flex items-center gap-[8px]">
            <span className="text-[#d1d5db] text-[15px]">⌂</span>
            <span className="text-[14px] font-medium text-[#374151]">Up to {maxCap} guests</span>
          </div>
          {cuisineTags.length > 0 && (
            <div className="flex items-center gap-[8px]">
              <span className="text-[#d1d5db] text-[15px]">⌯</span>
              <span className="text-[14px] font-medium text-[#374151]">{cuisineTags.slice(0, 2).join(", ")}</span>
            </div>
          )}
          <div className="flex items-center gap-[6px]">
            <span className="text-[16px] font-bold text-[#374151]">{priceLabel}</span>
            <span className="text-[14px] text-[#9ba5b5]">{priceDesc}</span>
          </div>
          {restaurant.isVerified && (
            <div className="flex items-center gap-[6px] text-[#58896f]">
              <span className="text-[14px]">◉</span>
              <span className="text-[14px] font-medium">Verified restaurant</span>
            </div>
          )}
        </div>

        {/* Body: left content + right booking widget */}
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-10 lg:gap-16 pb-24 lg:pb-20">

          {/* LEFT */}
          <div>

            {/* Owner row */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 py-8 border-b border-gray-100">
              <div className="flex items-center gap-[14px]">
                <div className="w-[46px] h-[50px] rounded-[56px] bg-gray-900 text-white flex items-center justify-center text-sm font-bold shrink-0 overflow-hidden">
                  {ownerInitials}
                </div>
                <div className="flex flex-col gap-1">
                  <p className="text-[16px] text-[#111827]">Managed by {restaurant.owner?.fullName ?? "the owner"}</p>
                  <p className="text-[13px] text-[#545454]">Restaurant representative</p>
                </div>
              </div>
              <div className="flex items-center gap-8 text-center">
                <div className="flex flex-col gap-1 items-center">
                  <p className="text-[16px] font-bold text-[#111827]">Verified</p>
                  <p className="text-[12px] text-[#9ba5b5]">Establishment</p>
                </div>
                <div className="flex flex-col gap-1 items-center">
                  <p className="text-[16px] font-bold text-[#111827]">{restaurant.tables.length}</p>
                  <p className="text-[12px] text-[#9ba5b5]">Tables</p>
                </div>
                <div className="flex flex-col gap-1 items-center">
                  <p className="text-[16px] font-bold text-[#111827]">{restaurant.reviews.length}</p>
                  <p className="text-[12px] text-[#9ba5b5]">Reviews</p>
                </div>
              </div>
            </div>

            {/* Description */}
            <div className="py-8 border-b border-gray-100">
              <p className={`text-[14px] text-[#6b7280] leading-[1.6] ${!expandDesc ? "line-clamp-4" : ""}`}>
                {restaurant.description}
              </p>
              {restaurant.description && restaurant.description.length > 240 && (
                <button
                  onClick={() => setExpandDesc(!expandDesc)}
                  className="flex items-center gap-[6px] mt-3 text-[14px] font-bold text-[#111827]"
                >
                  {expandDesc ? "Show less" : "Read more"}
                  <span className="text-[12px]">{expandDesc ? "⌃" : "⌄"}</span>
                </button>
              )}
            </div>

            {/* What this restaurant offers */}
            {allFeatures.length > 0 && (
              <div className="py-8 border-b border-gray-100">
                <h2 className="text-[18px] font-bold text-[#111827] tracking-[-0.01em] mb-[29px]">What this restaurant offers</h2>
                <div className="flex flex-wrap gap-x-6 gap-y-[18px]">
                  {allFeatures.map((feat) => (
                    <div key={feat} className="flex items-center gap-[8px]">
                      <span className="text-[#ffae00] text-[15px]">✦</span>
                      <span className="text-[14px] font-medium text-[#374151]">{feat}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Menu */}
            {restaurant.menuCategories.length > 0 && (
              <div className="py-8 border-b border-gray-100">
                <h2 className="text-[18px] font-bold text-[#111827] mb-6">Menu</h2>
                <div className="space-y-8">
                  {restaurant.menuCategories.map((cat: any) => (
                    <div key={cat.id}>
                      <h3 className="text-[12px] font-bold text-[#111827] uppercase tracking-widest mb-4">{cat.name}</h3>
                      <div className="space-y-4">
                        {cat.items.map((item: any) => {
                          const allergens = (() => { try { return JSON.parse(item.allergens || "[]") } catch { return [] } })()
                          return (
                            <div key={item.id} className="flex justify-between items-start gap-4">
                              <div className="min-w-0">
                                <p className="text-[14px] font-medium text-[#111827]">{item.name}</p>
                                {item.description && <p className="text-[13px] text-[#9ba5b5] mt-0.5 line-clamp-2">{item.description}</p>}
                                {allergens.length > 0 && (
                                  <div className="flex flex-wrap gap-1 mt-1.5">
                                    {allergens.map((a: string) => (
                                      <span key={a} className="text-[10px] px-2 py-0.5 bg-amber-50 text-amber-700 border border-amber-200 rounded-full">{a}</span>
                                    ))}
                                  </div>
                                )}
                              </div>
                              <span className="text-[14px] font-semibold text-[#111827] shrink-0">£{item.price.toFixed(2)}</span>
                            </div>
                          )
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Location & contact */}
            <div className="py-8 border-b border-gray-100">
              <h2 className="text-[18px] font-bold text-[#111827] mb-4">Location & contact</h2>
              <div className="space-y-3">
                <div className="flex items-start gap-3 text-[14px] text-[#6b7280]">
                  <MapPin className="w-4 h-4 text-[#9ba5b5] mt-0.5 shrink-0" />
                  {restaurant.address}, {restaurant.city} {restaurant.postcode}
                </div>
                <div className="flex items-center gap-3 text-[14px] text-[#6b7280]">
                  <Phone className="w-4 h-4 text-[#9ba5b5] shrink-0" />
                  {restaurant.phone}
                </div>
                <div className="flex items-center gap-3 text-[14px] text-[#6b7280]">
                  <Mail className="w-4 h-4 text-[#9ba5b5] shrink-0" />
                  {restaurant.email}
                </div>
                {restaurant.website && (
                  <div className="flex items-center gap-3 text-[14px]">
                    <Globe className="w-4 h-4 text-[#9ba5b5] shrink-0" />
                    <a href={restaurant.website} target="_blank" rel="noopener noreferrer" className="text-[#374151] hover:underline">
                      {restaurant.website}
                    </a>
                  </div>
                )}
              </div>
              <a
                href={`https://www.google.com/maps/dir/?api=1&destination=${restaurant.latitude},${restaurant.longitude}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 mt-5 px-5 py-2.5 border border-gray-900 text-gray-900 text-sm font-medium rounded-[14px] hover:bg-gray-900 hover:text-white transition-colors"
              >
                <MapPin className="w-4 h-4" />
                Get directions
              </a>
            </div>

            {/* Reviews */}
            <div className="py-8">
              <div className="flex items-center gap-3 mb-6">
                <h2 className="text-[18px] font-bold text-[#111827]">Reviews</h2>
                <div className="flex items-center gap-1">
                  <span className="text-[#facf25]">★</span>
                  <span className="font-bold text-sm text-[#111827]">{restaurant.averageRating?.toFixed(1) ?? "—"}</span>
                  <span className="text-[#9ba5b5] text-sm">· {restaurant.reviews.length} reviews</span>
                </div>
              </div>
              {restaurant.reviews.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {restaurant.reviews.map((review: any) => (
                    <div key={review.id} className="border border-[#e5e7eb] rounded-[20px] p-4">
                      <div className="flex items-center gap-3 mb-3">
                        <div className="w-9 h-9 rounded-full bg-gray-100 flex items-center justify-center text-xs font-bold text-gray-600">
                          {(review.customer.fullName || "U").charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <p className="text-[14px] font-semibold text-[#111827]">{review.customer.fullName}</p>
                          <div className="flex items-center gap-0.5 mt-0.5">
                            {[1,2,3,4,5].map((s) => (
                              <Star key={s} className={`w-3 h-3 ${s <= review.rating ? "fill-yellow-400 text-yellow-400" : "text-gray-200 fill-gray-200"}`} />
                            ))}
                          </div>
                        </div>
                      </div>
                      {review.comment && <p className="text-[13px] text-[#6b7280] leading-relaxed">{review.comment}</p>}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-[14px] text-[#9ba5b5]">No reviews yet — be the first to review after your visit.</p>
              )}
            </div>
          </div>

          {/* RIGHT: booking widget — desktop only */}
          <div className="hidden lg:block">
            <div className="sticky top-24">
              <div className="border border-[#b9b9b9] rounded-[20px] overflow-hidden p-[24px] flex flex-col gap-[18px]">

                {/* Price row */}
                <div className="flex items-end gap-[8px]">
                  <span className="text-[18px] font-bold text-[#111827]">{priceLabel}</span>
                  <span className="text-[14px] text-[#424242] leading-[1.4] mb-0.5">/ person</span>
                </div>

                {/* Rating */}
                <div className="flex items-center gap-[8px] text-[14px]">
                  <span className="text-[#facf25]">★</span>
                  <span className="font-bold text-[#111827]">{restaurant.averageRating?.toFixed(1) ?? "—"}</span>
                  <span className="text-[#454545]">{restaurant.reviews.length} reviews</span>
                </div>

                {/* Booking box */}
                <div className="border border-[#e5e7eb] rounded-[14px] overflow-hidden">
                  {/* Date + Time */}
                  <div className="grid grid-cols-2 divide-x divide-[#e5e7eb]">
                    <div className="p-[13px_15px]">
                      <p className="text-[12px] font-bold text-[#6f6f6f] uppercase tracking-wide mb-[6px]">Date</p>
                      <input
                        type="date"
                        value={bookDate}
                        min={new Date().toISOString().split("T")[0]}
                        onChange={(e) => setBookDate(e.target.value)}
                        className="w-full text-[14px] text-[#374151] outline-none bg-transparent"
                      />
                    </div>
                    <div className="p-[13px_15px]">
                      <p className="text-[12px] font-bold text-[#6f6f6f] uppercase tracking-wide mb-[6px]">Time</p>
                      <select
                        value={bookTime}
                        onChange={(e) => setBookTime(e.target.value)}
                        className="w-full text-[14px] text-[#374151] outline-none bg-transparent"
                      >
                        <option value="">Select</option>
                        {TIME_SLOTS.map((t) => <option key={t} value={t}>{t}</option>)}
                      </select>
                    </div>
                  </div>
                  {/* Guests */}
                  <div className="border-t border-[#e5e7eb] px-[15px] py-[11px] flex items-center justify-between">
                    <div>
                      <p className="text-[12px] font-bold text-[#6f6f6f] uppercase tracking-wide mb-1">Guests</p>
                      <p className="text-[14px] text-[#374151]">{guestCount} guest{guestCount !== 1 ? "s" : ""}</p>
                    </div>
                    <div className="flex items-center gap-[18px]">
                      <button
                        onClick={() => setGuestCount(Math.max(1, guestCount - 1))}
                        className="w-[30px] h-[30px] rounded-full border border-[#e5e7eb] flex items-center justify-center hover:border-gray-900 transition-colors"
                      >
                        <Minus className="w-3 h-3 text-[#374151]" />
                      </button>
                      <span className="text-[16px] font-bold text-[#374151] w-4 text-center">{guestCount}</span>
                      <button
                        onClick={() => setGuestCount(Math.min(maxCap || 20, guestCount + 1))}
                        className="w-[30px] h-[30px] rounded-full border border-[#e5e7eb] flex items-center justify-center hover:border-gray-900 transition-colors"
                      >
                        <Plus className="w-3 h-3 text-[#374151]" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* CTA */}
                <button
                  onClick={handleReserve}
                  className="w-full bg-[#161a2a] hover:bg-black text-white py-[13px] rounded-[12px] text-[16px] font-bold transition-colors"
                >
                  Reserve a table
                </button>

                <p className="text-[13px] text-[#6f6f6f] text-center">You won&apos;t be charged yet</p>

                {/* Divider */}
                <div className="h-px bg-[#f1f2f4]" />

                {/* Price breakdown */}
                <div className="flex flex-col gap-[12px] text-[14px]">
                  <div className="flex justify-between">
                    <span className="text-[#6b7280]">{priceLabel} × {guestCount} guest{guestCount !== 1 ? "s" : ""}</span>
                    <span className="text-[#6f6f6f]">Estimate</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#6b7280]">Service charge</span>
                    <span className="text-[#6f6f6f]">At venue</span>
                  </div>
                  <div className="flex justify-between font-semibold text-[#111827] pt-2 border-t border-[#f1f2f4]">
                    <span>Total</span>
                    <span>Paid at venue</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Sticky mobile booking bar */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 z-50 bg-white border-t border-gray-200 px-4 py-3 flex items-center gap-3 shadow-[0_-4px_20px_rgba(0,0,0,0.08)]">
        <div className="flex-1 min-w-0">
          <p className="text-xs text-gray-400 leading-none mb-0.5">
            <span className="font-bold text-[#111827] text-sm">{priceLabel}</span> / person
          </p>
          <div className="flex items-center gap-1">
            <span className="text-[#facf25] text-xs">★</span>
            <span className="text-xs font-medium text-[#111827]">{restaurant.averageRating?.toFixed(1) ?? "—"}</span>
            <span className="text-xs text-[#9ba5b5]">· {restaurant.reviews.length} reviews</span>
          </div>
        </div>
        <button
          onClick={handleReserve}
          className="bg-[#161a2a] hover:bg-black text-white px-6 py-3 rounded-[12px] text-sm font-bold transition-colors shrink-0"
        >
          Reserve a table
        </button>
      </div>
      <div className="lg:hidden h-20" />
    </div>
  )
}
