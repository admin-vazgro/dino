"use client"

import { useParams, useRouter } from "next/navigation"
import { useSession } from "next-auth/react"
import Link from "next/link"
import { useRef, useEffect } from "react"
import { QRCodeSVG } from "qrcode.react"
import html2canvas from "html2canvas"
import { Button, Card, CardContent, Spinner } from "@/components/ui"
import { Navbar } from "@/components/layout/Navbar"
import { trpc } from "@/lib/trpc"
import { formatDate } from "@/lib/utils"
import { CheckCircle, Calendar, Clock, Users, Download, Home, Utensils } from "lucide-react"

export default function ConfirmationPage() {
  const params = useParams()
  const router = useRouter()
  const { data: session, status } = useSession()
  const bookingId = params.bookingId as string
  const cardRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (status === "unauthenticated") router.push("/login")
  }, [status, router])

  const { data: booking, isLoading } = trpc.booking.getById.useQuery(
    { id: bookingId },
    { enabled: !!bookingId }
  )

  const handleDownload = async () => {
    if (!cardRef.current) return
    
    const canvas = await html2canvas(cardRef.current, {
      scale: 2,
      backgroundColor: "#ffffff",
    })
    
    const link = document.createElement("a")
    link.download = `tablemate-booking-${bookingId.slice(0, 8).toUpperCase()}.png`
    link.href = canvas.toDataURL("image/png")
    link.click()
  }

  const qrData = JSON.stringify({
    ref: bookingId.slice(0, 8).toUpperCase(),
    restaurant: booking?.restaurant.name,
    date: booking?.bookingDate,
    time: booking?.bookingTime,
    guests: booking?.guestCount,
    table: booking?.table.tableNumber,
  })

  if (status === "loading" || isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Spinner className="w-8 h-8" />
      </div>
    )
  }

  if (!session) return null

  if (!booking) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center">
        <h1 className="font-serif text-2xl font-bold mb-4">Booking not found</h1>
        <Link href="/bookings">
          <Button>View My Bookings</Button>
        </Link>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-cream">
      <Navbar />
      
      <div className="max-w-2xl mx-auto px-4 py-12">
        <div className="text-center mb-8">
          <div className="w-20 h-20 mx-auto mb-4 rounded-full bg-green-100 flex items-center justify-center">
            <CheckCircle className="w-12 h-12 text-green-500" />
          </div>
          <h1 className="font-serif text-3xl font-bold mb-2">Booking Confirmed!</h1>
          <p className="text-gray-600">Your table has been reserved successfully</p>
        </div>

        <div ref={cardRef} className="bg-white rounded-xl shadow-lg p-6 mb-6">
          <div className="flex flex-col md:flex-row gap-6">
            <div className="flex-shrink-0 mx-auto md:mx-0">
              <div className="bg-white p-2 rounded-lg border">
                <QRCodeSVG
                  value={qrData}
                  size={140}
                  level="M"
                  includeMargin={false}
                />
              </div>
              <p className="text-center text-xs text-gray-500 mt-2">Scan at restaurant</p>
            </div>
            
            <div className="flex-1">
              <div className="text-center mb-4 md:text-left">
                <p className="text-sm text-gray-500">Booking Reference</p>
                <p className="font-mono text-2xl font-bold text-primary">{booking.id.slice(0, 8).toUpperCase()}</p>
              </div>

              <div className="space-y-3">
                <div className="flex justify-between items-center py-2 border-b border-gray-100">
                  <span className="text-gray-500 flex items-center gap-2">
                    <Utensils className="w-4 h-4" />
                    Restaurant
                  </span>
                  <span className="font-medium">{booking.restaurant.name}</span>
                </div>
                <div className="flex justify-between items-center py-2 border-b border-gray-100">
                  <span className="text-gray-500 flex items-center gap-2">
                    <Calendar className="w-4 h-4" />
                    Date
                  </span>
                  <span className="font-medium">{formatDate(booking.bookingDate)}</span>
                </div>
                <div className="flex justify-between items-center py-2 border-b border-gray-100">
                  <span className="text-gray-500 flex items-center gap-2">
                    <Clock className="w-4 h-4" />
                    Time
                  </span>
                  <span className="font-medium">{booking.bookingTime}</span>
                </div>
                <div className="flex justify-between items-center py-2 border-b border-gray-100">
                  <span className="text-gray-500 flex items-center gap-2">
                    <Users className="w-4 h-4" />
                    Guests
                  </span>
                  <span className="font-medium">{booking.guestCount} {booking.guestCount === 1 ? "guest" : "guests"}</span>
                </div>
                <div className="flex justify-between items-center py-2">
                  <span className="text-gray-500">Table</span>
                  <span className="font-medium">Table {booking.table.tableNumber}</span>
                </div>
              </div>
            </div>
          </div>
          
          <div className="mt-6 pt-4 border-t border-gray-200">
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-500">Status</span>
              <span className="px-3 py-1 bg-green-100 text-green-700 rounded-full text-sm font-medium">{booking.status}</span>
            </div>
          </div>
        </div>

        <Button 
          onClick={handleDownload}
          variant="outline" 
          className="w-full mb-6"
        >
          <Download className="w-4 h-4 mr-2" />
          Download Booking Confirmation
        </Button>

        <div className="bg-blue-50 rounded-lg p-4 mb-6">
          <p className="text-sm text-blue-700">
            Show this QR code at the restaurant when you arrive. 
            A confirmation email has also been sent to {session?.user?.email}.
          </p>
        </div>

        <div className="flex gap-4">
          <Link href="/bookings" className="flex-1">
            <Button className="w-full">
              View My Bookings
            </Button>
          </Link>
          <Link href="/" className="flex-1">
            <Button variant="outline" className="w-full">
              <Home className="w-4 h-4 mr-2" />
              Back to Home
            </Button>
          </Link>
        </div>
      </div>
    </div>
  )
}
