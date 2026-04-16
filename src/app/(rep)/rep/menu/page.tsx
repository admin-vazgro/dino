/* eslint-disable @typescript-eslint/no-explicit-any */
"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { useSession } from "next-auth/react"
import { Button, Card, CardContent, Input, Textarea, Badge, Spinner } from "@/components/ui"
import { Navbar } from "@/components/layout/Navbar"
import { trpc } from "@/lib/trpc"
import { ALLERGENS } from "@/lib/utils"
import { ArrowRight, Plus, Pencil, Trash2, X, GripVertical } from "lucide-react"

export default function RepMenuPage() {
  const router = useRouter()
  const { data: session, status } = useSession()
  const { data: myRestaurant, isLoading: loadingRestaurant } = trpc.restaurant.getMyRestaurant.useQuery()
  const { data: categories, refetch } = trpc.menu.getCategories.useQuery(
    { restaurantId: myRestaurant?.id || "" },
    { enabled: !!myRestaurant }
  )

  const [showCategory, setShowCategory] = useState(false)
  const [newCategory, setNewCategory] = useState("")
  const [editingItem, setEditingItem] = useState<any>(null)
  const [itemForm, setItemForm] = useState({ name: "", description: "", price: 0, allergens: [] as string[] })

  const createCategory = trpc.menu.createCategory.useMutation({ onSuccess: () => { refetch(); setShowCategory(false); setNewCategory("") } })
  const deleteCategory = trpc.menu.deleteCategory.useMutation({ onSuccess: () => refetch() })
  const createItem = trpc.menu.createItem.useMutation({ onSuccess: () => { refetch(); setEditingItem(null) } })
  const updateItem = trpc.menu.updateItem.useMutation({ onSuccess: () => { refetch(); setEditingItem(null) } })
  const deleteItem = trpc.menu.deleteItem.useMutation({ onSuccess: () => refetch() })

  useEffect(() => {
    if (status === "unauthenticated") router.push("/login")
    else if (status === "authenticated" && session?.user?.role !== "HOTEL_REP") router.push("/home")
  }, [status, session, router])

  useEffect(() => {
    if (!loadingRestaurant && !myRestaurant) router.push("/rep/restaurant")
  }, [loadingRestaurant, myRestaurant, router])

  const handleSaveItem = () => {
    if (editingItem?.id) {
      updateItem.mutate({ id: editingItem.id, ...itemForm })
    } else if (editingItem?.categoryId) {
      createItem.mutate({ ...itemForm, categoryId: editingItem.categoryId, restaurantId: myRestaurant!.id })
    }
  }

  if (status === "loading" || loadingRestaurant) return <div className="min-h-screen flex items-center justify-center"><Spinner /></div>
  if (!myRestaurant) return null

  return (
    <div className="min-h-screen bg-cream">
      <Navbar />
      <div className="max-w-6xl mx-auto px-4 py-8">
        <Card className="mb-6 border-primary/20 bg-primary/5">
          <CardContent className="flex flex-col gap-4 p-6 md:flex-row md:items-center md:justify-between">
            <div>
              <h2 className="font-serif text-xl font-bold">Step 2: Build your menu</h2>
              <p className="mt-1 text-sm text-gray-600">
                Add categories and menu items here. When you are done, continue to table setup.
              </p>
            </div>
            <div className="flex gap-3">
              <Link href="/rep/restaurant">
                <Button variant="outline">Back to restaurant</Button>
              </Link>
              <Link href="/rep/tables">
                <Button>
                  Next: Tables
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>

        <div className="flex justify-between items-center mb-8">
          <h1 className="font-serif text-3xl font-bold">Manage Menu</h1>
          <Button onClick={() => setShowCategory(true)}><Plus className="w-4 h-4 mr-2" />Add Category</Button>
        </div>

        {showCategory && (
          <Card className="mb-6 p-4">
            <div className="flex gap-4 items-end">
              <Input label="Category Name" value={newCategory} onChange={(e) => setNewCategory(e.target.value)} placeholder="e.g., Starters" className="w-64" />
              <Button onClick={() => createCategory.mutate({ restaurantId: myRestaurant.id, name: newCategory })} disabled={createCategory.isPending}>Add</Button>
              <Button variant="ghost" onClick={() => setShowCategory(false)}><X className="w-4 h-4" /></Button>
            </div>
          </Card>
        )}

        <div className="space-y-8">
          {categories?.map((category: any) => (
            <Card key={category.id}>
              <CardContent className="p-6">
                <div className="flex justify-between items-center mb-4">
                  <h2 className="font-serif text-xl font-bold">{category.name}</h2>
                  <Button variant="ghost" size="sm" onClick={() => setEditingItem({ categoryId: category.id })}>
                    <Plus className="w-4 h-4 mr-1" />Add Item
                  </Button>
                </div>
                <div className="space-y-3">
                  {category.items.map((item: any) => (
                    <div key={item.id} className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                      <div className="flex-1">
                        <div className="font-medium">{item.name}</div>
                        {item.description && <div className="text-sm text-gray-500">{item.description}</div>}
                        <div className="text-primary font-medium">£{item.price.toFixed(2)}</div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant={item.isAvailable ? "success" : "error"}>{item.isAvailable ? "Available" : "Unavailable"}</Badge>
                        <Button variant="ghost" size="sm" onClick={() => { setEditingItem(item); setItemForm({ name: item.name, description: item.description || "", price: item.price, allergens: JSON.parse(item.allergens || "[]") }) }}>
                          <Pencil className="w-4 h-4" />
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => deleteItem.mutate({ id: item.id })}>
                          <Trash2 className="w-4 h-4 text-error" />
                        </Button>
                      </div>
                    </div>
                  ))}
                  {category.items.length === 0 && <p className="text-gray-500 text-center py-4">No items in this category</p>}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {editingItem && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <Card className="w-full max-w-lg m-4">
              <CardContent className="p-6">
                <h3 className="font-serif text-xl font-bold mb-4">{editingItem.id ? "Edit Item" : "Add Item"}</h3>
                <div className="space-y-4">
                  <Input label="Name" value={itemForm.name} onChange={(e) => setItemForm({ ...itemForm, name: e.target.value })} />
                  <Textarea label="Description" value={itemForm.description} onChange={(e) => setItemForm({ ...itemForm, description: e.target.value })} />
                  <Input label="Price" type="number" step="0.01" value={itemForm.price} onChange={(e) => setItemForm({ ...itemForm, price: parseFloat(e.target.value) })} />
                  <div>
                    <label className="block text-sm font-medium mb-2">Allergens</label>
                    <div className="flex flex-wrap gap-2">
                      {ALLERGENS.map((a) => (
                        <button key={a} type="button" onClick={() => setItemForm({ ...itemForm, allergens: itemForm.allergens.includes(a) ? itemForm.allergens.filter(x => x !== a) : [...itemForm.allergens, a] })} className={`px-2 py-1 text-sm rounded ${itemForm.allergens.includes(a) ? "bg-primary text-white" : "bg-gray-200"}`}>{a}</button>
                      ))}
                    </div>
                  </div>
                </div>
                <div className="flex justify-end gap-2 mt-6">
                  <Button variant="ghost" onClick={() => setEditingItem(null)}>Cancel</Button>
                  <Button onClick={handleSaveItem} disabled={createItem.isPending || updateItem.isPending}>Save</Button>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  )
}
