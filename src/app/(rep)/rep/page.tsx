"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { useSession } from "next-auth/react"
import Link from "next/link"
import { Button, Card, CardContent, Badge, Spinner } from "@/components/ui"
import { Navbar } from "@/components/layout/Navbar"
import { trpc } from "@/lib/trpc"
import { formatDate } from "@/lib/utils"
import { Calendar, Clock, Users, DollarSign, Star, AlertCircle, ArrowRight, ExternalLink } from "lucide-react"

export default function RepDashboardPage() {
  const router = useRouter()
  const { data: session, status } = useSession()

  const { data: myRestaurant, isLoading: loadingRestaurant } = trpc.restaurant.getMyRestaurant.useQuery()
  const { data: bookings, isLoading: loadingBookings } = trpc.booking.getRestaurantBookings.useQuery(
    { restaurantId: myRestaurant?.id || "" },
    { enabled: !!myRestaurant }
  )

  const today = new Date().toISOString().split("T")[0]
  const todayBookings = bookings?.filter((b) => b.bookingDate === today) || []
  const pendingBookings = bookings?.filter((b) => b.status === "PENDING") || []

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/login")
    } else if (status === "authenticated" && session?.user?.role !== "HOTEL_REP") {
      router.push("/home")
    }
  }, [status, session, router])

  useEffect(() => {
    if (myRestaurant && !myRestaurant.isVerified) {
      router.push("/rep/onboarding")
    }
  }, [myRestaurant, router])

  useEffect(() => {
    if (!loadingRestaurant && !myRestaurant) {
      router.push("/rep/restaurant")
    }
  }, [loadingRestaurant, myRestaurant, router])

  if (status === "loading" || loadingRestaurant) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Spinner className="w-8 h-8" />
      </div>
    )
  }

  if (!myRestaurant) return null

  return (
    <div className="min-h-screen bg-cream">
      <Navbar />
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="font-serif text-3xl font-bold">Dashboard</h1>
            <p className="text-gray-500">{myRestaurant.name}</p>
          </div>
          <Link href="/rep/restaurant">
            <Button variant="outline">Edit Restaurant</Button>
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Card className="p-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                <Calendar className="w-6 h-6 text-primary" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Today&apos;s Bookings</p>
                <p className="text-2xl font-bold">{todayBookings.length}</p>
              </div>
            </div>
          </Card>
          <Card className="p-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-yellow-100 flex items-center justify-center">
                <Clock className="w-6 h-6 text-yellow-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Pending Requests</p>
                <p className="text-2xl font-bold">{pendingBookings.length}</p>
              </div>
            </div>
          </Card>
          <Card className="p-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-green-100 flex items-center justify-center">
                <Users className="w-6 h-6 text-green-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Total Reservations</p>
                <p className="text-2xl font-bold">{bookings?.length || 0}</p>
              </div>
            </div>
          </Card>
          <Card className="p-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-purple-100 flex items-center justify-center">
                <Star className="w-6 h-6 text-purple-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Average Rating</p>
                <p className="text-2xl font-bold">{myRestaurant.averageRating.toFixed(1)}</p>
              </div>
            </div>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2">
            <Card>
              <CardContent className="p-6">
                <div className="flex justify-between items-center mb-4">
                  <h2 className="font-serif text-xl font-bold">Recent Bookings</h2>
                  <Link href="/rep/bookings" className="text-primary hover:underline text-sm">
                    View all
                  </Link>
                </div>
                {loadingBookings ? (
                  <div className="space-y-4">
                    {[1, 2, 3].map((i) => (
                      <div key={i} className="h-16 bg-gray-200 animate-pulse rounded-lg" />
                    ))}
                  </div>
                ) : bookings && bookings.length > 0 ? (
                  <div className="space-y-4">
                    {bookings.slice(0, 5).map((booking) => (
                      <div key={booking.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                        <div>
                          <p className="font-medium">{booking.customer.fullName}</p>
                          <div className="flex items-center gap-3 text-sm text-gray-500 mt-1">
                            <span>{formatDate(booking.bookingDate)}</span>
                            <span>{booking.bookingTime}</span>
                            <span>{booking.guestCount} guests</span>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge variant={
                            booking.status === "PENDING" ? "warning" :
                            booking.status === "CONFIRMED" ? "success" :
                            booking.status === "CANCELLED" ? "error" : "default"
                          }>
                            {booking.status}
                          </Badge>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 text-gray-500">
                    No bookings yet
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          <div className="space-y-6">
            <Card>
              <CardContent className="p-6">
                <h2 className="font-serif text-xl font-bold mb-4">Quick Actions</h2>
                <div className="space-y-3">
                  <Link href={`/restaurants/${myRestaurant.id}`} target="_blank" rel="noreferrer" className="block">
                    <Button variant="outline" className="w-full justify-start">
                      Preview Public Listing
                      <ExternalLink className="ml-2 h-4 w-4" />
                    </Button>
                  </Link>
                  <Link href="/rep/restaurant" className="block">
                    <Button variant="outline" className="w-full justify-start">
                      Edit Restaurant Details
                    </Button>
                  </Link>
                  <Link href="/rep/tables" className="block">
                    <Button variant="outline" className="w-full justify-start">
                      Manage Tables
                    </Button>
                  </Link>
                  <Link href="/rep/menu" className="block">
                    <Button variant="outline" className="w-full justify-start">
                      Manage Menu
                    </Button>
                  </Link>
                  <Link href="/rep/bookings" className="block">
                    <Button variant="outline" className="w-full justify-start">
                      View All Bookings
                    </Button>
                  </Link>
                  <Link href="/rep/analytics" className="block">
                    <Button variant="outline" className="w-full justify-start">
                      View Analytics
                    </Button>
                  </Link>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  )
}
