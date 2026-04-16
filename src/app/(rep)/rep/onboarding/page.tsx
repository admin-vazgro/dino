"use client"

import { useEffect } from "react"
import type { ReactNode } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useSession } from "next-auth/react"
import { Button, Card, CardContent, Badge, Spinner } from "@/components/ui"
import { Navbar } from "@/components/layout/Navbar"
import { trpc } from "@/lib/trpc"
import { ArrowRight, CheckCircle2, Circle, ExternalLink, Store, UtensilsCrossed, Table2 } from "lucide-react"

export default function RepOnboardingPage() {
  const router = useRouter()
  const { data: session, status } = useSession()

  const { data: myRestaurant, isLoading: loadingRestaurant } = trpc.restaurant.getMyRestaurant.useQuery()
  const { data: categories } = trpc.menu.getCategories.useQuery(
    { restaurantId: myRestaurant?.id || "" },
    { enabled: !!myRestaurant }
  )
  const { data: tables } = trpc.table.list.useQuery(
    { restaurantId: myRestaurant?.id || "" },
    { enabled: !!myRestaurant }
  )

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/login")
    } else if (status === "authenticated" && session?.user?.role !== "HOTEL_REP") {
      router.push("/home")
    }
  }, [status, session, router])

  useEffect(() => {
    if (!loadingRestaurant && myRestaurant?.isVerified) {
      router.push("/rep")
    }
  }, [loadingRestaurant, myRestaurant, router])

  if (status === "loading" || loadingRestaurant) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Spinner className="w-8 h-8" />
      </div>
    )
  }

  const hasRestaurant = Boolean(myRestaurant)
  const menuItemCount = categories?.reduce((count, category) => count + category.items.length, 0) ?? 0
  const hasMenu = menuItemCount > 0
  const tableCount = tables?.length ?? 0
  const hasTables = tableCount > 0

  const nextStepHref = !hasRestaurant ? "/rep/restaurant" : !hasMenu ? "/rep/menu" : !hasTables ? "/rep/tables" : "/rep/restaurant"
  const nextStepLabel = !hasRestaurant ? "Add restaurant details" : !hasMenu ? "Add your menu" : !hasTables ? "Add your tables" : "Review restaurant details"

  return (
    <div className="min-h-screen bg-cream">
      <Navbar />

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <Badge variant="warning">Restaurant onboarding</Badge>
            <h1 className="mt-4 font-serif text-3xl font-bold">Finish your setup and submit for review</h1>
            <p className="mt-2 max-w-2xl text-gray-600">
              Complete the restaurant details, menu, and table setup. Once everything is added, your listing stays in the verification queue until an admin approves it.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            {myRestaurant && (
              <Link href={`/restaurants/${myRestaurant.id}`} target="_blank" rel="noreferrer">
                <Button variant="outline">
                  Preview Listing
                  <ExternalLink className="ml-2 h-4 w-4" />
                </Button>
              </Link>
            )}
            <Link href={nextStepHref}>
              <Button>
                {nextStepLabel}
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>

        <div className="mb-6 grid gap-4 md:grid-cols-3">
          <StepCard
            icon={<Store className="h-5 w-5" />}
            title="Restaurant profile"
            description={hasRestaurant ? myRestaurant?.name ?? "Restaurant added" : "Add name, location, contact info, cover image, and tags."}
            complete={hasRestaurant}
            href="/rep/restaurant"
            actionLabel={hasRestaurant ? "Edit details" : "Start step"}
          />
          <StepCard
            icon={<UtensilsCrossed className="h-5 w-5" />}
            title="Menu"
            description={hasMenu ? `${menuItemCount} menu item${menuItemCount === 1 ? "" : "s"} added` : "Create categories and add at least one menu item."}
            complete={hasMenu}
            href="/rep/menu"
            actionLabel={hasMenu ? "Edit menu" : "Add menu"}
          />
          <StepCard
            icon={<Table2 className="h-5 w-5" />}
            title="Tables"
            description={hasTables ? `${tableCount} table${tableCount === 1 ? "" : "s"} configured` : "Add tables so guests can book real seating."}
            complete={hasTables}
            href="/rep/tables"
            actionLabel={hasTables ? "Edit tables" : "Add tables"}
          />
        </div>

        <Card>
          <CardContent className="p-6">
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <div>
                <h2 className="font-serif text-2xl font-bold">Verification status</h2>
                <p className="mt-1 text-sm text-gray-600">
                  {hasRestaurant
                    ? "Your restaurant will be reviewed by an admin after submission. You can keep editing details while it is pending."
                    : "Create your restaurant profile first so it can enter the verification queue."}
                </p>
              </div>
              <Badge variant={hasRestaurant ? "warning" : "secondary"}>
                {hasRestaurant ? "Pending admin review" : "Profile not submitted"}
              </Badge>
            </div>

            <div className="mt-6 space-y-4">
              <ChecklistItem
                complete={hasRestaurant}
                label="Restaurant details added"
              />
              <ChecklistItem
                complete={hasMenu}
                label="At least one menu item added"
              />
              <ChecklistItem
                complete={hasTables}
                label="At least one table added"
              />
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

function StepCard({
  icon,
  title,
  description,
  complete,
  href,
  actionLabel,
}: {
  icon: ReactNode
  title: string
  description: string
  complete: boolean
  href: string
  actionLabel: string
}) {
  return (
    <Card className="h-full">
      <CardContent className="flex h-full flex-col p-6">
        <div className="flex items-center justify-between">
          <div className="flex h-11 w-11 items-center justify-center rounded-full bg-primary/10 text-primary">
            {icon}
          </div>
          <Badge variant={complete ? "success" : "secondary"}>
            {complete ? "Complete" : "Pending"}
          </Badge>
        </div>

        <h2 className="mt-4 font-serif text-xl font-bold">{title}</h2>
        <p className="mt-2 flex-1 text-sm text-gray-600">{description}</p>

        <Link href={href} className="mt-6">
          <Button variant={complete ? "outline" : "primary"} className="w-full">
            {actionLabel}
          </Button>
        </Link>
      </CardContent>
    </Card>
  )
}

function ChecklistItem({ complete, label }: { complete: boolean; label: string }) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-gray-100 bg-gray-50 px-4 py-3">
      {complete ? (
        <CheckCircle2 className="h-5 w-5 text-green-600" />
      ) : (
        <Circle className="h-5 w-5 text-gray-400" />
      )}
      <span className="text-sm font-medium text-gray-700">{label}</span>
    </div>
  )
}
