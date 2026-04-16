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

async function clearTable(table: string) {
  const { error } = await supabase.from(table).delete().not("id", "is", null)
  if (error) {
    throw error
  }
}

async function main() {
  console.log("Seeding Supabase...")

  for (const table of [
    "favourite_restaurants",
    "reviews",
    "bookings",
    "notifications",
    "menu_items",
    "menu_categories",
    "restaurant_tables",
    "table_maps",
    "restaurant_images",
    "restaurants",
    "users",
  ]) {
    await clearTable(table)
  }

  const password123Hash = await bcrypt.hash("Password123!", 12)
  const adminHash = await bcrypt.hash("admin@123", 12)

  const { data: users, error: usersError } = await supabase
    .from("users")
    .insert([
      {
        email: "rep@tablemate.com",
        passwordHash: password123Hash,
        fullName: "James Harrison",
        role: "HOTEL_REP",
      },
      {
        email: "admin@tablemate.com",
        passwordHash: adminHash,
        fullName: "Sarah Chen",
        role: "ADMIN",
      },
      {
        email: "alice@example.com",
        passwordHash: password123Hash,
        fullName: "Alice Thompson",
        role: "CUSTOMER",
      },
      {
        email: "bob@example.com",
        passwordHash: password123Hash,
        fullName: "Bob Patel",
        role: "CUSTOMER",
      },
      {
        email: "claire@example.com",
        passwordHash: password123Hash,
        fullName: "Claire Dubois",
        role: "CUSTOMER",
      },
    ])
    .select("*")

  if (usersError || !users) {
    throw usersError ?? new Error("Failed to seed users")
  }

  const userByEmail = new Map(users.map((user) => [user.email, user]))
  const repUser = userByEmail.get("rep@tablemate.com")
  const alice = userByEmail.get("alice@example.com")
  const bob = userByEmail.get("bob@example.com")
  const claire = userByEmail.get("claire@example.com")

  if (!repUser || !alice || !bob || !claire) {
    throw new Error("Missing seeded users")
  }

  const { data: restaurant, error: restaurantError } = await supabase
    .from("restaurants")
    .insert({
      ownerId: repUser.id,
      name: "The Grand Table",
      description:
        "An award-winning fine dining destination in the heart of London, offering seasonal British cuisine in a polished dining room.",
      address: "45 King Street",
      city: "London",
      postcode: "W1K 4HR",
      latitude: 51.5126,
      longitude: -0.1445,
      phone: "+44 20 7946 0301",
      email: "reservations@thegrandtable.co.uk",
      website: "https://thegrandtable.co.uk",
      priceRange: "HIGH",
      cuisineTags: JSON.stringify(["British", "Modern European", "Seafood"]),
      occasionTags: JSON.stringify(["Date Night", "Business", "Group"]),
      coverImage:
        "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=1200&q=80",
      isVerified: true,
      isActive: true,
      averageRating: 4.8,
    })
    .select("*")
    .single()

  if (restaurantError || !restaurant) {
    throw restaurantError ?? new Error("Failed to seed restaurant")
  }

  await supabase.from("restaurant_images").insert([
    {
      restaurantId: restaurant.id,
      imageUrl:
        "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=1200&q=80",
      displayOrder: 0,
    },
    {
      restaurantId: restaurant.id,
      imageUrl:
        "https://images.unsplash.com/photo-1559339352-11d035aa65de?auto=format&fit=crop&w=1200&q=80",
      displayOrder: 1,
    },
  ])

  const { data: tables, error: tablesError } = await supabase
    .from("restaurant_tables")
    .insert([
      { restaurantId: restaurant.id, tableNumber: "T1", capacity: 2, positionX: 60, positionY: 80 },
      { restaurantId: restaurant.id, tableNumber: "T2", capacity: 2, positionX: 160, positionY: 80 },
      { restaurantId: restaurant.id, tableNumber: "T3", capacity: 4, positionX: 260, positionY: 80 },
      { restaurantId: restaurant.id, tableNumber: "T4", capacity: 4, positionX: 60, positionY: 180 },
      { restaurantId: restaurant.id, tableNumber: "T5", capacity: 6, positionX: 180, positionY: 180 },
      { restaurantId: restaurant.id, tableNumber: "T6", capacity: 8, positionX: 320, positionY: 180 },
    ])
    .select("*")

  if (tablesError || !tables) {
    throw tablesError ?? new Error("Failed to seed tables")
  }

  const tableByNumber = new Map(tables.map((table) => [table.tableNumber, table]))

  const { data: categories, error: categoriesError } = await supabase
    .from("menu_categories")
    .insert([
      { restaurantId: restaurant.id, name: "Starters", displayOrder: 0 },
      { restaurantId: restaurant.id, name: "Mains", displayOrder: 1 },
      { restaurantId: restaurant.id, name: "Desserts", displayOrder: 2 },
    ])
    .select("*")

  if (categoriesError || !categories) {
    throw categoriesError ?? new Error("Failed to seed categories")
  }

  const categoryByName = new Map(categories.map((category) => [category.name, category]))

  await supabase.from("menu_items").insert([
    {
      categoryId: categoryByName.get("Starters")!.id,
      restaurantId: restaurant.id,
      name: "Native Lobster Bisque",
      description: "Creamy shellfish bisque with tarragon oil.",
      price: 16,
      allergens: JSON.stringify(["Shellfish", "Dairy"]),
    },
    {
      categoryId: categoryByName.get("Starters")!.id,
      restaurantId: restaurant.id,
      name: "Burrata with Heritage Tomatoes",
      description: "Slow-roasted tomatoes, basil oil, and sea salt.",
      price: 14,
      allergens: JSON.stringify(["Dairy"]),
    },
    {
      categoryId: categoryByName.get("Mains")!.id,
      restaurantId: restaurant.id,
      name: "Beef Wellington",
      description: "Tenderloin wrapped in mushroom duxelles and pastry.",
      price: 38,
      allergens: JSON.stringify(["Gluten"]),
    },
    {
      categoryId: categoryByName.get("Mains")!.id,
      restaurantId: restaurant.id,
      name: "Pan Seared Sea Bass",
      description: "Fennel, capers, and brown butter sauce.",
      price: 32,
      allergens: JSON.stringify(["Fish"]),
    },
    {
      categoryId: categoryByName.get("Desserts")!.id,
      restaurantId: restaurant.id,
      name: "Valrhona Chocolate Tart",
      description: "Dark chocolate ganache with clotted cream.",
      price: 12,
      allergens: JSON.stringify(["Dairy", "Gluten"]),
    },
  ])

  const { data: bookings, error: bookingsError } = await supabase
    .from("bookings")
    .insert([
      {
        customerId: alice.id,
        restaurantId: restaurant.id,
        tableId: tableByNumber.get("T1")!.id,
        bookingDate: "2026-04-20",
        bookingTime: "19:00",
        guestCount: 2,
        allergensDeclared: JSON.stringify(["Shellfish"]),
        status: "CONFIRMED",
      },
      {
        customerId: bob.id,
        restaurantId: restaurant.id,
        tableId: tableByNumber.get("T3")!.id,
        bookingDate: "2026-04-22",
        bookingTime: "20:00",
        guestCount: 4,
        specialRequests: "Window seat if available",
        allergensDeclared: JSON.stringify([]),
        status: "PENDING",
      },
      {
        customerId: claire.id,
        restaurantId: restaurant.id,
        tableId: tableByNumber.get("T4")!.id,
        bookingDate: "2026-04-10",
        bookingTime: "18:30",
        guestCount: 4,
        allergensDeclared: JSON.stringify(["Dairy"]),
        status: "COMPLETED",
      },
    ])
    .select("*")

  if (bookingsError || !bookings) {
    throw bookingsError ?? new Error("Failed to seed bookings")
  }

  await supabase.from("reviews").insert([
    {
      customerId: claire.id,
      restaurantId: restaurant.id,
      rating: 5,
      comment: "Exceptional service and beautifully plated food.",
    },
    {
      customerId: alice.id,
      restaurantId: restaurant.id,
      rating: 4,
      comment: "Great room and excellent fish course.",
    },
  ])

  await supabase.from("notifications").insert([
    {
      userId: repUser.id,
      title: "New Booking",
      body: "Alice Thompson booked a table for 2 guests.",
    },
    {
      userId: alice.id,
      title: "Booking Confirmed",
      body: "Your booking at The Grand Table has been confirmed.",
    },
  ])

  await supabase.from("favourite_restaurants").insert([
    { userId: alice.id, restaurantId: restaurant.id },
    { userId: bob.id, restaurantId: restaurant.id },
  ])

  console.log("Supabase seed complete.")
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
