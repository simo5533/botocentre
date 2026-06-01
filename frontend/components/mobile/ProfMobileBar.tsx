"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { motion } from "framer-motion"
import { Home, Compass } from "lucide-react"
import { cn } from "@/lib/utils"

const HIDE = ["/prof/login", "/prof/dashboard"]

const TABS = [
  { href: "/prof/dashboard", label: "Accueil", icon: Home, match: (p: string) => p === "/prof/dashboard" },
  { href: "/prof/orientation", label: "Orientation", icon: Compass, match: (p: string) => p.startsWith("/prof/orientation") },
] as const

export function ProfMobileBar() {
  const pathname = usePathname() ?? ""

  if (HIDE.some((p) => pathname === p || pathname.startsWith(`${p}/`))) return null

  return (
    <nav className="portal-mobile-dock lg:hidden" aria-label="Navigation professeur">
      <div className="portal-mobile-dock-inner">
        {TABS.map((tab) => {
          const active = tab.match(pathname)
          const Icon = tab.icon
          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={cn("portal-mobile-dock-item", active && "portal-mobile-dock-item-active")}
              aria-current={active ? "page" : undefined}
            >
              {active && (
                <motion.span
                  layoutId="prof-mobile-dock-pill"
                  className="portal-mobile-dock-pill"
                  transition={{ type: "spring", stiffness: 400, damping: 30 }}
                />
              )}
              <Icon className="relative z-10 h-5 w-5" />
              <span className="relative z-10 mt-0.5 text-[10px] font-semibold">{tab.label}</span>
            </Link>
          )
        })}
      </div>
    </nav>
  )
}
