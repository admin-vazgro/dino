"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Button, Input, Card } from "@/components/ui"
import { ChefHat, Mail, Lock, User, Loader2, Eye, EyeOff } from "lucide-react"
import { trpc } from "@/lib/trpc"

const PASSWORD_HINT = "Min 8 chars · uppercase · lowercase · number"

export default function RegisterPage() {
  const router = useRouter()
  const [fullName, setFullName] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState("")

  const registerMutation = trpc.auth.register.useMutation({
    onSuccess: () => router.push("/login?registered=true"),
    onError: (err) => setError(err.message),
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    registerMutation.mutate({ fullName, email, password, role: "CUSTOMER" })
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 py-12 px-4">
      <Card className="w-full max-w-md p-8">
        <div className="text-center mb-8">
          <Link href="/" className="inline-flex items-center gap-2">
            <ChefHat className="w-9 h-9 text-primary" />
            <span className="font-bold text-xl text-gray-900">TableMate</span>
          </Link>
          <h1 className="text-2xl font-bold mt-6 mb-1 text-gray-900">Create your account</h1>
          <p className="text-sm text-gray-500">Discover and book amazing restaurants</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="p-3 bg-red-50 text-red-600 text-sm rounded-xl border border-red-100">
              {error}
            </div>
          )}

          <Input
            label="Full name"
            type="text"
            placeholder="Jane Smith"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            required
          />

          <Input
            label="Email"
            type="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <div className="space-y-1">
            <div className="relative">
              <Input
                label="Password"
                type={showPassword ? "text" : "password"}
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-8 text-gray-400 hover:text-gray-600"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            <p className="text-xs text-gray-400">{PASSWORD_HINT}</p>
          </div>

          <Button type="submit" className="w-full mt-2" disabled={registerMutation.isPending}>
            {registerMutation.isPending ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              "Create account"
            )}
          </Button>
        </form>

        <p className="text-center text-sm text-gray-500 mt-6">
          Already have an account?{" "}
          <Link href="/login" className="text-primary font-medium hover:underline">
            Sign in
          </Link>
        </p>

        <div className="mt-6 pt-5 border-t border-gray-100 text-center">
          <p className="text-xs text-gray-400">
            Restaurant owner?{" "}
            <Link href="/contact" className="text-primary hover:underline">
              Apply for a rep account
            </Link>
          </p>
        </div>
      </Card>
    </div>
  )
}
