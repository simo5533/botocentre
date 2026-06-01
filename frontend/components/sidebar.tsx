"use client"

import { motion } from "framer-motion"
import Image from "next/image"
import Link from "next/link"
import { 
  LayoutDashboard, 
  FileText, 
  FolderOpen, 
  PenTool, 
  Calendar, 
  Users,
  MessageCircle,
  ClipboardList,
  FileCheck,
  Bus,
  UtensilsCrossed,
  PackageSearch,
  Compass,
} from "lucide-react"
import type { DashboardSection } from "@/lib/types"
import { MessagesClasseNavLabel } from "./MessagesClasseNavLabel"
import { SocialLinksBar } from "@/frontend/components/SocialLinksBar"

type SidebarProps = {
  activeSection: DashboardSection
  onChangeSection: (section: DashboardSection) => void
}

const menuItems: Array<{
  label: string
  icon: React.ComponentType<{ className?: string }>
  section: DashboardSection
  href?: string
}> = [
  { label: "Tableau de bord", icon: LayoutDashboard, section: "overview" },
  { label: "Attestations", icon: FileText, section: "attestations" },
  { label: "Absences", icon: ClipboardList, section: "absences" },
  { label: "Mes notes", icon: FileCheck, section: "notes" },
  { label: "Documents", icon: FolderOpen, section: "documents" },
  { label: "Inscriptions", icon: PenTool, section: "inscriptions" },
  { label: "Calendrier", icon: Calendar, section: "calendar" },
  { label: "Messages de la classe", icon: Users, section: "class" },
  { label: "Support", icon: MessageCircle, section: "support" },
  { label: "Cantine", icon: UtensilsCrossed, section: "canteen" },
  { label: "Transport", icon: Bus, section: "overview", href: "/dashboard/transport" },
  { label: "Orientation & Concours", icon: Compass, section: "overview", href: "/dashboard/orientation" },
  { label: "Objets perdus", icon: PackageSearch, section: "overview", href: "/dashboard/objets-perdus" },
]

export function Sidebar({ activeSection, onChangeSection }: SidebarProps) {
  return (
    <motion.aside
      initial={{ x: -20, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      className="hidden lg:flex w-64 bg-white/80 backdrop-blur-sm border-r border-blue-200/50 flex-col h-screen sticky top-0 shadow-sm"
      role="complementary"
      aria-label="Navigation latérale"
    >
      {/* Logo Section */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="p-6 border-b border-blue-100/50"
      >
        <div className="flex items-center gap-3">
          <div className="relative p-2 bg-white/80 rounded-xl border border-blue-100 shadow-sm">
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
            <h1 className="text-sm font-bold text-slate-900 leading-tight">Assistant</h1>
            <p className="text-xs text-slate-600">Scolarité</p>
          </div>
        </div>
      </motion.div>

      {/* Navigation Menu */}
      <nav className="flex-1 px-4 py-6 space-y-1 overflow-y-auto" role="tablist">
        {menuItems.map((item, idx) => {
          const isActive = !item.href && activeSection === item.section
          const Icon = item.icon
          const baseClass = `w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 group relative ${
            isActive
              ? "border border-blue-200/90 bg-blue-100 text-blue-900 shadow-sm"
              : "text-slate-700 hover:bg-blue-50 hover:text-blue-700"
          }`
          if (item.href) {
            return (
              <motion.div
                key={item.section + (item.href ?? "")}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.1 + idx * 0.05 }}
                whileHover={{ x: 2 }}
              >
                <Link
                  href={item.href}
                  className={baseClass}
                  aria-label={`Aller à ${item.label}`}
                >
                  <Icon className="w-5 h-5 text-slate-500 group-hover:text-blue-600" />
                  <span className="text-sm font-semibold text-slate-700 group-hover:text-blue-700">
                    {item.label}
                  </span>
                </Link>
              </motion.div>
            )
          }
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
              className={baseClass}
              aria-label={`Aller à ${item.label}`}
              aria-current={isActive ? "page" : undefined}
              role="tab"
              tabIndex={0}
            >
              <Icon className={`w-5 h-5 ${isActive ? "text-blue-600" : "text-slate-500 group-hover:text-blue-600"}`} />
              {item.section === "class" ? (
                <MessagesClasseNavLabel isActive={isActive} />
              ) : (
                <span className={`text-sm font-semibold ${isActive ? "text-blue-900" : "text-slate-700 group-hover:text-blue-700"}`}>
                  {item.label}
                </span>
              )}
              {isActive && (
                <motion.div
                  layoutId="activeIndicator"
                  className="absolute right-2 h-1.5 w-1.5 rounded-full bg-blue-600"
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
      <div className="p-4 border-t border-blue-100/50 space-y-3">
        <SocialLinksBar />
        <p className="text-xs text-slate-500 text-center">
          © {new Date().getFullYear()} BoToSchool
        </p>
      </div>
    </motion.aside>
  )
}


