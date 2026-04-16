import { clsx } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: (string | undefined | null | false)[]) {
  return twMerge(clsx(inputs))
}

export function formatDate(date: string | Date) {
  return new Date(date).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  })
}

export function formatTime(time: string) {
  return time
}

export function formatPrice(price: number) {
  return new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency: "GBP",
  }).format(price)
}

export function getInitials(name: string) {
  return name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2)
}

export function getDistanceFromLatLon(lat1: number, lon1: number, lat2: number, lon2: number) {
  const R = 6371
  const dLat = toRad(lat2 - lat1)
  const dLon = toRad(lon2 - lon1)
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2)
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  return R * c
}

function toRad(deg: number) {
  return deg * (Math.PI / 180)
}

export const ALLERGENS = [
  "Gluten",
  "Dairy",
  "Eggs",
  "Fish",
  "Peanuts",
  "Nuts",
  "Soya",
  "Shellfish",
  "Celery",
  "Mustard",
  "Sesame",
  "Sulphites",
  "Lupin",
  "Molluscs",
]

export const PRICE_RANGES = [
  { value: "LOW", label: "£", description: "Budget-friendly" },
  { value: "MEDIUM", label: "££", description: "Mid-range" },
  { value: "HIGH", label: "£££", description: "Fine dining" },
]

export const CUISINE_TAGS = [
  "British",
  "Italian",
  "French",
  "Chinese",
  "Indian",
  "Japanese",
  "Thai",
  "Mexican",
  "American",
  "Mediterranean",
  "Seafood",
  "Steakhouse",
  "Vegetarian",
  "Vegan",
  "Modern European",
]

export const OCCASION_TAGS = [
  { value: "Date Night", label: "Date Night", icon: "💕" },
  { value: "Family", label: "Family", icon: "👨‍👩‍👧‍👦" },
  { value: "Business", label: "Business", icon: "💼" },
  { value: "Group", label: "Group", icon: "👥" },
  { value: "Vegan Friendly", label: "Vegan Friendly", icon: "🥗" },
]
