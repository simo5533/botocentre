"use client"

import { useState, useEffect } from "react"
import { createPortal } from "react-dom"
import Link from "next/link"
import { usePathname } from "next/navigation"
import type { LucideIcon } from "lucide-react"
import { Menu } from "lucide-react"
import { motion, AnimatePresence } from "framer-motion"
import { StudentServicesDrawerHeader } from "@/frontend/components/portal/StudentServicesDrawerHeader"
import { cn } from "@/lib/utils"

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
              className="services-sidebar portal-sidebar-dark fixed inset-y-0 left-0 z-[90] flex h-dvh w-full max-w-[min(100vw,20rem)] flex-col shadow-2xl safe-top safe-bottom sm:max-w-xs"
              role="dialog"
              aria-label="Menu administration"
            >
              <StudentServicesDrawerHeader
                onClose={() => setOpen(false)}
                logoHref="/admin/dashboard"
              />
              <nav className="portal-scroll-y min-h-0 flex-1 space-y-0.5 p-3 safe-bottom">
                {items.map((entry) => {
                  const Icon = entry.icon
                  const active = pathname === entry.href || pathname.startsWith(`${entry.href}/`)
                  return (
                    <Link
                      key={entry.href}
                      href={entry.href}
                      onClick={() => setOpen(false)}
                      className={cn(
                        "relative flex min-h-[44px] w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-medium transition active:scale-[0.98]",
                        active
                          ? "bg-gradient-to-r from-blue-600 to-blue-700 text-white shadow-md"
                          : "text-slate-700 hover:bg-blue-50",
                      )}
                    >
                      <Icon className={cn("h-5 w-5 shrink-0", active ? "text-white" : "text-blue-600")} />
                      <span>{entry.name}</span>
                    </Link>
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
        className="touch-target flex w-full items-center justify-center gap-2 rounded-xl border border-blue-200/80 bg-white/90 px-4 py-3 text-sm font-semibold text-blue-900 shadow-sm"
        aria-label="Ouvrir tous les services"
      >
        <Menu className="h-5 w-5" />
        Tous les services
      </button>
      {drawer}
    </div>
  )
}
