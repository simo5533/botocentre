"use client"

import { motion } from "framer-motion"
import Link from "next/link"
import { usePathname, useSearchParams } from "next/navigation"
import type { LucideIcon } from "lucide-react"
import { PortalBrandLogo } from "@/frontend/components/portal/PortalBrandLogo"
import { ServiceMenuCard } from "@/frontend/components/portal/ServiceMenuCard"
import { resolveServiceMenuColor } from "@/lib/service-menu-card"
import { isProfNavEntryActive } from "@/lib/prof-dashboard-nav"
import { cn } from "@/lib/utils"

export type PortalNavItem = {
  label: string
  href: string
  icon: LucideIcon
}

interface PortalNavSidebarProps {
  items: PortalNavItem[]
  logoHref?: string
  /** Rôle portail — fond photo dédié + variante de carte */
  serviceRole?: "student" | "admin" | "prof" | "parent"
}

function toCardVariant(role: PortalNavSidebarProps["serviceRole"]) {
  if (role === "prof") return "teacher" as const
  if (role === "admin") return "admin" as const
  if (role === "student") return "student" as const
  return "parent" as const
}

function isNavItemActive(
  href: string,
  pathname: string,
  searchSection: string | null,
  serviceRole: PortalNavSidebarProps["serviceRole"],
): boolean {
  if (serviceRole === "prof") {
    return isProfNavEntryActive(href, pathname, searchSection)
  }
  const pathOnly = href.split("?")[0]
  if (href === pathname || pathOnly === pathname) return true
  if (pathOnly !== "/" && pathname.startsWith(`${pathOnly}/`)) return true
  return false
}

export function PortalNavSidebar({
  items,
  logoHref = "/parent/dashboard",
  serviceRole = "parent",
}: PortalNavSidebarProps) {
  const pathname = usePathname() ?? ""
  const searchParams = useSearchParams()
  const searchSection = searchParams.get("section")
  const variant = toCardVariant(serviceRole)

  return (
    <motion.aside
      initial={{ x: -20, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      className={cn(
        "services-sidebar portal-sidebar-dark hidden h-screen w-[272px] shrink-0 flex-col sticky top-0 lg:flex",
        `services-sidebar-${serviceRole}`,
      )}
      role="complementary"
      aria-label="Navigation latérale"
    >
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="portal-lateral-menu-logo"
      >
        <Link href={logoHref} className="block w-full" aria-label="BoTo School">
          <PortalBrandLogo className="w-full max-w-full object-contain object-left" priority />
        </Link>
      </motion.div>

      <nav className="service-menu-nav portal-scroll-y flex-1 overflow-y-auto p-3" role="navigation">
        {items.map((item, idx) => {
          const active = isNavItemActive(item.href, pathname, searchSection, serviceRole)
          return (
            <motion.div
              key={item.href}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: Math.min(0.05 + idx * 0.03, 0.35) }}
            >
              <ServiceMenuCard
                label={item.label}
                icon={item.icon}
                href={item.href}
                active={active}
                color={resolveServiceMenuColor(item.label)}
                variant={variant}
              />
            </motion.div>
          )
        })}
      </nav>

      <div className="border-t border-[rgba(29,111,255,0.12)] p-4">
        <p className="text-center text-xs text-[#64748B]">© {new Date().getFullYear()} BoToSchool</p>
      </div>
    </motion.aside>
  )
}
