"use client"

import { useState } from "react"
import Link from "next/link"
import { usePathname, useSearchParams } from "next/navigation"
import { Menu, X } from "lucide-react"
import { motion, AnimatePresence } from "framer-motion"
import {
  STUDENT_DASHBOARD_NAV,
  isStudentNavEntryActive,
  studentNavHref,
} from "@/lib/student-dashboard-nav"
import type { DashboardSection } from "@/lib/types"
import { MessagesClasseNavLabel } from "@/frontend/components/MessagesClasseNavLabel"
import { cn } from "@/lib/utils"

type Props = {
  /** Sur /dashboard : changement de section sans rechargement */
  activeSection?: DashboardSection
  onChangeSection?: (section: DashboardSection) => void
  className?: string
}

export function StudentMobileNav({ activeSection, onChangeSection, className }: Props) {
  const [open, setOpen] = useState(false)
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const searchSection = searchParams.get("section")

  const handleSectionClick = (section: DashboardSection) => {
    onChangeSection?.(section)
    setOpen(false)
  }

  return (
    <div className={cn("lg:hidden", className)}>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="touch-target flex w-full items-center justify-center gap-2 rounded-xl border border-blue-200/80 bg-white/90 px-4 py-3 text-sm font-semibold text-blue-900 shadow-sm"
        aria-label="Ouvrir tous les services"
      >
        <Menu className="h-5 w-5" />
        Tous les services
      </button>

      <AnimatePresence>
        {open && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm"
              onClick={() => setOpen(false)}
              aria-hidden
            />
            <motion.aside
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", stiffness: 380, damping: 36 }}
              className="fixed inset-y-0 left-0 z-50 flex w-[min(88vw,20rem)] max-w-xs flex-col services-sidebar portal-feather-sidebar border-r border-[rgba(29,111,255,0.16)] shadow-2xl safe-top safe-bottom"
              role="dialog"
              aria-label="Services du portail étudiant"
            >
              <div className="flex items-center justify-between border-b border-blue-100 px-4 py-3">
                <p className="text-sm font-semibold text-slate-900">Services</p>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="touch-target rounded-lg hover:bg-slate-100"
                  aria-label="Fermer le menu"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <nav className="portal-scroll-y flex-1 space-y-0.5 p-3">
                {STUDENT_DASHBOARD_NAV.map((entry) => {
                  const Icon = entry.icon
                  const active = onChangeSection
                    ? !entry.href && activeSection === entry.section
                    : isStudentNavEntryActive(entry, pathname, searchSection)
                  const href = studentNavHref(entry)

                  const itemClass = cn(
                    "relative flex min-h-[44px] w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-medium transition active:scale-[0.98]",
                    active
                      ? "bg-gradient-to-r from-blue-600 to-blue-700 text-white shadow-md"
                      : "text-slate-700 hover:bg-blue-50"
                  )

                  if (entry.href || !onChangeSection) {
                    return (
                      <Link
                        key={entry.id}
                        href={href}
                        onClick={() => setOpen(false)}
                        className={itemClass}
                      >
                        <Icon className={cn("h-5 w-5 shrink-0", active ? "text-white" : "text-blue-600")} />
                        {entry.section === "class" ? (
                          <MessagesClasseNavLabel
                            isActive={active}
                            className={
                              active
                                ? "text-sm font-semibold text-white"
                                : "text-sm font-semibold text-slate-700"
                            }
                          />
                        ) : (
                          <span>{entry.label}</span>
                        )}
                      </Link>
                    )
                  }

                  return (
                    <button
                      key={entry.id}
                      type="button"
                      onClick={() => handleSectionClick(entry.section)}
                      className={itemClass}
                    >
                      <Icon className={cn("h-5 w-5 shrink-0", active ? "text-white" : "text-blue-600")} />
                      {entry.section === "class" ? (
                        <MessagesClasseNavLabel
                          isActive={active}
                          className={
                            active
                              ? "text-sm font-semibold text-white"
                              : "text-sm font-semibold text-slate-700"
                          }
                        />
                      ) : (
                        <span>{entry.label}</span>
                      )}
                    </button>
                  )
                })}
              </nav>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </div>
  )
}
