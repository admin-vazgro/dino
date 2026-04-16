/* eslint-disable @typescript-eslint/no-explicit-any */
"use client"

import { useState, useEffect, Suspense } from "react"
import { useRouter, useParams, useSearchParams } from "next/navigation"
import { useSession } from "next-auth/react"
import Link from "next/link"
import { Button, Card, CardContent, Badge, Input, Textarea, Spinner } from "@/components/ui"
import { Navbar } from "@/components/layout/Navbar"
import { trpc } from "@/lib/trpc"
import { ALLERGENS } from "@/lib/utils"
import { Calendar, Clock, Users, ArrowLeft, ArrowRight, Check, AlertCircle } from "lucide-react"
import { format, addDays, isSameDay } from "date-fns"

const TIME_SLOTS = [
  "12:00", "12:30", "13:00", "13:30", "14:00", "14:30",
  "17:00", "17:30", "18:00", "18:30", "19:00", "19:30",
  "20:00", "20:30", "21:00", "21:30",
]

function BookingContent() {
  const params = useParams()
  const router = useRouter()
  const searchParams = useSearchParams()
  const { data: session, status } = useSession()
  const restaurantId = params.restaurantId as string

  // Pre-fill from restaurant detail page widget
  const urlDate = searchParams.get("date")
  const urlTime = searchParams.get("time")
  const urlGuests = searchParams.get("guests")

  const [step, setStep] = useState(1)
  const [selectedDate, setSelectedDate] = useState<Date | null>(() => {
    if (urlDate) { const d = new Date(urlDate); return isNaN(d.getTime()) ? null : d }
    return null
  })
  const [selectedTime, setSelectedTime] = useState(urlTime ?? "")
  const [guestCount, setGuestCount] = useState(urlGuests ? parseInt(urlGuests) || 2 : 2)
  const [selectedTable, setSelectedTable] = useState<string>("")
  const [selectedAllergens, setSelectedAllergens] = useState<string[]>([])
  const [specialRequests, setSpecialRequests] = useState("")
  const [bookingError, setBookingError] = useState("")

  const { data: restaurant, isLoading } = trpc.restaurant.getById.useQuery({ id: restaurantId })
  const { data: availableTables } = trpc.booking.getAvailableTables.useQuery(
    { restaurantId, date: selectedDate?.toISOString().split("T")[0] || "", time: selectedTime },
    { enabled: !!selectedDate && !!selectedTime }
  )

  const createBooking = trpc.booking.create.useMutation({
    onSuccess: (data) => {
      router.push(`/book/${restaurantId}/confirmation/${data.id}`)
    },
    onError: (err) => {
      setBookingError(err.message || "Failed to create booking. Please try again.")
    },
  })

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/login")
    }
  }, [status, router])

  const nextStep = () => {
    if (step < 6) setStep(step + 1)
  }

  const prevStep = () => {
    if (step > 1) setStep(step - 1)
  }

  const handleConfirmBooking = () => {
    if (!selectedDate || !selectedTime || !selectedTable) return

    createBooking.mutate({
      restaurantId,
      tableId: selectedTable,
      bookingDate: selectedDate.toISOString().split("T")[0],
      bookingTime: selectedTime,
      guestCount,
      specialRequests: specialRequests || undefined,
      allergensDeclared: selectedAllergens,
    })
  }

  const canProceed = () => {
    switch (step) {
      case 1: return selectedDate && selectedTime
      case 2: return guestCount > 0
      case 3: return selectedTable
      case 4: return true
      case 5: return true
      case 6: return true
      default: return false
    }
  }

  if (status === "loading" || isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Spinner className="w-8 h-8" />
      </div>
    )
  }

  if (!restaurant) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center">
        <h1 className="font-serif text-2xl font-bold mb-4">Restaurant not found</h1>
        <Link href="/explore">
          <Button>Browse Restaurants</Button>
        </Link>
      </div>
    )
  }

  const dates = Array.from({ length: 14 }, (_, i) => addDays(new Date(), i))

  return (
    <div className="min-h-screen bg-cream">
      <Navbar />
      
      <div className="bg-gray-900 py-6 sm:py-8">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <button onClick={() => router.back()} className="flex items-center text-white/80 hover:text-white mb-4">
            <ArrowLeft className="w-5 h-5 mr-2" />
            Back to restaurant
          </button>
          <h1 className="font-serif text-3xl font-bold text-white">Book a Table</h1>
          <p className="text-white/80 mt-2">{restaurant.name}</p>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex items-center justify-between mb-8">
          {[1, 2, 3, 4, 5, 6].map((s) => (
            <div key={s} className="flex items-center">
              <div className={`w-7 h-7 sm:w-10 sm:h-10 rounded-full flex items-center justify-center font-bold text-xs sm:text-sm ${
                step >= s ? "bg-primary text-white" : "bg-gray-200 text-gray-500"
              }`}>
                {step > s ? <Check className="w-3.5 h-3.5 sm:w-5 sm:h-5" /> : s}
              </div>
              {s < 6 && (
                <div className={`w-6 sm:w-16 md:w-24 h-1 ${step > s ? "bg-primary" : "bg-gray-200"}`} />
              )}
            </div>
          ))}
        </div>

        <Card className="p-6 md:p-8">
          {step === 1 && (
            <div>
              <h2 className="font-serif text-2xl font-bold mb-6">Select Date & Time</h2>
              <div className="mb-6">
                <label className="block text-sm font-medium mb-3">Select a date</label>
                <div className="flex flex-wrap gap-2">
                  {dates.map((date) => (
                    <button
                      key={date.toISOString()}
                      onClick={() => setSelectedDate(date)}
                      className={`p-4 rounded-lg border-2 transition-all min-w-[80px] ${
                        selectedDate && isSameDay(selectedDate, date)
                          ? "border-primary bg-primary/5"
                          : "border-gray-200 hover:border-gray-300"
                      }`}
                    >
                      <div className="text-sm font-medium">{format(date, "EEE")}</div>
                      <div className="text-2xl font-bold">{format(date, "d")}</div>
                      <div className="text-sm">{format(date, "MMM")}</div>
                    </button>
                  ))}
                </div>
              </div>
              {selectedDate && (
                <div>
                  <label className="block text-sm font-medium mb-3">Select a time</label>
                  <div className="flex flex-wrap gap-2">
                    {TIME_SLOTS.map((time) => (
                      <button
                        key={time}
                        onClick={() => setSelectedTime(time)}
                        className={`px-4 py-2 rounded-lg border-2 transition-all ${
                          selectedTime === time
                            ? "border-primary bg-primary/5"
                            : "border-gray-200 hover:border-gray-300"
                        }`}
                      >
                        {time}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {step === 2 && (
            <div>
              <h2 className="font-serif text-2xl font-bold mb-6">Number of Guests</h2>
              <div className="grid grid-cols-4 md:grid-cols-8 gap-3">
                {[1, 2, 3, 4, 5, 6, 7, 8].map((num) => (
                  <button
                    key={num}
                    onClick={() => setGuestCount(num)}
                    className={`p-4 rounded-lg border-2 transition-all ${
                      guestCount === num
                        ? "border-primary bg-primary/5"
                        : "border-gray-200 hover:border-gray-300"
                    }`}
                  >
                    <div className="text-2xl font-bold">{num}</div>
                    <div className="text-xs text-gray-500">{num === 1 ? "Guest" : "Guests"}</div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === 3 && (
            <div>
              <h2 className="font-serif text-2xl font-bold mb-6">Select a Table</h2>
              {availableTables ? (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {availableTables.map((table) => (
                    <button
                      key={table.id}
                      onClick={() => table.isAvailable && setSelectedTable(table.id)}
                      disabled={!table.isAvailable}
                      className={`p-4 rounded-lg border-2 transition-all ${
                        selectedTable === table.id
                          ? "border-primary bg-primary/5"
                          : table.isAvailable
                          ? "border-gray-200 hover:border-gray-300"
                          : "border-gray-100 bg-gray-50 opacity-50 cursor-not-allowed"
                      }`}
                    >
                      <div className="font-bold">Table {table.tableNumber}</div>
                      <div className="text-sm text-gray-500">{table.capacity} seats</div>
                      {!table.isAvailable && (
                        <Badge variant="error" className="mt-2">Unavailable</Badge>
                      )}
                    </button>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <Spinner className="w-8 h-8 mx-auto" />
                  <p className="mt-4 text-gray-500">Loading available tables...</p>
                </div>
              )}
            </div>
          )}

          {step === 4 && (
            <div>
              <h2 className="font-serif text-2xl font-bold mb-6">Declare Allergens</h2>
              <p className="text-gray-600 mb-4">Please let us know about any allergies or dietary requirements</p>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                {ALLERGENS.map((allergen) => (
                  <label
                    key={allergen}
                    className={`flex items-center p-3 rounded-lg border-2 cursor-pointer transition-all ${
                      selectedAllergens.includes(allergen)
                        ? "border-primary bg-primary/5"
                        : "border-gray-200 hover:border-gray-300"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={selectedAllergens.includes(allergen)}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setSelectedAllergens([...selectedAllergens, allergen])
                        } else {
                          setSelectedAllergens(selectedAllergens.filter((a) => a !== allergen))
                        }
                      }}
                      className="sr-only"
                    />
                    <span className="flex-1">{allergen}</span>
                    {selectedAllergens.includes(allergen) && <Check className="w-5 h-5 text-primary" />}
                  </label>
                ))}
              </div>
              <div className="mt-6">
                <Textarea
                  label="Additional dietary requirements"
                  placeholder="Any other allergies or dietary info..."
                  value={specialRequests}
                  onChange={(e) => setSpecialRequests(e.target.value)}
                />
              </div>
            </div>
          )}

          {step === 5 && (
            <div>
              <h2 className="font-serif text-2xl font-bold mb-6">Browse Menu (Optional)</h2>
              {restaurant.menuCategories.length > 0 ? (
                <div className="space-y-6">
                  {restaurant.menuCategories.map((category: any) => (
                    <div key={category.id}>
                      <h3 className="font-serif text-lg font-bold mb-3">{category.name}</h3>
                      <div className="space-y-2">
                        {category.items.map((item: any) => (
                          <div key={item.id} className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                            <div>
                              <div className="font-medium">{item.name}</div>
                              {item.description && <div className="text-sm text-gray-500">{item.description}</div>}
                            </div>
                            <div className="font-medium text-primary">£{item.price.toFixed(2)}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-gray-500">No menu available for this restaurant</p>
              )}
            </div>
          )}

          {step === 6 && (
            <div>
              <h2 className="font-serif text-2xl font-bold mb-6">Confirm Your Booking</h2>
              <div className="bg-gray-50 rounded-lg p-6 space-y-4">
                <div className="flex justify-between">
                  <span className="text-gray-500">Restaurant</span>
                  <span className="font-medium">{restaurant.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Date</span>
                  <span className="font-medium">
                    {selectedDate && format(selectedDate, "EEEE, d MMMM yyyy")}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Time</span>
                  <span className="font-medium">{selectedTime}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Guests</span>
                  <span className="font-medium">{guestCount} {guestCount === 1 ? "guest" : "guests"}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Table</span>
                  <span className="font-medium">
                    Table {availableTables?.find((t) => t.id === selectedTable)?.tableNumber}
                  </span>
                </div>
                {selectedAllergens.length > 0 && (
                  <div className="flex justify-between">
                    <span className="text-gray-500">Allergens</span>
                    <span className="font-medium">{selectedAllergens.join(", ")}</span>
                  </div>
                )}
                {specialRequests && (
                  <div>
                    <span className="text-gray-500">Special Requests</span>
                    <p className="font-medium mt-1">{specialRequests}</p>
                  </div>
                )}
              </div>
              <div className="mt-4 p-4 bg-blue-50 rounded-lg flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-blue-500 flex-shrink-0 mt-0.5" />
                <p className="text-sm text-blue-700">
                  You will receive a confirmation email after booking. For modifications or cancellations, please contact the restaurant directly.
                </p>
              </div>
            </div>
          )}

          {bookingError && (
            <div className="mt-4 p-3 bg-red-50 border border-red-200 text-red-700 text-sm rounded-xl flex items-start gap-2">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
              {bookingError}
            </div>
          )}

          <div className="flex justify-between mt-8 pt-6 border-t border-gray-200">
            {step > 1 ? (
              <Button variant="ghost" onClick={prevStep}>
                <ArrowLeft className="w-5 h-5 mr-2" />
                Back
              </Button>
            ) : (
              <div />
            )}
            {step < 6 ? (
              <Button onClick={nextStep} disabled={!canProceed()}>
                Next
                <ArrowRight className="w-5 h-5 ml-2" />
              </Button>
            ) : (
              <Button onClick={handleConfirmBooking} disabled={createBooking.isPending}>
                {createBooking.isPending ? <Spinner className="w-5 h-5" /> : "Confirm Booking"}
              </Button>
            )}
          </div>
        </Card>
      </div>
    </div>
  )
}

export default function BookingPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-gray-900 border-t-transparent rounded-full animate-spin" />
      </div>
    }>
      <BookingContent />
    </Suspense>
  )
}
