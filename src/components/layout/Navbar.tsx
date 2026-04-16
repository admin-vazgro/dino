"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { Bricolage_Grotesque, Manrope } from "next/font/google"
import { usePathname } from "next/navigation"
import { signOut, useSession } from "next-auth/react"
import { Bell, ChevronDown, LogOut, Menu, Settings, User, X } from "lucide-react"
import { cn, getInitials } from "@/lib/utils"
import { trpc } from "@/lib/trpc"

const bricolage = Bricolage_Grotesque({
  subsets: ["latin"],
  weight: ["500"],
  variable: "--font-bricolage",
})

const manrope = Manrope({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-manrope",
})

export function Navbar() {
  const { data: session } = useSession()
  const pathname = usePathname()
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const [notifOpen, setNotifOpen] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)
  const notifRef = useRef<HTMLDivElement>(null)

  const { data: notifications, refetch: refetchNotifs } = trpc.user.getNotifications.useQuery(
    undefined,
    { enabled: !!session }
  )
  const markRead = trpc.user.markNotificationRead.useMutation({
    onSuccess: () => refetchNotifs(),
  })

  const unreadCount = notifications?.filter((n) => !n.isRead).length || 0

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setDropdownOpen(false)
      }
      if (notifRef.current && !notifRef.current.contains(event.target as Node)) {
        setNotifOpen(false)
      }
    }
    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [])

  const isRep   = session?.user?.role === "HOTEL_REP"
  const isAdmin = session?.user?.role === "ADMIN"

  const navLinks = session
    ? isAdmin
      ? [{ href: "/admin", label: "Admin" }]
      : isRep
        ? [
            { href: "/rep",            label: "Dashboard"  },
            { href: "/rep/restaurant", label: "Restaurant" },
            { href: "/rep/bookings",   label: "Bookings"   },
          ]
        : [
            { href: "/home",     label: "Home"        },
            { href: "/explore",  label: "Explore"     },
            { href: "/bookings", label: "My Bookings" },
          ]
    : []

  const initials = getInitials(session?.user?.name || "User")

  const notificationDropdown = (
    <div className="absolute right-0 top-full z-50 mt-3 w-80 overflow-y-auto rounded-3xl border border-gray-100 bg-white shadow-[0_24px_50px_rgba(0,0,0,0.12)] max-h-96">
      <div className="flex items-center justify-between border-b border-gray-100 px-4 py-3">
        <h3 className="text-sm font-semibold text-gray-900">Notifications</h3>
        <span className="text-xs text-gray-500">{unreadCount} unread</span>
      </div>
      {notifications && notifications.length > 0 ? (
        <div className="divide-y divide-gray-100">
          {notifications.slice(0, 10).map((notification) => (
            <button
              key={notification.id}
              type="button"
              className={cn(
                "block w-full px-4 py-3 text-left transition-colors hover:bg-gray-50",
                !notification.isRead && "bg-primary/5"
              )}
              onClick={() => {
                if (!notification.isRead) markRead.mutate({ id: notification.id })
              }}
            >
              <p className="text-sm font-medium text-gray-900">{notification.title}</p>
              <p className="mt-1 text-xs text-gray-500">{notification.body}</p>
              <p className="mt-1 text-xs text-gray-400">
                {new Date(notification.createdAt).toLocaleDateString()}
              </p>
            </button>
          ))}
        </div>
      ) : (
        <div className="px-4 py-8 text-center text-sm text-gray-500">No notifications yet</div>
      )}
    </div>
  )

  const userDropdown = (
    <div className="absolute right-0 top-full z-50 mt-3 w-56 rounded-3xl border border-gray-100 bg-white py-1 shadow-[0_24px_50px_rgba(0,0,0,0.12)]">
      <div className="border-b border-gray-100 px-4 py-3">
        <p className="truncate text-sm font-semibold text-gray-900">{session?.user?.name}</p>
        <p className="truncate text-xs text-gray-400">{session?.user?.email}</p>
      </div>
      <Link
        href="/profile"
        className="flex items-center gap-3 px-4 py-3 text-sm text-gray-700 transition-colors hover:bg-gray-50"
        onClick={() => setDropdownOpen(false)}
      >
        <User className="h-4 w-4" />
        Profile
      </Link>
      <Link
        href="/profile"
        className="flex items-center gap-3 px-4 py-3 text-sm text-gray-700 transition-colors hover:bg-gray-50"
        onClick={() => setDropdownOpen(false)}
      >
        <Settings className="h-4 w-4" />
        Settings
      </Link>
      <button
        type="button"
        onClick={() => { setDropdownOpen(false); signOut({ redirectTo: "/" }) }}
        className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm text-red-600 transition-colors hover:bg-red-50"
      >
        <LogOut className="h-4 w-4" />
        Logout
      </button>
    </div>
  )

  return (
    <nav className="sticky top-0 z-50 border-b border-[#ececec] bg-white">
      <div className="mx-auto max-w-[1600px] px-4 sm:px-6 lg:px-[92px]">
        <div className="grid grid-cols-[1fr_auto] items-center gap-4 py-4 sm:py-5 lg:grid-cols-[220px_1fr_220px] lg:py-5">

          {/* Logo */}
          <div className="flex items-center">
            <Link
              href={session ? "/home" : "/"}
              className={cn(
                "text-[28px] leading-none tracking-[-0.12em] text-black sm:text-[32px]",
                bricolage.className
              )}
            >
              Dino
            </Link>
          </div>

          {/* Nav links — centered on desktop, stacked on mobile */}
          {navLinks.length > 0 && (
            <div
              className={cn(
                "col-span-2 flex flex-col gap-4 text-sm text-black lg:col-span-1 lg:col-start-2 lg:row-start-1 lg:flex-row lg:items-center lg:justify-center lg:gap-[37px]",
                !mobileMenuOpen && "hidden lg:flex",
                manrope.className
              )}
            >
              {navLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className={cn(
                    "whitespace-nowrap transition-opacity hover:opacity-70",
                    pathname === link.href ? "font-medium opacity-100" : "opacity-70"
                  )}
                  onClick={() => setMobileMenuOpen(false)}
                >
                  {link.label}
                </Link>
              ))}
            </div>
          )}

          {/* Right side — actions or auth buttons */}
          <div className="flex items-center justify-self-end gap-2 lg:col-start-3 lg:row-start-1">
            {session ? (
              <>
                {/* Bell */}
                <div className="relative" ref={notifRef}>
                  <button
                    type="button"
                    onClick={() => setNotifOpen((o) => !o)}
                    className="relative flex h-[44px] w-[44px] items-center justify-center rounded-2xl bg-[#f4f4f4] text-black transition-colors hover:bg-[#ececec]"
                    aria-label="Open notifications"
                  >
                    <Bell className="h-[18px] w-[18px] stroke-[1.75]" />
                    {unreadCount > 0 && (
                      <span className="absolute right-2.5 top-2.5 h-2 w-2 rounded-full bg-[#f97316]" />
                    )}
                  </button>
                  {notifOpen && notificationDropdown}
                </div>

                {/* Avatar */}
                <div className="relative" ref={dropdownRef}>
                  <button
                    type="button"
                    onClick={() => setDropdownOpen((o) => !o)}
                    className="group flex items-center gap-2 rounded-2xl transition-transform hover:-translate-y-0.5"
                    aria-label="Open user menu"
                  >
                    {session.user?.image ? (
                      <img
                        src={session.user.image}
                        alt={session.user.name || "User avatar"}
                        className="h-[44px] w-[40px] rounded-2xl object-cover"
                      />
                    ) : (
                      <div className="flex h-[44px] w-[40px] items-center justify-center rounded-2xl bg-[#f59e0b] text-sm font-semibold text-white">
                        {initials}
                      </div>
                    )}
                    <ChevronDown className="hidden h-4 w-4 text-gray-400 lg:block" />
                  </button>
                  {dropdownOpen && userDropdown}
                </div>
              </>
            ) : (
              <div className="hidden items-center gap-2 md:flex">
                <Link
                  href="/login"
                  className="px-4 py-2 text-sm font-medium text-gray-700 transition-colors hover:text-black"
                >
                  Login
                </Link>
                <Link
                  href="/register"
                  className="rounded-[12px] bg-black px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-gray-800"
                >
                  Sign Up
                </Link>
              </div>
            )}

            {/* Hamburger — mobile only */}
            {(navLinks.length > 0 || !session) && (
              <button
                type="button"
                className="ml-1 inline-flex h-10 w-10 items-center justify-center rounded-2xl border border-[#ececec] text-gray-700 lg:hidden"
                onClick={() => setMobileMenuOpen((o) => !o)}
                aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
              >
                {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              </button>
            )}
          </div>

        </div>
      </div>

      {/* Mobile auth links (unauthenticated) */}
      {!session && mobileMenuOpen && (
        <div className="border-t border-[#ececec] px-4 pb-4 pt-3 md:hidden">
          <div className="flex flex-col gap-2">
            <Link
              href="/login"
              className="block rounded-[12px] border border-[#ececec] px-4 py-2.5 text-center text-sm font-medium text-gray-700"
              onClick={() => setMobileMenuOpen(false)}
            >
              Login
            </Link>
            <Link
              href="/register"
              className="block rounded-[12px] bg-black px-4 py-2.5 text-center text-sm font-medium text-white"
              onClick={() => setMobileMenuOpen(false)}
            >
              Sign Up
            </Link>
          </div>
        </div>
      )}
    </nav>
  )
}
