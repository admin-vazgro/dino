/* eslint-disable @typescript-eslint/no-explicit-any */
"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { useSession } from "next-auth/react"
import { Button, Card, CardContent, Badge, Spinner } from "@/components/ui"
import { Navbar } from "@/components/layout/Navbar"
import { trpc } from "@/lib/trpc"
import { Check, X, Eye, Store, UserRound } from "lucide-react"

export default function AdminVerificationPage() {
  const router = useRouter()
  const { data: session, status } = useSession()

  const {
    data: restaurants,
    refetch: refetchRestaurants,
    isLoading: loadingRestaurants,
  } = trpc.admin.getRestaurants.useQuery({ isVerified: false })
  const {
    data: repApplications,
    refetch: refetchApplications,
    isLoading: loadingApplications,
  } = trpc.admin.getPendingRepApplications.useQuery()

  const verifyMutation = trpc.admin.verifyRestaurant.useMutation({
    onSuccess: () => refetchRestaurants(),
  })
  const reviewApplicationMutation = trpc.admin.reviewRepApplication.useMutation({
    onSuccess: () => refetchApplications(),
  })

  useEffect(() => {
    if (status === "unauthenticated") router.push("/login")
    else if (status === "authenticated" && session?.user?.role !== "ADMIN") router.push("/home")
  }, [status, session, router])

  const [selectedRestaurant, setSelectedRestaurant] = useState<any>(null)
  const isLoading = loadingRestaurants || loadingApplications

  if (status === "loading" || isLoading) return <div className="min-h-screen flex items-center justify-center"><Spinner /></div>

  return (
    <div className="min-h-screen bg-cream">
      <Navbar />
      <div className="max-w-7xl mx-auto px-4 py-8">
        <h1 className="font-serif text-3xl font-bold mb-8">Verification Queue</h1>

        {(repApplications && repApplications.length > 0) || (restaurants && restaurants.length > 0) ? (
          <div className="space-y-10">
            {repApplications && repApplications.length > 0 && (
              <section className="space-y-4">
                <div className="flex items-center gap-3">
                  <UserRound className="w-5 h-5 text-gray-600" />
                  <h2 className="font-serif text-2xl font-bold">Restaurant account applications</h2>
                  <Badge variant="warning">{repApplications.length}</Badge>
                </div>

                {repApplications.map((application: any) => (
                  <Card key={application.id}>
                    <CardContent className="p-6">
                      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                        <div className="flex-1">
                          <h3 className="font-serif text-xl font-bold">{application.fullName}</h3>
                          <p className="text-gray-500">{application.email}</p>
                          <div className="mt-2 flex flex-wrap items-center gap-2">
                            <Badge variant="warning">Pending rep account</Badge>
                            <span className="text-sm text-gray-500">
                              Applied {new Date(application.createdAt).toLocaleString()}
                            </span>
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <Button
                            onClick={() =>
                              reviewApplicationMutation.mutate({
                                id: application.id,
                                action: "APPROVE",
                              })
                            }
                            disabled={reviewApplicationMutation.isPending}
                          >
                            <Check className="w-4 h-4 mr-2" />Approve
                          </Button>
                          <Button
                            variant="destructive"
                            onClick={() =>
                              reviewApplicationMutation.mutate({
                                id: application.id,
                                action: "REJECT",
                              })
                            }
                            disabled={reviewApplicationMutation.isPending}
                          >
                            <X className="w-4 h-4 mr-2" />Reject
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </section>
            )}

            {restaurants && restaurants.length > 0 && (
              <section className="space-y-4">
                <div className="flex items-center gap-3">
                  <Store className="w-5 h-5 text-gray-600" />
                  <h2 className="font-serif text-2xl font-bold">Restaurant listing verification</h2>
                  <Badge variant="warning">{restaurants.length}</Badge>
                </div>

                {restaurants.map((restaurant) => (
                  <Card key={restaurant.id}>
                    <CardContent className="p-6">
                      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div className="flex-1">
                          <h3 className="font-serif text-xl font-bold">{restaurant.name}</h3>
                          <p className="text-gray-500">{restaurant.city}</p>
                          <div className="flex items-center gap-2 mt-2">
                            <Badge variant="warning">Pending listing</Badge>
                            <span className="text-sm text-gray-500">Owner: {restaurant.owner.fullName}</span>
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <Button variant="outline" onClick={() => setSelectedRestaurant(restaurant)}>
                            <Eye className="w-4 h-4 mr-2" />View Details
                          </Button>
                          <Button onClick={() => verifyMutation.mutate({ id: restaurant.id, isVerified: true, note: "" })}>
                            <Check className="w-4 h-4 mr-2" />Approve
                          </Button>
                          <Button variant="destructive" onClick={() => verifyMutation.mutate({ id: restaurant.id, isVerified: false, note: "Does not meet our standards" })}>
                            <X className="w-4 h-4 mr-2" />Reject
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </section>
            )}
          </div>
        ) : (
          <div className="text-center py-12">
            <Check className="w-12 h-12 text-green-500 mx-auto mb-4" />
            <h3 className="font-serif text-xl font-bold mb-2">All caught up!</h3>
            <p className="text-gray-500">No applications or restaurant listings are waiting for review</p>
          </div>
        )}

        {selectedRestaurant && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <Card className="w-full max-w-2xl m-4 max-h-[80vh] overflow-y-auto">
              <CardContent className="p-6">
                <h3 className="font-serif text-2xl font-bold mb-4">{selectedRestaurant.name}</h3>
                <div className="space-y-4">
                  <div><p className="text-sm text-gray-500">Description</p><p>{selectedRestaurant.description}</p></div>
                  <div className="grid grid-cols-2 gap-4">
                    <div><p className="text-sm text-gray-500">Address</p><p>{selectedRestaurant.address}, {selectedRestaurant.city}</p></div>
                    <div><p className="text-sm text-gray-500">Phone</p><p>{selectedRestaurant.phone}</p></div>
                    <div><p className="text-sm text-gray-500">Email</p><p>{selectedRestaurant.email}</p></div>
                    <div><p className="text-sm text-gray-500">Price Range</p><p>{selectedRestaurant.priceRange}</p></div>
                  </div>
                  <div><p className="text-sm text-gray-500">Cuisine Tags</p><div className="flex flex-wrap gap-1">{JSON.parse(selectedRestaurant.cuisineTags || "[]").map((t: string) => <Badge key={t}>{t}</Badge>)}</div></div>
                </div>
                <div className="flex justify-end gap-2 mt-6">
                  <Button variant="ghost" onClick={() => setSelectedRestaurant(null)}>Close</Button>
                  <Button onClick={() => { verifyMutation.mutate({ id: selectedRestaurant.id, isVerified: true, note: "" }); setSelectedRestaurant(null) }}>Approve</Button>
                  <Button variant="destructive" onClick={() => { verifyMutation.mutate({ id: selectedRestaurant.id, isVerified: false, note: "Does not meet our standards" }); setSelectedRestaurant(null) }}>Reject</Button>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  )
}
