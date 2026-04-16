/* eslint-disable @typescript-eslint/no-explicit-any */
import NextAuth from "next-auth"
import Credentials from "next-auth/providers/credentials"
import Google from "next-auth/providers/google"
import bcrypt from "bcryptjs"
import { getSupabaseAdmin, throwDatabaseError } from "./supabase"

async function getUserByEmail(email: string) {
  const supabase = getSupabaseAdmin()
  const { data, error } = await supabase
    .from("users")
    .select("*")
    .eq("email", email.toLowerCase())
    .maybeSingle()

  if (error) {
    throwDatabaseError(error, "Failed to load user")
  }

  return data
}

async function upsertSocialUser(input: {
  email: string
  fullName: string
  avatar?: string | null
}) {
  const supabase = getSupabaseAdmin()
  const existing = await getUserByEmail(input.email)

  if (existing) {
    const payload = {
      fullName: input.fullName || existing.fullName,
      avatar: input.avatar ?? existing.avatar,
      isActive: existing.isActive,
    }

    const { data, error } = await supabase
      .from("users")
      .update(payload)
      .eq("id", existing.id)
      .select("*")
      .single()

    if (error) {
      throwDatabaseError(error, "Failed to update user")
    }

    return data
  }

  const { data, error } = await supabase
    .from("users")
    .insert({
      email: input.email.toLowerCase(),
      fullName: input.fullName,
      avatar: input.avatar ?? null,
      role: "CUSTOMER",
      isActive: true,
    })
    .select("*")
    .single()

  if (error) {
    throwDatabaseError(error, "Failed to create user")
  }

  return data
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [
    Google,
    Credentials({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          return null
        }

        const user = await getUserByEmail(credentials.email as string)

        // Use constant-time comparison even when user doesn't exist
        // to prevent timing-based user enumeration.
        const dummyHash =
          "$2a$12$C6UzMDM.H6dfI/f/IKcEeO5WryT7p59uN4v1PzYdM2nAztC7q0XnK"
        const hashToCompare = user?.passwordHash ?? dummyHash

        const isValid = await bcrypt.compare(
          credentials.password as string,
          hashToCompare
        )

        if (!user || !user.passwordHash || !isValid || !user.isActive) {
          return null
        }

        return {
          id: user.id,
          email: user.email,
          name: user.fullName,
          image: user.avatar,
          role: user.role,
        }
      },
    }),
  ],
  callbacks: {
    async signIn({ user, account }) {
      if (account?.provider === "google") {
        if (!user.email) return false

        const dbUser = await upsertSocialUser({
          email: user.email,
          fullName: user.name?.trim() || user.email.split("@")[0],
          avatar: user.image,
        })

        if (!dbUser.isActive) {
          return false
        }

        ;(user as any).id = dbUser.id
        ;(user as any).role = dbUser.role
        user.name = dbUser.fullName
        user.image = dbUser.avatar
      }

      return true
    },
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id || ""
        token.role = (user as any).role || "CUSTOMER"
      }

      if ((!token.id || !token.role) && token.email) {
        const dbUser = await getUserByEmail(token.email)
        if (dbUser) {
          token.id = dbUser.id
          token.role = dbUser.role
          token.name = dbUser.fullName
          token.picture = dbUser.avatar ?? token.picture
        }
      }

      return token
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string
        session.user.role = token.role as string
      }
      return session
    },
  },
  pages: {
    signIn: "/login",
  },
  session: {
    strategy: "jwt",
  },
})
