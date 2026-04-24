"use client"

import { motion } from "framer-motion"
import Image from "next/image"
import { 
  LayoutDashboard, 
  FileText, 
  FolderOpen, 
  PenTool, 
  Calendar, 
  MessageCircle 
} from "lucide-react"
import type { DashboardSection } from "@/lib/types"

type SidebarProps = {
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

export function Sidebar({ activeSection, onChangeSection }: SidebarProps) {
  return (
    <motion.aside
      initial={{ x: -20, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      className="hidden lg:flex w-64 bg-white/80 backdrop-blur-sm border-r border-emerald-200/50 flex-col h-screen sticky top-0 shadow-sm"
      role="complementary"
      aria-label="Navigation latérale"
    >
      {/* Logo Section */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="p-6 border-b border-emerald-100/50"
      >
        <div className="flex items-center gap-3">
          <div className="relative p-2 bg-white/80 rounded-xl border border-emerald-100 shadow-sm">
            <Image
              src="/emsi-logo.png"
              alt="EMSI Logo"
              width={100}
              height={35}
              className="h-8 w-auto object-contain"
              priority
            />
          </div>
          <div>
            <h1 className="text-sm font-bold text-slate-900 leading-tight">Assistant</h1>
            <p className="text-xs text-slate-600">Scolarité</p>
          </div>
        </div>
      </motion.div>

      {/* Navigation Menu */}
      <nav className="flex-1 px-4 py-6 space-y-1 overflow-y-auto" role="tablist">
        {menuItems.map((item, idx) => {
          const isActive = activeSection === item.section
          const Icon = item.icon
          
          return (
            <motion.button
              key={item.section}
              onClick={() => onChangeSection(item.section)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault()
                  onChangeSection(item.section)
                }
              }}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.1 + idx * 0.05 }}
              whileHover={{ x: 2 }}
              whileTap={{ scale: 0.98 }}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 group relative ${
                isActive
                  ? "bg-emerald-500 text-white shadow-md shadow-emerald-500/20"
                  : "text-slate-700 hover:bg-emerald-50 hover:text-emerald-700"
              }`}
              aria-label={`Aller à ${item.label}`}
              aria-current={isActive ? "page" : undefined}
              role="tab"
              tabIndex={0}
            >
              <Icon className={`w-5 h-5 ${isActive ? "text-white" : "text-slate-500 group-hover:text-emerald-600"}`} />
              <span className={`text-sm font-semibold ${isActive ? "text-white" : "text-slate-700 group-hover:text-emerald-700"}`}>
                {item.label}
              </span>
              {isActive && (
                <motion.div
                  layoutId="activeIndicator"
                  className="absolute right-2 w-1.5 h-1.5 bg-white rounded-full"
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ type: "spring", stiffness: 500, damping: 30 }}
                />
              )}
            </motion.button>
          )
        })}
      </nav>

      {/* Footer */}
      <div className="p-4 border-t border-emerald-100/50">
        <p className="text-xs text-slate-500 text-center">
          © 2024 EMSI
        </p>
      </div>
    </motion.aside>
  )
}
