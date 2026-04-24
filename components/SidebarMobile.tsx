"use client"

import { motion, AnimatePresence } from "framer-motion"
import { X, Menu, LayoutDashboard, FileText, FolderOpen, PenTool, Calendar, MessageCircle } from "lucide-react"
import { useState } from "react"
import type { DashboardSection } from "@/lib/types"
import { Button } from "@/components/ui/button"

type SidebarMobileProps = {
  activeSection: DashboardSection
  onChangeSection: (section: DashboardSection) => void
}

const menuItems: Array<{
  label: string
  icon: React.ComponentType<{ className?: string }>
  section: DashboardSection
}> = [
  { label: "Tableau de bord", icon: LayoutDashboard, section: "overview" },
  { label: "Attestations", icon: FileText, section: "attestations" },
  { label: "Documents", icon: FolderOpen, section: "documents" },
  { label: "Inscriptions", icon: PenTool, section: "inscriptions" },
  { label: "Calendrier", icon: Calendar, section: "calendar" },
  { label: "Support", icon: MessageCircle, section: "support" },
]

export function SidebarMobile({ activeSection, onChangeSection }: SidebarMobileProps) {
  const [isOpen, setIsOpen] = useState(false)

  return (
    <>
      {/* Mobile Menu Button */}
      <motion.button
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={() => setIsOpen(true)}
        className="lg:hidden fixed top-4 left-4 z-50 p-3 bg-white border border-emerald-200 rounded-xl text-slate-900 shadow-lg min-h-[44px] min-w-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
        aria-label="Ouvrir le menu de navigation"
        aria-expanded={isOpen}
        tabIndex={0}
      >
        <Menu className="w-6 h-6" />
      </motion.button>

      {/* Mobile Sidebar Overlay */}
      <AnimatePresence>
        {isOpen && (
          <>
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsOpen(false)}
              className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40 lg:hidden"
              aria-hidden="true"
            />

            {/* Sidebar */}
            <motion.aside
              initial={{ x: -100, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: -100, opacity: 0 }}
              transition={{ type: "spring", damping: 25, stiffness: 300 }}
              className="fixed top-0 left-0 h-full w-72 bg-white border-r border-emerald-200 flex-col z-50 shadow-xl overflow-hidden lg:hidden"
              role="navigation"
              aria-label="Menu de navigation mobile"
            >
              {/* Header with close button */}
              <div className="p-6 border-b border-emerald-100 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-100 flex items-center justify-center">
                    <span className="text-emerald-600 font-bold text-sm">AS</span>
                  </div>
                  <div>
                    <h2 className="font-bold text-slate-900 text-sm">Assistant</h2>
                    <p className="text-xs text-slate-600">Scolarité</p>
                  </div>
                </div>
                <Button
                  onClick={() => setIsOpen(false)}
                  variant="ghost"
                  size="icon"
                  className="h-9 w-9"
                  aria-label="Fermer le menu"
                >
                  <X className="w-5 h-5" />
                </Button>
              </div>

              {/* Menu Items */}
              <nav className="flex-1 p-4 space-y-2 overflow-y-auto" role="tablist">
                {menuItems.map((item, idx) => {
                  const isActive = activeSection === item.section
                  const Icon = item.icon
                  return (
                    <motion.button
                      key={item.label}
                      onClick={() => {
                        onChangeSection(item.section)
                        setIsOpen(false)
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault()
                          onChangeSection(item.section)
                          setIsOpen(false)
                        }
                        if (e.key === "Escape") {
                          setIsOpen(false)
                        }
                      }}
                      initial={{ x: -30, opacity: 0 }}
                      animate={{ x: 0, opacity: 1 }}
                      transition={{ delay: idx * 0.05 }}
                      whileTap={{ scale: 0.98 }}
                      className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                        isActive
                          ? "bg-emerald-500 text-white shadow-md"
                          : "text-slate-700 hover:bg-emerald-50 hover:text-emerald-700"
                      }`}
                      aria-label={`Aller à la section ${item.label}`}
                      aria-current={isActive ? "page" : undefined}
                      role="tab"
                      tabIndex={0}
                    >
                      <Icon className={`w-5 h-5 ${isActive ? "text-white" : "text-slate-500"}`} />
                      <span className={`text-sm font-semibold ${isActive ? "text-white" : "text-slate-700"}`}>
                        {item.label}
                      </span>
                    </motion.button>
                  )
                })}
              </nav>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  )
}
