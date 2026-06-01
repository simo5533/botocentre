"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { motion } from "framer-motion"
import { Home, FileCheck, ClipboardList, Compass } from "lucide-react"
import { cn } from "@/lib/utils"

const TABS = [
  { href: "/parent/dashboard", label: "Accueil", icon: Home, match: (p: string) => p === "/parent/dashboard" },
  { href: "/parent/absences", label: "Absences", icon: ClipboardList, match: (p: string) => p.startsWith("/parent/absences") },
  { href: "/parent/orientation", label: "Orientation", icon: Compass, match: (p: string) => p.startsWith("/parent/orientation") },
  { href: "/parent/communication", label: "Messages", icon: FileCheck, match: (p: string) => p.startsWith("/parent/communication") },
] as const

/** Barre de navigation basse — espace parent (mobile). */
export function ParentMobileBar() {
  const pathname = usePathname() ?? ""

  if (pathname === "/parent/login") return null

  return (
    <nav className="portal-mobile-dock lg:hidden" aria-label="Navigation parent">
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
                  layoutId="parent-mobile-dock-pill"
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
