"use client"

import { useState, useRef, useEffect } from "react"
import { useRouter } from "next/navigation"
import { useSession } from "next-auth/react"
import Link from "next/link"
import { inferRouterOutputs } from "@trpc/server"
import { QRCodeSVG } from "qrcode.react"
import html2canvas from "html2canvas"
import { Button, Card, CardContent, Badge, Spinner } from "@/components/ui"
import { Navbar } from "@/components/layout/Navbar"
import { trpc } from "@/lib/trpc"
import type { AppRouter } from "@/server"
import { formatDate } from "@/lib/utils"
import { Calendar, Clock, Users, X, Star, MapPin, ArrowRight, Download, Eye, XCircle } from "lucide-react"

type RouterOutputs = inferRouterOutputs<AppRouter>
type BookingItem = RouterOutputs["booking"]["getCustomerBookings"][number]

export default function BookingsPage() {
  const router = useRouter()
  const { data: session, status } = useSession()
  const [activeTab, setActiveTab] = useState<"upcoming" | "past" | "cancelled">("upcoming")
  const [selectedBooking, setSelectedBooking] = useState<BookingItem | null>(null)
  const cardRef = useRef<HTMLDivElement>(null)

  const { data: upcomingBookings, isLoading: loadingUpcoming } = trpc.booking.getCustomerBookings.useQuery(
    { status: "PENDING" },
    { enabled: activeTab === "upcoming" }
  )
  const { data: confirmedBookings } = trpc.booking.getCustomerBookings.useQuery(
    { status: "CONFIRMED" },
    { enabled: activeTab === "upcoming" }
  )
  const { data: pastBookings } = trpc.booking.getCustomerBookings.useQuery(
    { status: "COMPLETED" },
    { enabled: activeTab === "past" }
  )
  const { data: cancelledBookings } = trpc.booking.getCustomerBookings.useQuery(
    { status: "CANCELLED" },
    { enabled: activeTab === "cancelled" }
  )

  const cancelBooking = trpc.booking.cancel.useMutation({
    onSuccess: () => {
      router.refresh()
    },
  })

  const upcoming = [...(upcomingBookings || []), ...(confirmedBookings || [])]
  const past = pastBookings || []
  const cancelled = cancelledBookings || []

  const bookings = activeTab === "upcoming" ? upcoming : activeTab === "past" ? past : cancelled

  const handleDownload = async () => {
    if (!cardRef.current || !selectedBooking) return
    
    const canvas = await html2canvas(cardRef.current, {
      scale: 2,
      backgroundColor: "#ffffff",
    })
    
    const link = document.createElement("a")
    link.download = `tablemate-booking-${selectedBooking.id.slice(0, 8).toUpperCase()}.png`
    link.href = canvas.toDataURL("image/png")
    link.click()
  }

  const getQRData = (booking: BookingItem) => JSON.stringify({
    ref: booking.id.slice(0, 8).toUpperCase(),
    restaurant: booking.restaurant.name,
    date: booking.bookingDate,
    time: booking.bookingTime,
    guests: booking.guestCount,
    table: booking.table.tableNumber,
  })

  useEffect(() => {
    if (status === "unauthenticated") router.push("/login")
  }, [status, router])

  if (status === "loading") {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Spinner className="w-8 h-8" />
      </div>
    )
  }

  if (!session) return null

  return (
    <div className="min-h-screen bg-cream">
      <Navbar />
      
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <h1 className="font-serif text-3xl font-bold mb-6">My Bookings</h1>

        <div className="flex gap-2 mb-6 border-b border-gray-200">
          {(["upcoming", "past", "cancelled"] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-3 font-medium capitalize transition-colors ${
                activeTab === tab
                  ? "text-primary border-b-2 border-primary"
                  : "text-gray-500 hover:text-gray-700"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {loadingUpcoming ? (
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-32 bg-gray-200 animate-pulse rounded-xl" />
            ))}
          </div>
        ) : bookings && bookings.length > 0 ? (
          <div className="space-y-4">
            {bookings.map((booking) => (
              <Card key={booking.id} className="overflow-hidden">
                <div className="flex flex-col md:flex-row">
                  <div className="md:w-48 h-32 bg-gray-200 relative">
                    {booking.restaurant.coverImage ? (
                      <img
                        src={booking.restaurant.coverImage}
                        alt={booking.restaurant.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full bg-gray-300 flex items-center justify-center">
                        <span className="text-gray-400">No image</span>
                      </div>
                    )}
                  </div>
                  <CardContent className="flex-1 p-4">
                    <div className="flex justify-between items-start">
                      <div>
                        <Link href={`/restaurants/${booking.restaurant.id}`}>
                          <h3 className="font-serif text-xl font-bold hover:text-primary">
                            {booking.restaurant.name}
                          </h3>
                        </Link>
                        <p className="text-gray-500 flex items-center gap-1 mt-1">
                          <MapPin className="w-4 h-4" />
                          {booking.restaurant.city}
                        </p>
                      </div>
                      <Badge variant={
                        booking.status === "PENDING" ? "warning" :
                        booking.status === "CONFIRMED" ? "success" :
                        booking.status === "CANCELLED" ? "error" : "default"
                      }>
                        {booking.status}
                      </Badge>
                    </div>
                    <div className="flex flex-wrap gap-4 mt-4 text-sm">
                      <div className="flex items-center gap-1">
                        <Calendar className="w-4 h-4 text-gray-400" />
                        {formatDate(booking.bookingDate)}
                      </div>
                      <div className="flex items-center gap-1">
                        <Clock className="w-4 h-4 text-gray-400" />
                        {booking.bookingTime}
                      </div>
                      <div className="flex items-center gap-1">
                        <Users className="w-4 h-4 text-gray-400" />
                        {booking.guestCount} guests
                      </div>
                      <div className="text-gray-500">
                        Table {booking.table.tableNumber}
                      </div>
                    </div>
                    {booking.allergensDeclared && JSON.parse(booking.allergensDeclared).length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-1">
                        {JSON.parse(booking.allergensDeclared).map((a: string) => (
                          <Badge key={a} variant="warning" className="text-xs">{a}</Badge>
                        ))}
                      </div>
                    )}
                    <div className="flex gap-2 mt-4">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setSelectedBooking(booking)}
                      >
                        <Eye className="w-4 h-4 mr-1" />
                        View Details
                      </Button>
                      {activeTab === "upcoming" && (
                        <>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => cancelBooking.mutate({ id: booking.id })}
                            disabled={cancelBooking.isPending}
                          >
                            <X className="w-4 h-4 mr-1" />
                            Cancel
                          </Button>
                          <Link href={`/restaurants/${booking.restaurant.id}`}>
                            <Button variant="outline" size="sm">
                              View Restaurant
                            </Button>
                          </Link>
                        </>
                      )}
                      {activeTab === "past" && (
                        <Link href={`/restaurants/${booking.restaurant.id}`}>
                          <Button variant="outline" size="sm">
                            Leave a Review
                            <ArrowRight className="w-4 h-4 ml-1" />
                          </Button>
                        </Link>
                      )}
                    </div>
                  </CardContent>
                </div>
              </Card>
            ))}
          </div>
        ) : (
          <div className="text-center py-12">
            <Calendar className="w-12 h-12 text-gray-300 mx-auto mb-4" />
            <h3 className="font-serif text-xl font-bold mb-2">No {activeTab} bookings</h3>
            <p className="text-gray-500 mb-6">
              {activeTab === "upcoming" ? "You don't have any upcoming reservations" :
               activeTab === "past" ? "You haven't completed any bookings yet" :
               "You haven't cancelled any bookings"}
            </p>
            <Link href="/explore">
              <Button>Find a Restaurant</Button>
            </Link>
          </div>
        )}
      </div>

      {selectedBooking && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl max-w-lg w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex justify-between items-center mb-4">
                <h2 className="font-serif text-xl font-bold">Booking Details</h2>
                <button onClick={() => setSelectedBooking(null)}>
                  <XCircle className="w-6 h-6 text-gray-400" />
                </button>
              </div>

              <div ref={cardRef} className="bg-gray-50 rounded-lg p-4 mb-4">
                <div className="flex flex-col sm:flex-row gap-4">
                  <div className="flex-shrink-0 mx-auto sm:mx-0">
                    <QRCodeSVG
                      value={getQRData(selectedBooking)}
                      size={120}
                      level="M"
                    />
                    <p className="text-center text-xs text-gray-500 mt-1">Scan at restaurant</p>
                  </div>
                  
                  <div className="flex-1">
                    <div className="mb-3">
                      <p className="text-xs text-gray-500">Reference</p>
                      <p className="font-mono font-bold text-primary">{selectedBooking.id.slice(0, 8).toUpperCase()}</p>
                    </div>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-gray-500">Restaurant</span>
                        <span className="font-medium">{selectedBooking.restaurant.name}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-500">Date</span>
                        <span className="font-medium">{formatDate(selectedBooking.bookingDate)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-500">Time</span>
                        <span className="font-medium">{selectedBooking.bookingTime}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-500">Guests</span>
                        <span className="font-medium">{selectedBooking.guestCount}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-500">Table</span>
                        <span className="font-medium">Table {selectedBooking.table.tableNumber}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <Button onClick={handleDownload} variant="outline" className="w-full">
                <Download className="w-4 h-4 mr-2" />
                Download Confirmation
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
