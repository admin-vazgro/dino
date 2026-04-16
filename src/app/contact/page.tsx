"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { ChefHat, Loader2 } from "lucide-react"
import { Button, Card, Input, Textarea } from "@/components/ui"
import { trpc } from "@/lib/trpc"

const PASSWORD_HINT = "Min 8 chars · uppercase · lowercase · number"

export default function ContactPage() {
  const router = useRouter()
  const [fullName, setFullName] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [restaurantName, setRestaurantName] = useState("")
  const [phone, setPhone] = useState("")
  const [city, setCity] = useState("")
  const [note, setNote] = useState("")
  const [error, setError] = useState("")
  const [submitted, setSubmitted] = useState(false)

  const applyMutation = trpc.auth.applyRestaurantAccount.useMutation({
    onSuccess: () => {
      setSubmitted(true)
      setError("")
    },
    onError: (mutationError) => {
      setError(mutationError.message)
      setSubmitted(false)
    },
  })

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault()
    setError("")

    applyMutation.mutate({
      fullName,
      email,
      password,
      restaurantName,
      phone,
      city,
      note: note || undefined,
    })
  }

  return (
    <div className="min-h-screen bg-gray-50 px-4 py-12">
      <div className="mx-auto max-w-2xl">
        <Card className="p-8 sm:p-10">
          <div className="mb-8 text-center">
            <Link href="/" className="inline-flex items-center gap-2">
              <ChefHat className="h-9 w-9 text-primary" />
              <span className="text-xl font-bold text-gray-900">TableMate</span>
            </Link>
            <h1 className="mt-6 text-2xl font-bold text-gray-900">
              Apply for a restaurant account
            </h1>
            <p className="mt-2 text-sm text-gray-500">
              Submit your details and an admin will review your request before activating the account.
            </p>
          </div>

          {submitted ? (
            <div className="space-y-6 text-center">
              <div className="rounded-2xl border border-green-200 bg-green-50 px-4 py-5 text-sm text-green-700">
                Your application was submitted. Once approved, you can sign in with the email and password you just created.
              </div>
              <Button onClick={() => router.push("/login")} className="w-full">
                Go to sign in
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="rounded-xl border border-red-100 bg-red-50 p-3 text-sm text-red-600">
                  {error}
                </div>
              )}

              <Input
                label="Full name"
                type="text"
                placeholder="Jane Smith"
                value={fullName}
                onChange={(event) => setFullName(event.target.value)}
                required
              />

              <Input
                label="Email"
                type="email"
                placeholder="you@restaurant.com"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
              />

              <Input
                label="Password"
                type="password"
                placeholder="Create a password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
              />
              <p className="text-xs text-gray-400">{PASSWORD_HINT}</p>

              <Input
                label="Restaurant name"
                type="text"
                placeholder="The Grand Table"
                value={restaurantName}
                onChange={(event) => setRestaurantName(event.target.value)}
                required
              />

              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="Phone"
                  type="text"
                  placeholder="+44 20 7946 0301"
                  value={phone}
                  onChange={(event) => setPhone(event.target.value)}
                  required
                />

                <Input
                  label="City"
                  type="text"
                  placeholder="London"
                  value={city}
                  onChange={(event) => setCity(event.target.value)}
                  required
                />
              </div>

              <Textarea
                label="Anything else we should know?"
                placeholder="Tell us about your venue or why you need access."
                value={note}
                onChange={(event) => setNote(event.target.value)}
              />

              <Button type="submit" className="mt-2 w-full" disabled={applyMutation.isPending}>
                {applyMutation.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  "Submit application"
                )}
              </Button>
            </form>
          )}

          <p className="mt-6 text-center text-sm text-gray-500">
            Looking for a customer account instead?{" "}
            <Link href="/register" className="font-medium text-primary hover:underline">
              Create a customer account
            </Link>
          </p>
        </Card>
      </div>
    </div>
  )
}
