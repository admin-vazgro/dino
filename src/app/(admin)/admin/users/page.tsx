"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { useSession } from "next-auth/react"
import { Button, Card, CardContent, Badge, Spinner, Input } from "@/components/ui"
import { Navbar } from "@/components/layout/Navbar"
import { trpc } from "@/lib/trpc"
import { Search, ToggleLeft, ToggleRight, Eye } from "lucide-react"

export default function AdminUsersPage() {
  const router = useRouter()
  const { data: session, status } = useSession()
  const [search, setSearch] = useState("")
  const [roleFilter, setRoleFilter] = useState("")

  const { data: users, refetch, isLoading } = trpc.admin.getUsers.useQuery({ search: search || undefined, role: roleFilter || undefined })

  const toggleUser = trpc.admin.toggleUserStatus.useMutation({ onSuccess: () => refetch() })

  useEffect(() => {
    if (status === "unauthenticated") router.push("/login")
    else if (status === "authenticated" && session?.user?.role !== "ADMIN") router.push("/home")
  }, [status, session, router])

  if (status === "loading" || isLoading) return <div className="min-h-screen flex items-center justify-center"><Spinner /></div>

  return (
    <div className="min-h-screen bg-cream">
      <Navbar />
      <div className="max-w-7xl mx-auto px-4 py-8">
        <h1 className="font-serif text-3xl font-bold mb-8">User Management</h1>

        <div className="flex gap-4 mb-6">
          <div className="flex-1">
            <Input placeholder="Search users..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)} className="px-4 py-2 border border-gray-300 rounded-lg">
            <option value="">All Roles</option>
            <option value="CUSTOMER">Customer</option>
            <option value="HOTEL_REP">Hotel Rep</option>
            <option value="ADMIN">Admin</option>
          </select>
        </div>

        <Card>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b">
                <tr>
                  <th className="px-4 py-3 text-left text-sm font-medium">User</th>
                  <th className="px-4 py-3 text-left text-sm font-medium">Email</th>
                  <th className="px-4 py-3 text-left text-sm font-medium">Role</th>
                  <th className="px-4 py-3 text-left text-sm font-medium">Joined</th>
                  <th className="px-4 py-3 text-left text-sm font-medium">Bookings</th>
                  <th className="px-4 py-3 text-left text-sm font-medium">Status</th>
                  <th className="px-4 py-3 text-left text-sm font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {users?.map((user) => (
                  <tr key={user.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 font-medium">{user.fullName}</td>
                    <td className="px-4 py-3 text-gray-500">{user.email}</td>
                    <td className="px-4 py-3">
                      <Badge variant={user.role === "ADMIN" ? "error" : user.role === "HOTEL_REP" ? "secondary" : "default"}>{user.role}</Badge>
                    </td>
                    <td className="px-4 py-3 text-gray-500">{new Date(user.createdAt).toLocaleDateString()}</td>
                    <td className="px-4 py-3">{user._count.bookings}</td>
                    <td className="px-4 py-3">
                      <Badge variant={user.isActive ? "success" : "error"}>{user.isActive ? "Active" : "Suspended"}</Badge>
                    </td>
                    <td className="px-4 py-3">
                      <Button variant="ghost" size="sm" onClick={() => toggleUser.mutate({ id: user.id })}>
                        {user.isActive ? <ToggleRight className="w-5 h-5 text-error" /> : <ToggleLeft className="w-5 h-5 text-green-500" />}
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
