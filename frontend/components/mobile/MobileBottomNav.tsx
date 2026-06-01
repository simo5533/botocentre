"use client"

import Link from "next/link"
import { usePathname, useSearchParams } from "next/navigation"
import { motion } from "framer-motion"
import { Home, FileCheck, ClipboardList, Compass, LayoutGrid } from "lucide-react"
import { cn } from "@/lib/utils"

export interface MobileBottomNavProps {
  onOpenMenu?: () => void
  className?: string
}

const TABS = [
  {
    id: "home",
    label: "Accueil",
    href: "/dashboard",
    icon: Home,
    isActive: (path: string, section: string) =>
      path === "/dashboard" && (section === "overview" || section === "chat" || !section),
  },
  {
    id: "notes",
    label: "Notes",
    href: "/dashboard?section=notes",
    icon: FileCheck,
    isActive: (_path: string, section: string) => section === "notes",
  },
  {
    id: "absences",
    label: "Absences",
    href: "/dashboard?section=absences",
    icon: ClipboardList,
    isActive: (_path: string, section: string) => section === "absences",
  },
  {
    id: "orientation",
    label: "Orientation",
    href: "/dashboard/orientation",
    icon: Compass,
    isActive: (path: string) => path.startsWith("/dashboard/orientation"),
  },
] as const

export function MobileBottomNav({ onOpenMenu, className }: MobileBottomNavProps) {
  const pathname = usePathname() ?? ""
  const searchParams = useSearchParams()
  const section = searchParams.get("section") || "overview"

  return (
    <nav
      className={cn("portal-mobile-dock lg:hidden", className)}
      aria-label="Navigation principale"
    >
      <div className="portal-mobile-dock-inner">
        {TABS.map((tab) => {
          const active = tab.isActive(pathname, section)
          const Icon = tab.icon
          return (
            <Link
              key={tab.id}
              href={tab.href}
              className={cn("portal-mobile-dock-item", active && "portal-mobile-dock-item-active")}
              aria-current={active ? "page" : undefined}
            >
              {active && (
                <motion.span
                  layoutId="mobile-dock-pill"
                  className="portal-mobile-dock-pill"
                  transition={{ type: "spring", stiffness: 400, damping: 30 }}
                />
              )}
              <Icon className="relative z-10 h-5 w-5 shrink-0" strokeWidth={active ? 2.25 : 2} />
              <span className="relative z-10 mt-0.5 text-[10px] font-semibold leading-tight">
                {tab.label}
              </span>
            </Link>
          )
        })}
        <button
          type="button"
          onClick={onOpenMenu}
          className="portal-mobile-dock-item"
          aria-label="Ouvrir le menu complet"
        >
          <LayoutGrid className="h-5 w-5 shrink-0" />
          <span className="mt-0.5 text-[10px] font-semibold leading-tight">Menu</span>
        </button>
      </div>
    </nav>
  )
}
