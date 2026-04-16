import bcrypt from "bcryptjs"
import { createClient } from "@supabase/supabase-js"
import { loadEnvConfig } from "@next/env"

loadEnvConfig(process.cwd())

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

if (!supabaseUrl || !serviceRoleKey) {
  throw new Error("Missing Supabase environment variables")
}

const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
})

async function main() {
  const hash = await bcrypt.hash("admin@123", 10)
  const { error } = await supabase
    .from("users")
    .update({ passwordHash: hash })
    .eq("email", "admin@tablemate.com")

  if (error) {
    throw error
  }

  console.log("Admin password updated!")
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
