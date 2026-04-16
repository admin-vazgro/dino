"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { useSession } from "next-auth/react"
import { Button, Card, CardContent, Badge, Spinner, Input } from "@/components/ui"
import { Navbar } from "@/components/layout/Navbar"
import { trpc } from "@/lib/trpc"
import { formatDate } from "@/lib/utils"
import { Calendar, Clock, Users, Check, X, Download, Search, Filter } from "lucide-react"

export default function RepBookingsPage() {
  const router = useRouter()
  const { data: session, status } = useSession()
  const { data: myRestaurant, isLoading: loadingRestaurant } = trpc.restaurant.getMyRestaurant.useQuery()
  const { data: bookings, refetch, isLoading } = trpc.booking.getRestaurantBookings.useQuery(
    { restaurantId: myRestaurant?.id || "" },
    { enabled: !!myRestaurant }
  )

  const [statusFilter, setStatusFilter] = useState<string>("")
  const [dateFilter, setDateFilter] = useState("")

  const updateStatus = trpc.booking.updateStatus.useMutation({ onSuccess: () => refetch() })

  useEffect(() => {
    if (status === "unauthenticated") router.push("/login")
    else if (status === "authenticated" && session?.user?.role !== "HOTEL_REP") router.push("/home")
  }, [status, session, router])

  useEffect(() => {
    if (!loadingRestaurant && !myRestaurant) router.push("/rep/restaurant")
  }, [loadingRestaurant, myRestaurant, router])

  const filteredBookings = bookings?.filter((b) => {
    if (statusFilter && b.status !== statusFilter) return false
    if (dateFilter && b.bookingDate !== dateFilter) return false
    return true
  })

  const handleExport = () => {
    if (!filteredBookings) return
    const csv = [
      ["Reference", "Customer", "Email", "Date", "Time", "Table", "Guests", "Status", "Allergens"].join(","),
      ...filteredBookings.map((b) => [
        b.id,
        b.customer.fullName,
        b.customer.email,
        b.bookingDate,
        b.bookingTime,
        b.table.tableNumber,
        b.guestCount,
        b.status,
        b.allergensDeclared,
      ].join(","))
    ].join("\n")

    const blob = new Blob([csv], { type: "text/csv" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = "bookings.csv"
    a.click()
  }

  if (status === "loading" || loadingRestaurant) return <div className="min-h-screen flex items-center justify-center"><Spinner /></div>
  if (!myRestaurant) return null

  return (
    <div className="min-h-screen bg-cream">
      <Navbar />
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="flex justify-between items-center mb-8">
          <h1 className="font-serif text-3xl font-bold">Bookings Management</h1>
          <Button onClick={handleExport} variant="outline"><Download className="w-4 h-4 mr-2" />Export CSV</Button>
        </div>

        <div className="flex gap-4 mb-6">
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="px-4 py-2 border border-gray-300 rounded-lg">
            <option value="">All Statuses</option>
            <option value="PENDING">Pending</option>
            <option value="CONFIRMED">Confirmed</option>
            <option value="REJECTED">Rejected</option>
            <option value="CANCELLED">Cancelled</option>
            <option value="COMPLETED">Completed</option>
          </select>
          <Input type="date" value={dateFilter} onChange={(e) => setDateFilter(e.target.value)} className="w-auto" />
        </div>

        <Card>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b">
                <tr>
                  <th className="px-4 py-3 text-left text-sm font-medium">Customer</th>
                  <th className="px-4 py-3 text-left text-sm font-medium">Date & Time</th>
                  <th className="px-4 py-3 text-left text-sm font-medium">Table</th>
                  <th className="px-4 py-3 text-left text-sm font-medium">Guests</th>
                  <th className="px-4 py-3 text-left text-sm font-medium">Allergens</th>
                  <th className="px-4 py-3 text-left text-sm font-medium">Status</th>
                  <th className="px-4 py-3 text-left text-sm font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {isLoading ? (
                  <tr><td colSpan={7} className="px-4 py-8 text-center"><Spinner className="w-6 h-6 mx-auto" /></td></tr>
                ) : filteredBookings && filteredBookings.length > 0 ? (
                  filteredBookings.map((booking) => (
                    <tr key={booking.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3">
                        <div className="font-medium">{booking.customer.fullName}</div>
                        <div className="text-sm text-gray-500">{booking.customer.email}</div>
                      </td>
                      <td className="px-4 py-3">
                        <div>{formatDate(booking.bookingDate)}</div>
                        <div className="text-sm text-gray-500">{booking.bookingTime}</div>
                      </td>
                      <td className="px-4 py-3">Table {booking.table.tableNumber}</td>
                      <td className="px-4 py-3">{booking.guestCount}</td>
                      <td className="px-4 py-3">
                        {booking.allergensDeclared && JSON.parse(booking.allergensDeclared).length > 0 ? (
                          <div className="flex flex-wrap gap-1">
                            {JSON.parse(booking.allergensDeclared).slice(0, 3).map((a: string) => (
                              <Badge key={a} variant="warning" className="text-xs">{a}</Badge>
                            ))}
                            {JSON.parse(booking.allergensDeclared).length > 3 && (
                              <Badge variant="default" className="text-xs">+{JSON.parse(booking.allergensDeclared).length - 3}</Badge>
                            )}
                          </div>
                        ) : <span className="text-gray-400">None</span>}
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={
                          booking.status === "PENDING" ? "warning" :
                          booking.status === "CONFIRMED" ? "success" :
                          booking.status === "REJECTED" ? "error" :
                          booking.status === "CANCELLED" ? "error" : "default"
                        }>{booking.status}</Badge>
                      </td>
                      <td className="px-4 py-3">
                        {booking.status === "PENDING" && (
                          <div className="flex gap-2">
                            <Button size="sm" onClick={() => updateStatus.mutate({ id: booking.id, status: "CONFIRMED" })}><Check className="w-4 h-4" /></Button>
                            <Button size="sm" variant="destructive" onClick={() => updateStatus.mutate({ id: booking.id, status: "REJECTED" })}><X className="w-4 h-4" /></Button>
                          </div>
                        )}
                        {booking.status === "CONFIRMED" && (
                          <Button size="sm" variant="outline" onClick={() => updateStatus.mutate({ id: booking.id, status: "COMPLETED" })}>Complete</Button>
                        )}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr><td colSpan={7} className="px-4 py-8 text-center text-gray-500">No bookings found</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </div>
  )
}
