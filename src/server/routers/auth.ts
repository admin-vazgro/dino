import { router, publicProcedure } from "@/server/trpc"
import { z } from "zod"
import bcrypt from "bcryptjs"
import { TRPCError } from "@trpc/server"
import { checkRateLimit } from "@/lib/rateLimit"
import { throwDatabaseError } from "@/server/supabase"

const passwordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .max(128, "Password too long")
  .refine((p) => /[A-Z]/.test(p), "Must contain an uppercase letter")
  .refine((p) => /[a-z]/.test(p), "Must contain a lowercase letter")
  .refine((p) => /[0-9]/.test(p), "Must contain a number")

function getClientIp(req: Request): string {
  return (
    req.headers.get("x-forwarded-for")?.split(",")[0].trim() ||
    req.headers.get("x-real-ip") ||
    "unknown"
  )
}

export const authRouter = router({
  register: publicProcedure
    .input(
      z.object({
        email: z.string().email().max(254).toLowerCase(),
        password: passwordSchema,
        fullName: z.string().min(2).max(100).trim(),
        role: z.literal("CUSTOMER"),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const ip = getClientIp(ctx.req)

      if (!checkRateLimit(`register:${ip}`, 10, 60 * 60 * 1000)) {
        throw new TRPCError({
          code: "TOO_MANY_REQUESTS",
          message: "Too many registration attempts. Please try again later.",
        })
      }

      const { data: existing, error: existingError } = await ctx.supabase
        .from("users")
        .select("id")
        .eq("email", input.email)
        .maybeSingle()

      if (existingError) {
        throwDatabaseError(existingError, "Failed to check existing account")
      }

      if (existing) {
        throw new TRPCError({
          code: "CONFLICT",
          message: "Email already registered",
        })
      }

      const passwordHash = await bcrypt.hash(input.password, 12)

      const { data: user, error: createError } = await ctx.supabase
        .from("users")
        .insert({
          email: input.email,
          passwordHash,
          fullName: input.fullName,
          role: input.role,
        })
        .select("id, email, role")
        .single()

      if (createError) {
        throwDatabaseError(createError, "Failed to create account")
      }

      return user
    }),

  applyRestaurantAccount: publicProcedure
    .input(
      z.object({
        email: z.string().email().max(254).toLowerCase(),
        password: passwordSchema,
        fullName: z.string().min(2).max(100).trim(),
        restaurantName: z.string().min(2).max(120).trim(),
        phone: z.string().min(7).max(30).trim(),
        city: z.string().min(2).max(80).trim(),
        note: z.string().max(500).trim().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const ip = getClientIp(ctx.req)

      if (!checkRateLimit(`rep-apply:${ip}`, 5, 60 * 60 * 1000)) {
        throw new TRPCError({
          code: "TOO_MANY_REQUESTS",
          message: "Too many applications submitted. Please try again later.",
        })
      }

      const { data: existing, error: existingError } = await ctx.supabase
        .from("users")
        .select("id")
        .eq("email", input.email)
        .maybeSingle()

      if (existingError) {
        throwDatabaseError(existingError, "Failed to check existing account")
      }

      if (existing) {
        throw new TRPCError({
          code: "CONFLICT",
          message: "Email already registered",
        })
      }

      const passwordHash = await bcrypt.hash(input.password, 12)

      const { data: user, error: createError } = await ctx.supabase
        .from("users")
        .insert({
          email: input.email,
          passwordHash,
          fullName: input.fullName,
          role: "HOTEL_REP",
          isActive: false,
        })
        .select("id, email, role, isActive")
        .single()

      if (createError) {
        throwDatabaseError(createError, "Failed to submit application")
      }

      const applicationSummary = [
        `Restaurant: ${input.restaurantName}`,
        `Applicant: ${input.fullName}`,
        `Phone: ${input.phone}`,
        `City: ${input.city}`,
        input.note ? `Note: ${input.note}` : null,
      ]
        .filter(Boolean)
        .join(" · ")

      const { data: admins, error: adminError } = await ctx.supabase
        .from("users")
        .select("id")
        .eq("role", "ADMIN")
        .eq("isActive", true)

      if (adminError) {
        throwDatabaseError(adminError, "Failed to notify admins")
      }

      if ((admins ?? []).length > 0) {
        const { error: notificationError } = await ctx.supabase
          .from("notifications")
          .insert(
            admins!.map((admin) => ({
              userId: admin.id,
              title: "New restaurant account application",
              body: applicationSummary,
            }))
          )

        if (notificationError) {
          throwDatabaseError(notificationError, "Failed to notify admins")
        }
      }

      return {
        success: true,
        email: user.email,
      }
    }),

  resetPassword: publicProcedure
    .input(z.object({ email: z.string().email().max(254).toLowerCase() }))
    .mutation(async ({ ctx, input }) => {
      const ip = getClientIp(ctx.req)

      if (!checkRateLimit(`reset:${ip}`, 5, 15 * 60 * 1000)) {
        throw new TRPCError({
          code: "TOO_MANY_REQUESTS",
          message: "Too many reset attempts. Please try again later.",
        })
      }

      const { data: user, error } = await ctx.supabase
        .from("users")
        .select("id, email")
        .eq("email", input.email)
        .maybeSingle()

      if (error) {
        throwDatabaseError(error, "Failed to load account")
      }

      if (!user) {
        return { success: true }
      }

      const token = crypto.randomUUID()
      const expiry = new Date(Date.now() + 3_600_000).toISOString()

      const { error: updateError } = await ctx.supabase
        .from("users")
        .update({
          passwordResetToken: token,
          passwordResetExpiry: expiry,
        })
        .eq("id", user.id)

      if (updateError) {
        throwDatabaseError(updateError, "Failed to start password reset")
      }

      console.info(`[password-reset] token for ${user.email} — send via email, do not expose`)
      return { success: true }
    }),

  confirmResetPassword: publicProcedure
    .input(
      z.object({
        token: z.string().uuid(),
        newPassword: passwordSchema,
      })
    )
    .mutation(async ({ ctx, input }) => {
      const ip = getClientIp(ctx.req)

      if (!checkRateLimit(`confirm-reset:${ip}`, 10, 60 * 60 * 1000)) {
        throw new TRPCError({
          code: "TOO_MANY_REQUESTS",
          message: "Too many attempts. Please try again later.",
        })
      }

      const nowIso = new Date().toISOString()
      const { data: users, error } = await ctx.supabase
        .from("users")
        .select("id")
        .eq("passwordResetToken", input.token)
        .gt("passwordResetExpiry", nowIso)
        .limit(1)

      if (error) {
        throwDatabaseError(error, "Failed to validate reset token")
      }

      const user = users?.[0]
      if (!user) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Invalid or expired reset token",
        })
      }

      const passwordHash = await bcrypt.hash(input.newPassword, 12)
      const { error: updateError } = await ctx.supabase
        .from("users")
        .update({
          passwordHash,
          passwordResetToken: null,
          passwordResetExpiry: null,
        })
        .eq("id", user.id)

      if (updateError) {
        throwDatabaseError(updateError, "Failed to reset password")
      }

      return { success: true }
    }),
})
