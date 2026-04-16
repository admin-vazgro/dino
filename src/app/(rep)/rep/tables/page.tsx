"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"
import { useSession } from "next-auth/react"
import { Button, Card, CardContent, Input, Badge, Spinner } from "@/components/ui"
import { Navbar } from "@/components/layout/Navbar"
import { trpc } from "@/lib/trpc"
import { useState } from "react"
import { Plus, Pencil, Trash2, X } from "lucide-react"

export default function RepTablesPage() {
  const router = useRouter()
  const { data: session, status } = useSession()
  const { data: myRestaurant, isLoading: loadingRestaurant } = trpc.restaurant.getMyRestaurant.useQuery()
  const { data: tables, refetch } = trpc.table.list.useQuery(
    { restaurantId: myRestaurant?.id || "" },
    { enabled: !!myRestaurant }
  )

  const [showAdd, setShowAdd] = useState(false)
  const [newTable, setNewTable] = useState({ tableNumber: "", capacity: 2 })

  const createTable = trpc.table.create.useMutation({ onSuccess: () => { refetch(); setShowAdd(false); setNewTable({ tableNumber: "", capacity: 2 }) } })
  const deleteTable = trpc.table.delete.useMutation({ onSuccess: () => refetch() })
  const toggleTable = trpc.table.toggleAvailability.useMutation({ onSuccess: () => refetch() })

  useEffect(() => {
    if (status === "unauthenticated") router.push("/login")
    else if (status === "authenticated" && session?.user?.role !== "HOTEL_REP") router.push("/home")
  }, [status, session, router])

  useEffect(() => {
    if (!loadingRestaurant && !myRestaurant) router.push("/rep/restaurant")
  }, [loadingRestaurant, myRestaurant, router])

  if (status === "loading" || loadingRestaurant) return <div className="min-h-screen flex items-center justify-center"><Spinner /></div>
  if (!myRestaurant) return null

  return (
    <div className="min-h-screen bg-cream">
      <Navbar />
      <div className="max-w-6xl mx-auto px-4 py-8">
        <div className="flex justify-between items-center mb-8">
          <h1 className="font-serif text-3xl font-bold">Manage Tables</h1>
          <Button onClick={() => setShowAdd(true)}><Plus className="w-4 h-4 mr-2" />Add Table</Button>
        </div>

        {showAdd && (
          <Card className="mb-6 p-4">
            <div className="flex gap-4 items-end">
              <Input label="Table Number" value={newTable.tableNumber} onChange={(e) => setNewTable({ ...newTable, tableNumber: e.target.value })} placeholder="e.g., A1" className="w-40" />
              <Input label="Capacity" type="number" value={newTable.capacity} onChange={(e) => setNewTable({ ...newTable, capacity: parseInt(e.target.value) })} className="w-24" />
              <Button onClick={() => createTable.mutate({ restaurantId: myRestaurant.id, ...newTable })} disabled={createTable.isPending}>Add</Button>
              <Button variant="ghost" onClick={() => setShowAdd(false)}><X className="w-4 h-4" /></Button>
            </div>
          </Card>
        )}

        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
          {tables?.map((table) => (
            <Card key={table.id} className={`p-4 ${!table.isAvailable ? "opacity-60" : ""}`}>
              <div className="text-center">
                <h3 className="font-bold text-lg">Table {table.tableNumber}</h3>
                <p className="text-gray-500 text-sm">{table.capacity} seats</p>
                <div className="mt-3 flex justify-center gap-2">
                  <Button variant="ghost" size="sm" onClick={() => toggleTable.mutate({ id: table.id })}>
                    <Badge variant={table.isAvailable ? "success" : "error"}>{table.isAvailable ? "Available" : "Unavailable"}</Badge>
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => deleteTable.mutate({ id: table.id })}>
                    <Trash2 className="w-4 h-4 text-error" />
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      </div>
    </div>
  )
}
