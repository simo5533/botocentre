"use client"

import { useState, useEffect } from "react"
import { createPortal } from "react-dom"
import { usePathname, useSearchParams } from "next/navigation"
import { Menu } from "lucide-react"
import { StudentServicesDrawerHeader } from "@/frontend/components/portal/StudentServicesDrawerHeader"
import { ServiceMenuCard } from "@/frontend/components/portal/ServiceMenuCard"
import { motion, AnimatePresence } from "framer-motion"
import {
  STUDENT_DASHBOARD_NAV,
  isStudentNavEntryActive,
  studentNavHref,
} from "@/lib/student-dashboard-nav"
import { MessagesClasseNavLabel } from "@/frontend/components/MessagesClasseNavLabel"
import { resolveServiceMenuColor } from "@/lib/service-menu-card"
import { cn } from "@/lib/utils"

type Props = {
  className?: string
}

export function StudentMobileNav({ className }: Props) {
  const [open, setOpen] = useState(false)
  const [mounted, setMounted] = useState(false)
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const searchSection = searchParams.get("section")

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
              key="student-nav-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[80] bg-slate-900/40 backdrop-blur-sm"
              onClick={() => setOpen(false)}
              aria-hidden
            />
            <motion.aside
              key="student-nav-drawer"
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", stiffness: 380, damping: 36 }}
              className="services-sidebar portal-sidebar-dark services-sidebar-student fixed inset-y-0 left-0 z-[90] flex h-dvh w-full max-w-[min(100vw,20rem)] flex-col shadow-2xl safe-top safe-bottom sm:max-w-xs"
              role="dialog"
              aria-label="Services du portail étudiant"
            >
              <StudentServicesDrawerHeader onClose={() => setOpen(false)} />
              <nav className="service-menu-nav portal-scroll-y min-h-0 flex-1 p-3 safe-bottom">
                {STUDENT_DASHBOARD_NAV.map((entry) => {
                  const active = isStudentNavEntryActive(entry, pathname, searchSection)
                  const href = studentNavHref(entry)
                  return (
                    <ServiceMenuCard
                      key={entry.id}
                      label={entry.label}
                      labelContent={
                        entry.section === "class" ? (
                          <MessagesClasseNavLabel
                            isActive={active}
                            className={
                              active
                                ? "text-sm font-semibold text-white"
                                : "text-sm font-semibold text-[#102A63]"
                            }
                          />
                        ) : undefined
                      }
                      icon={entry.icon}
                      href={href}
                      active={active}
                      color={resolveServiceMenuColor(entry.id + " " + entry.label)}
                      variant="student"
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
    <div className={cn("lg:hidden", className)}>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="portal-services-btn portal-services-btn-student touch-target flex w-full items-center justify-center gap-2 px-4 py-3 text-sm font-semibold text-blue-900"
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
