"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { useSession } from "next-auth/react"
import { Button, Card, CardContent, Badge, Spinner, Input } from "@/components/ui"
import { Navbar } from "@/components/layout/Navbar"
import { trpc } from "@/lib/trpc"
import { Eye, Trash2, ToggleLeft, ToggleRight } from "lucide-react"

export default function AdminRestaurantsPage() {
  const router = useRouter()
  const { data: session, status } = useSession()
  const [search, setSearch] = useState("")
  const [verifiedFilter, setVerifiedFilter] = useState("")

  const { data: restaurants, refetch, isLoading } = trpc.admin.getRestaurants.useQuery({
    search: search || undefined,
    isVerified: verifiedFilter === "true" ? true : verifiedFilter === "false" ? false : undefined
  })

  const deactivateMutation = trpc.admin.deactivateRestaurant.useMutation({ onSuccess: () => refetch() })

  useEffect(() => {
    if (status === "unauthenticated") router.push("/login")
    else if (status === "authenticated" && session?.user?.role !== "ADMIN") router.push("/home")
  }, [status, session, router])

  if (status === "loading" || isLoading) return <div className="min-h-screen flex items-center justify-center"><Spinner /></div>

  return (
    <div className="min-h-screen bg-cream">
      <Navbar />
      <div className="max-w-7xl mx-auto px-4 py-8">
        <h1 className="font-serif text-3xl font-bold mb-8">Restaurant Management</h1>

        <div className="flex gap-4 mb-6">
          <div className="flex-1">
            <Input placeholder="Search restaurants..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <select value={verifiedFilter} onChange={(e) => setVerifiedFilter(e.target.value)} className="px-4 py-2 border border-gray-300 rounded-lg">
            <option value="">All Status</option>
            <option value="true">Verified</option>
            <option value="false">Pending</option>
          </select>
        </div>

        <Card>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b">
                <tr>
                  <th className="px-4 py-3 text-left text-sm font-medium">Restaurant</th>
                  <th className="px-4 py-3 text-left text-sm font-medium">Owner</th>
                  <th className="px-4 py-3 text-left text-sm font-medium">City</th>
                  <th className="px-4 py-3 text-left text-sm font-medium">Verified</th>
                  <th className="px-4 py-3 text-left text-sm font-medium">Active</th>
                  <th className="px-4 py-3 text-left text-sm font-medium">Bookings</th>
                  <th className="px-4 py-3 text-left text-sm font-medium">Reviews</th>
                  <th className="px-4 py-3 text-left text-sm font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {restaurants?.map((restaurant) => (
                  <tr key={restaurant.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 font-medium">{restaurant.name}</td>
                    <td className="px-4 py-3 text-gray-500">{restaurant.owner.fullName}</td>
                    <td className="px-4 py-3 text-gray-500">{restaurant.city}</td>
                    <td className="px-4 py-3">
                      <Badge variant={restaurant.isVerified ? "success" : "warning"}>{restaurant.isVerified ? "Verified" : "Pending"}</Badge>
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={restaurant.isActive ? "success" : "error"}>{restaurant.isActive ? "Active" : "Inactive"}</Badge>
                    </td>
                    <td className="px-4 py-3">{restaurant._count.bookings}</td>
                    <td className="px-4 py-3">{restaurant._count.reviews}</td>
                    <td className="px-4 py-3">
                      <Button variant="ghost" size="sm" onClick={() => deactivateMutation.mutate({ id: restaurant.id, isActive: !restaurant.isActive })}>
                        {restaurant.isActive ? <ToggleRight className="w-5 h-5 text-error" /> : <ToggleLeft className="w-5 h-5 text-green-500" />}
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </div>
  )
}
