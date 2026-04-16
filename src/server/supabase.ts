/* eslint-disable @typescript-eslint/no-explicit-any */
import { TRPCError } from "@trpc/server"
import {
  createClient,
  type PostgrestError,
  type SupabaseClient,
} from "@supabase/supabase-js"

let supabaseAdmin: SupabaseClient<any> | undefined

function requireEnv(name: string): string {
  const value = process.env[name]
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`)
  }
  return value
}

export function getSupabaseAdmin(): SupabaseClient<any> {
  if (!supabaseAdmin) {
    supabaseAdmin = createClient(
      requireEnv("NEXT_PUBLIC_SUPABASE_URL"),
      requireEnv("SUPABASE_SERVICE_ROLE_KEY"),
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
        },
      }
    )
  }

  return supabaseAdmin
}

export function throwDatabaseError(
  error: PostgrestError,
  message = "Database request failed"
): never {
  console.error("[supabase]", error)
  throw new TRPCError({
    code: "INTERNAL_SERVER_ERROR",
    message,
  })
}

export function ensureFound<T>(
  value: T | null | undefined,
  message = "Record not found"
): T {
  if (value == null) {
    throw new TRPCError({ code: "NOT_FOUND", message })
  }

  return value
}

export function uniqueStrings(values: Array<string | null | undefined>): string[] {
  return [...new Set(values.filter((value): value is string => Boolean(value)))]
}

export function safeParseStringArray(value: string | null | undefined): string[] {
  if (!value) return []

  try {
    const parsed = JSON.parse(value)
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === "string") : []
  } catch {
    return []
  }
}
