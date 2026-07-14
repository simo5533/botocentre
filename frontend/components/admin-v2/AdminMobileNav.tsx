"use client"

import { useState, useEffect } from "react"
import { createPortal } from "react-dom"
import { usePathname } from "next/navigation"
import type { LucideIcon } from "lucide-react"
import { Menu } from "lucide-react"
import { motion, AnimatePresence } from "framer-motion"
import { StudentServicesDrawerHeader } from "@/frontend/components/portal/StudentServicesDrawerHeader"
import { ServiceMenuCard } from "@/frontend/components/portal/ServiceMenuCard"
import { cn } from "@/lib/utils"
import { resolveServiceMenuColor } from "@/lib/service-menu-card"

type AdminNavItem = {
  name: string
  href: string
  icon: LucideIcon
}

type Props = {
  items: AdminNavItem[]
  className?: string
}

export function AdminMobileNav({ items, className }: Props) {
  const [open, setOpen] = useState(false)
  const [mounted, setMounted] = useState(false)
  const pathname = usePathname() ?? ""

  useEffect(() => {
    setMounted(true)
  }, [])

  useEffect(() => {
    if (typeof window === "undefined" || !open) return
    const prev = document.body.style.overflow
    document.body.style.overflow = "hidden"
    return () => {
      document.body.style.overflow = prev || ""
    }
  }, [open])

  const drawer =
    mounted &&
    createPortal(
      <AnimatePresence>
        {open && (
          <>
            <motion.div
              key="admin-nav-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[80] bg-slate-900/40 backdrop-blur-sm"
              onClick={() => setOpen(false)}
              aria-hidden
            />
            <motion.aside
              key="admin-nav-drawer"
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", stiffness: 380, damping: 36 }}
              className="services-sidebar portal-sidebar-dark services-sidebar-admin fixed inset-y-0 left-0 z-[90] flex h-dvh w-full max-w-[min(100vw,20rem)] flex-col shadow-2xl safe-top safe-bottom sm:max-w-xs"
              role="dialog"
              aria-label="Menu administration"
            >
              <StudentServicesDrawerHeader
                onClose={() => setOpen(false)}
                logoHref="/admin/dashboard"
              />
              <nav className="service-menu-nav portal-scroll-y min-h-0 flex-1 p-3 safe-bottom">
                {items.map((entry) => {
                  const active = pathname === entry.href || pathname.startsWith(`${entry.href}/`)
                  return (
                    <ServiceMenuCard
                      key={entry.href}
                      label={entry.name}
                      icon={entry.icon}
                      href={entry.href}
                      active={active}
                      color={resolveServiceMenuColor(entry.name)}
                      variant="admin"
                      onClick={() => setOpen(false)}
                    />
                  )
                })}
              </nav>
            </motion.aside>
          </>
        )}
      </AnimatePresence>,
      document.body,
    )

  return (
    <div className={cn("mb-4 lg:hidden", className)}>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="portal-services-btn portal-services-btn-admin touch-target flex w-full items-center justify-center gap-2 px-4 py-3 text-sm font-semibold text-blue-900"
        aria-label="Ouvrir tous les services"
      >
        <span className="inline-flex items-center gap-2">
          <Menu className="h-5 w-5" />
          Tous les services
        </span>
      </button>
      {drawer}
    </div>
  )
}
