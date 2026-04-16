"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { useSession } from "next-auth/react"
import { inferRouterOutputs } from "@trpc/server"
import { Button, Card, CardContent, Input, Textarea, Select, Spinner } from "@/components/ui"
import { Navbar } from "@/components/layout/Navbar"
import { trpc } from "@/lib/trpc"
import type { AppRouter } from "@/server"
import { CUISINE_TAGS, OCCASION_TAGS, PRICE_RANGES, formatDate, getInitials } from "@/lib/utils"
import Link from "next/link"
import { ArrowLeft, ExternalLink, ImagePlus, Save, Star, Trash2 } from "lucide-react"

type RouterOutputs = inferRouterOutputs<AppRouter>
type OwnedRestaurant = NonNullable<RouterOutputs["restaurant"]["getMyRestaurant"]>
type RestaurantImage = OwnedRestaurant["images"][number]
type RestaurantReview = OwnedRestaurant["reviews"][number]

const EMPTY_FORM = {
  name: "",
  description: "",
  address: "",
  city: "",
  postcode: "",
  latitude: 51.5074,
  longitude: -0.1278,
  phone: "",
  email: "",
  website: "",
  priceRange: "MEDIUM",
  cuisineTags: [] as string[],
  occasionTags: [] as string[],
  coverImage: "",
}

function getRestaurantFormData(restaurant: OwnedRestaurant) {
  return {
    name: restaurant.name,
    description: restaurant.description,
    address: restaurant.address,
    city: restaurant.city,
    postcode: restaurant.postcode,
    latitude: restaurant.latitude,
    longitude: restaurant.longitude,
    phone: restaurant.phone,
    email: restaurant.email,
    website: restaurant.website || "",
    priceRange: restaurant.priceRange,
    cuisineTags: JSON.parse(restaurant.cuisineTags || "[]"),
    occasionTags: JSON.parse(restaurant.occasionTags || "[]"),
    coverImage: restaurant.coverImage || "",
  }
}

export default function RepRestaurantPage() {
  const router = useRouter()
  const { data: session, status } = useSession()

  const [draftFormData, setDraftFormData] = useState<typeof EMPTY_FORM | null>(null)
  const [newImageUrl, setNewImageUrl] = useState("")

  const utils = trpc.useUtils()
  const { data: myRestaurant, isLoading } = trpc.restaurant.getMyRestaurant.useQuery()
  const formData = draftFormData ?? (myRestaurant ? getRestaurantFormData(myRestaurant) : EMPTY_FORM)

  const createMutation = trpc.restaurant.create.useMutation({
    onSuccess: () => {
      router.push("/rep/menu")
      router.refresh()
    },
  })

  const updateMutation = trpc.restaurant.update.useMutation({
    onSuccess: () => {
      router.push("/rep/menu")
      router.refresh()
    },
  })
  const addImageMutation = trpc.restaurant.addImage.useMutation({
    onSuccess: async () => {
      setNewImageUrl("")
      await utils.restaurant.getMyRestaurant.invalidate()
    },
  })
  const deleteImageMutation = trpc.restaurant.deleteImage.useMutation({
    onSuccess: async () => {
      await utils.restaurant.getMyRestaurant.invalidate()
    },
  })

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/login")
    } else if (status === "authenticated" && session?.user?.role !== "HOTEL_REP") {
      router.push("/home")
    }
  }, [status, session, router])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (myRestaurant) {
      updateMutation.mutate({ id: myRestaurant.id, ...formData })
    } else {
      createMutation.mutate(formData)
    }
  }

  const toggleCuisineTag = (tag: string) => {
    setDraftFormData((prev) => {
      const next = prev ?? formData
      return {
        ...next,
        cuisineTags: next.cuisineTags.includes(tag)
          ? next.cuisineTags.filter((t: string) => t !== tag)
          : [...next.cuisineTags, tag],
      }
    })
  }

  const toggleOccasionTag = (tag: string) => {
    setDraftFormData((prev) => {
      const next = prev ?? formData
      return {
        ...next,
        occasionTags: next.occasionTags.includes(tag)
          ? next.occasionTags.filter((t: string) => t !== tag)
          : [...next.occasionTags, tag],
      }
    })
  }

  const handleAddImage = () => {
    if (!myRestaurant || !newImageUrl.trim()) return
    addImageMutation.mutate({
      restaurantId: myRestaurant.id,
      imageUrl: newImageUrl.trim(),
    })
  }

  if (status === "loading" || isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Spinner className="w-8 h-8" />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-cream">
      <Navbar />
      
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-4 flex items-center justify-between gap-4">
          <button onClick={() => router.back()} className="flex items-center text-gray-600 hover:text-gray-900">
            <ArrowLeft className="w-5 h-5 mr-2" />
            Back
          </button>
          {myRestaurant && (
            <Link href={`/restaurants/${myRestaurant.id}`} target="_blank" rel="noreferrer">
              <Button type="button" variant="outline">
                Preview Listing
                <ExternalLink className="ml-2 h-4 w-4" />
              </Button>
            </Link>
          )}
        </div>

        <h1 className="font-serif text-3xl font-bold mb-2">
          {myRestaurant ? "Edit Restaurant" : "Create Restaurant"}
        </h1>
        {!myRestaurant && (
          <p className="text-gray-500 mb-6">Submit your restaurant for verification</p>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          <Card>
            <CardContent className="p-6">
              <h2 className="font-serif text-xl font-bold mb-4">Basic Information</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Input
                  label="Restaurant Name"
                  value={formData.name}
                  onChange={(e) => setDraftFormData({ ...formData, name: e.target.value })}
                  required
                />
                <Select
                  label="Price Range"
                  value={formData.priceRange}
                  onChange={(e) => setDraftFormData({ ...formData, priceRange: e.target.value })}
                  options={PRICE_RANGES.map((p) => ({ value: p.value, label: `${p.label} - ${p.description}` }))}
                />
              </div>
              <Textarea
                label="Description"
                value={formData.description}
                onChange={(e) => setDraftFormData({ ...formData, description: e.target.value })}
                className="mt-4"
                required
              />
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <h2 className="font-serif text-xl font-bold mb-4">Location & Contact</h2>
              <div className="space-y-4">
                <Input
                  label="Address"
                  value={formData.address}
                  onChange={(e) => setDraftFormData({ ...formData, address: e.target.value })}
                  required
                />
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Input
                    label="City"
                    value={formData.city}
                    onChange={(e) => setDraftFormData({ ...formData, city: e.target.value })}
                    required
                  />
                  <Input
                    label="Postcode"
                    value={formData.postcode}
                    onChange={(e) => setDraftFormData({ ...formData, postcode: e.target.value })}
                    required
                  />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Input
                    label="Phone"
                    value={formData.phone}
                    onChange={(e) => setDraftFormData({ ...formData, phone: e.target.value })}
                    required
                  />
                  <Input
                    label="Email"
                    type="email"
                    value={formData.email}
                    onChange={(e) => setDraftFormData({ ...formData, email: e.target.value })}
                    required
                  />
                </div>
                <Input
                  label="Website (optional)"
                  value={formData.website}
                  onChange={(e) => setDraftFormData({ ...formData, website: e.target.value })}
                />
                <Input
                  label="Cover Image URL"
                  placeholder="https://..."
                  value={formData.coverImage}
                  onChange={(e) => setDraftFormData({ ...formData, coverImage: e.target.value })}
                />
                {formData.coverImage && (
                  <div className="mt-2">
                    <img src={formData.coverImage} alt="Cover preview" className="w-full h-48 object-cover rounded-lg" />
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <h2 className="font-serif text-xl font-bold mb-4">Cuisine Tags</h2>
              <div className="flex flex-wrap gap-2">
                {CUISINE_TAGS.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => toggleCuisineTag(tag)}
                    className={`px-4 py-2 rounded-full border-2 transition-all ${
                      formData.cuisineTags.includes(tag)
                        ? "border-primary bg-primary/5 text-primary"
                        : "border-gray-200 hover:border-gray-300"
                    }`}
                  >
                    {tag}
                  </button>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <h2 className="font-serif text-xl font-bold mb-4">Occasion Tags</h2>
              <div className="flex flex-wrap gap-2">
                {OCCASION_TAGS.map((tag) => (
                  <button
                    key={tag.value}
                    type="button"
                    onClick={() => toggleOccasionTag(tag.value)}
                    className={`px-4 py-2 rounded-full border-2 transition-all ${
                      formData.occasionTags.includes(tag.value)
                        ? "border-primary bg-primary/5 text-primary"
                        : "border-gray-200 hover:border-gray-300"
                    }`}
                  >
                    {tag.label}
                  </button>
                ))}
              </div>
            </CardContent>
          </Card>

          {myRestaurant && (
            <Card>
              <CardContent className="p-6">
                <div className="flex flex-col gap-2 mb-4">
                  <h2 className="font-serif text-xl font-bold">Gallery Images</h2>
                  <p className="text-sm text-gray-500">
                    Add extra restaurant photos for the customer gallery. The cover image remains the main hero image.
                  </p>
                </div>

                <div className="flex flex-col gap-3 md:flex-row md:items-end">
                  <Input
                    label="Image URL"
                    placeholder="https://..."
                    value={newImageUrl}
                    onChange={(e) => setNewImageUrl(e.target.value)}
                  />
                  <Button
                    type="button"
                    onClick={handleAddImage}
                    disabled={addImageMutation.isPending || !newImageUrl.trim()}
                    className="md:w-auto"
                  >
                    <ImagePlus className="w-4 h-4 mr-2" />
                    Add Image
                  </Button>
                </div>

                {myRestaurant.images.length > 0 ? (
                  <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {myRestaurant.images.map((image: RestaurantImage) => (
                      <div key={image.id} className="overflow-hidden rounded-2xl border border-gray-200 bg-white">
                        <div className="aspect-[4/3] bg-gray-100">
                          <img src={image.imageUrl} alt="Restaurant gallery" className="h-full w-full object-cover" />
                        </div>
                        <div className="flex items-center justify-between px-4 py-3">
                          <p className="text-xs text-gray-500">Gallery image #{image.displayOrder + 1}</p>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => deleteImageMutation.mutate({ id: image.id })}
                            disabled={deleteImageMutation.isPending}
                          >
                            <Trash2 className="w-4 h-4 text-red-500" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="mt-6 text-sm text-gray-500">No gallery images added yet.</p>
                )}
              </CardContent>
            </Card>
          )}

          {myRestaurant && (
            <Card>
              <CardContent className="p-6">
                <div className="flex flex-col gap-2 mb-4">
                  <h2 className="font-serif text-xl font-bold">Customer Reviews</h2>
                  <p className="text-sm text-gray-500">
                    Reviews are created by diners after completed bookings. You can view them here, but customers control the content.
                  </p>
                </div>

                {myRestaurant.reviews.length > 0 ? (
                  <div className="space-y-4">
                    {myRestaurant.reviews.map((review: RestaurantReview) => (
                      <div key={review.id} className="rounded-2xl border border-gray-200 bg-gray-50 p-4">
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex items-center gap-3">
                            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gray-900 text-xs font-bold text-white">
                              {getInitials(review.customer?.fullName || "Guest")}
                            </div>
                            <div>
                              <p className="font-medium text-gray-900">{review.customer?.fullName || "Guest"}</p>
                              <p className="text-xs text-gray-500">{formatDate(review.createdAt)}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-1 text-amber-500">
                            <Star className="h-4 w-4 fill-current" />
                            <span className="text-sm font-semibold text-gray-900">{review.rating.toFixed(1)}</span>
                          </div>
                        </div>
                        {review.comment ? (
                          <p className="mt-3 text-sm leading-6 text-gray-600">{review.comment}</p>
                        ) : (
                          <p className="mt-3 text-sm text-gray-400">No written comment.</p>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-gray-500">No customer reviews yet.</p>
                )}
              </CardContent>
            </Card>
          )}

          <div className="flex justify-end gap-4">
            <Button type="submit" disabled={createMutation.isPending || updateMutation.isPending}>
              {(createMutation.isPending || updateMutation.isPending) ? (
                <Spinner className="w-5 h-5" />
              ) : (
                <Save className="w-5 h-5 mr-2" />
              )}
              {myRestaurant ? "Save & Continue" : "Save & Continue"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}
