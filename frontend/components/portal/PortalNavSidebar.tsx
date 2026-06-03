"use client"

import { motion } from "framer-motion"
import Image from "next/image"
import Link from "next/link"
import { usePathname } from "next/navigation"
import type { LucideIcon } from "lucide-react"
import { SocialLinksBar } from "@/frontend/components/SocialLinksBar"
import { cn } from "@/lib/utils"

export type PortalNavItem = {
  label: string
  href: string
  icon: LucideIcon
}

interface PortalNavSidebarProps {
  items: PortalNavItem[]
  subtitle?: string
}

export function PortalNavSidebar({ items, subtitle = "Portail scolaire" }: PortalNavSidebarProps) {
  const pathname = usePathname() ?? ""

  const isActive = (href: string) => {
    if (href === pathname) return true
    if (href !== "/" && pathname.startsWith(`${href}/`)) return true
    return false
  }

  return (
    <motion.aside
      initial={{ x: -20, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      className="services-sidebar portal-sidebar-dark hidden h-screen w-64 shrink-0 flex-col sticky top-0 lg:flex"
      role="complementary"
      aria-label="Navigation latérale"
    >
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="border-b border-[rgba(29,111,255,0.12)] p-6"
      >
        <div className="flex items-center gap-3">
          <div className="relative rounded-xl border border-[rgba(29,111,255,0.15)] bg-white/80 p-2 shadow-sm">
            <Image
              src="/botoschool-logo-wide-v1.png"
              alt="BoToSchool"
              width={220}
              height={70}
              className="h-11 w-auto max-w-[164px] object-contain"
              priority
            />
          </div>
          <div>
            <h1 className="text-sm font-bold leading-tight text-[#102A43]">BoToSchool</h1>
            <p className="text-xs text-[#64748B]">{subtitle}</p>
          </div>
        </div>
      </motion.div>

      <nav className="flex-1 space-y-1 overflow-y-auto p-4" role="navigation">
        {items.map((item, idx) => {
          const Icon = item.icon
          const active = isActive(item.href)
          return (
            <motion.div
              key={item.href}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.1 + idx * 0.05 }}
              whileHover={{ x: 2 }}
            >
              <Link
                href={item.href}
                className={cn(
                  "services-nav-link group relative flex w-full items-center gap-3 rounded-xl px-4 py-3 transition-all duration-200",
                  active && "services-nav-link-active portal-nav-active",
                )}
                aria-current={active ? "page" : undefined}
              >
                <Icon className={cn("h-5 w-5", active ? "text-[#1D6FFF]" : "text-[#0B3A67]/70")} />
                <span className="text-sm font-semibold">{item.label}</span>
                {active && (
                  <motion.div
                    layoutId="portal-nav-active"
                    className="absolute right-2 h-1.5 w-1.5 rounded-full bg-[#1D6FFF]"
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                  />
                )}
              </Link>
            </motion.div>
          )
        })}
      </nav>

      <div className="space-y-3 border-t border-[rgba(29,111,255,0.12)] p-4">
        <SocialLinksBar className="[&_a]:text-[#0B3A67] [&_a:hover]:text-[#1D6FFF]" />
        <p className="text-center text-xs text-[#64748B]">© {new Date().getFullYear()} BoToSchool</p>
      </div>
    </motion.aside>
  )
}
