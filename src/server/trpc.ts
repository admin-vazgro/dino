/* eslint-disable @typescript-eslint/no-explicit-any */
import { initTRPC, TRPCError } from "@trpc/server"
import superjson from "superjson"
import { getToken } from "next-auth/jwt"
import { getSupabaseAdmin } from "@/server/supabase"

export const createTRPCContext = async (opts: { req: Request }) => {
  // getToken reads the JWT directly from request cookies — works with plain
  // Request objects and avoids the Next.js 16 dynamic-API restrictions that
  // break auth() when called without a NextRequest.
  const token = await getToken({
    req: opts.req as any,
    secret: process.env.AUTH_SECRET ?? process.env.NEXTAUTH_SECRET ?? "",
  })

  const session = token
    ? {
        user: {
          id:    token.id    as string,
          email: token.email as string,
          name:  token.name  as string,
          role:  (token.role as string) ?? "CUSTOMER",
        },
        expires: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
      }
    : null

  return { supabase: getSupabaseAdmin(), session, req: opts.req }
}

const t = initTRPC.context<typeof createTRPCContext>().create({
  transformer: superjson,
})

export const router = t.router
export const publicProcedure = t.procedure

export const protectedProcedure = t.procedure.use(({ ctx, next }) => {
  if (!ctx.session || !ctx.session.user) {
    throw new TRPCError({ code: "UNAUTHORIZED", message: "Not authenticated" })
  }
  return next({
    ctx: {
      ...ctx,
      session: { ...ctx.session, user: ctx.session.user },
    },
  })
})

export const repProcedure = protectedProcedure.use(({ ctx, next }) => {
  if (ctx.session.user.role !== "HOTEL_REP") {
    throw new TRPCError({ code: "FORBIDDEN", message: "Restaurant access required" })
  }
  return next({ ctx })
})

export const adminProcedure = protectedProcedure.use(({ ctx, next }) => {
  if (ctx.session.user.role !== "ADMIN") {
    throw new TRPCError({ code: "FORBIDDEN", message: "Admin access required" })
  }
  return next({ ctx })
})
