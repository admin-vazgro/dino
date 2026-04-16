"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { useSession, signOut } from "next-auth/react"
import { Button, Card, CardContent, Input, Avatar, Spinner } from "@/components/ui"
import { Navbar } from "@/components/layout/Navbar"
import { trpc } from "@/lib/trpc"
import { getInitials } from "@/lib/utils"
import { User, Mail, Lock, Bell, Heart, LogOut, Save } from "lucide-react"

export default function ProfilePage() {
  const router = useRouter()
  const { data: session, status, update } = useSession()
  const [fullName, setFullName] = useState(session?.user?.name || "")
  const [activeTab, setActiveTab] = useState<"profile" | "favourites">("profile")

  const { data: userData } = trpc.user.me.useQuery()
  const { data: favourites } = trpc.user.getFavourites.useQuery()
  const { data: notifications } = trpc.user.getNotifications.useQuery()

  const updateMutation = trpc.user.update.useMutation({
    onSuccess: async () => {
      await update({ ...session, name: fullName })
    },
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
        <h1 className="font-serif text-3xl font-bold mb-6">My Profile</h1>

        <div className="flex gap-2 mb-6 border-b border-gray-200">
          <button
            onClick={() => setActiveTab("profile")}
            className={`px-4 py-3 font-medium flex items-center gap-2 transition-colors ${
              activeTab === "profile"
                ? "text-primary border-b-2 border-primary"
                : "text-gray-500 hover:text-gray-700"
            }`}
          >
            <User className="w-4 h-4" />
            Profile
          </button>
          <button
            onClick={() => setActiveTab("favourites")}
            className={`px-4 py-3 font-medium flex items-center gap-2 transition-colors ${
              activeTab === "favourites"
                ? "text-primary border-b-2 border-primary"
                : "text-gray-500 hover:text-gray-700"
            }`}
          >
            <Heart className="w-4 h-4" />
            Favourites
          </button>
        </div>

        {activeTab === "profile" && (
          <div className="grid gap-6">
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center gap-6 mb-6">
                  <Avatar size="lg" fallback={getInitials(session?.user?.name || "U")} />
                  <div>
                    <h3 className="font-serif text-xl font-bold">{session?.user?.name}</h3>
                    <p className="text-gray-500">{session?.user?.email}</p>
                  </div>
                </div>

                <div className="space-y-4">
                  <Input
                    label="Full Name"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                  />
                  <Input
                    label="Email"
                    value={session?.user?.email || ""}
                    disabled
                  />
                  <Input
                    label="Role"
                    value={session?.user?.role === "CUSTOMER" ? "Customer" : session?.user?.role}
                    disabled
                  />
                </div>

                <div className="mt-6 flex justify-end">
                  <Button
                    onClick={() => updateMutation.mutate({ fullName })}
                    disabled={updateMutation.isPending}
                  >
                    {updateMutation.isPending ? <Spinner className="w-4 h-4" /> : <Save className="w-4 h-4 mr-2" />}
                    Save Changes
                  </Button>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <h3 className="font-serif text-xl font-bold mb-4">Email Notifications</h3>
                <div className="space-y-3">
                  <label className="flex items-center justify-between">
                    <span>Booking confirmations</span>
                    <input type="checkbox" defaultChecked className="w-5 h-5 text-primary" />
                  </label>
                  <label className="flex items-center justify-between">
                    <span>Booking reminders</span>
                    <input type="checkbox" defaultChecked className="w-5 h-5 text-primary" />
                  </label>
                  <label className="flex items-center justify-between">
                    <span>Restaurant updates</span>
                    <input type="checkbox" className="w-5 h-5 text-primary" />
                  </label>
                  <label className="flex items-center justify-between">
                    <span>Marketing emails</span>
                    <input type="checkbox" className="w-5 h-5 text-primary" />
                  </label>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <h3 className="font-serif text-xl font-bold mb-4">Account Actions</h3>
                <div className="space-y-3">
                  <Button variant="outline" className="w-full justify-start">
                    <Lock className="w-4 h-4 mr-2" />
                    Change Password
                  </Button>
                  <Button
                    variant="destructive"
                    className="w-full justify-start"
                    onClick={() => signOut({ callbackUrl: "/" })}
                  >
                    <LogOut className="w-4 h-4 mr-2" />
                    Logout
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {activeTab === "favourites" && (
          <div>
            {favourites && favourites.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {favourites.map((restaurant) => (
                  <Card key={restaurant.id} className="overflow-hidden hover:shadow-lg transition-shadow">
                    <div className="h-40 bg-gray-200 relative">
                      {restaurant.coverImage ? (
                        <img src={restaurant.coverImage} alt={restaurant.name} className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full bg-gray-300 flex items-center justify-center">
                          <span className="text-gray-400">No image</span>
                        </div>
                      )}
                    </div>
                    <CardContent className="p-4">
                      <h3 className="font-serif font-bold text-lg">{restaurant.name}</h3>
                      <p className="text-gray-500 text-sm">{restaurant.city}</p>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <Heart className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                <h3 className="font-serif text-xl font-bold mb-2">No saved restaurants</h3>
                <p className="text-gray-500 mb-6">Save your favourite restaurants to find them easily later</p>
                <Button onClick={() => router.push("/explore")}>Explore Restaurants</Button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
