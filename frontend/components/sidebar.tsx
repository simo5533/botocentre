"use client"

import { motion } from "framer-motion"
import Image from "next/image"
import Link from "next/link"
import type { DashboardSection } from "@/lib/types"
import { STUDENT_DASHBOARD_NAV } from "@/lib/student-dashboard-nav"
import { MessagesClasseNavLabel } from "./MessagesClasseNavLabel"
import { SocialLinksBar } from "@/frontend/components/SocialLinksBar"

type SidebarProps = {
  activeSection: DashboardSection
  onChangeSection: (section: DashboardSection) => void
}

export function Sidebar({ activeSection, onChangeSection }: SidebarProps) {
  return (
    <motion.aside
      initial={{ x: -20, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      className="services-sidebar portal-sidebar-dark hidden lg:flex w-64 flex-col h-screen sticky top-0"
      role="complementary"
      aria-label="Navigation latérale"
    >
      {/* Logo Section */}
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
            <h1 className="text-sm font-bold leading-tight text-[#102A43]">Assistant</h1>
            <p className="text-xs text-[#64748B]">Scolarité</p>
          </div>
        </div>
      </motion.div>

      {/* Navigation Menu */}
      <nav className="flex-1 px-4 py-6 space-y-1 overflow-y-auto" role="tablist">
        {STUDENT_DASHBOARD_NAV.map((item, idx) => {
          const isActive = !item.href && activeSection === item.section
          const Icon = item.icon
          const baseClass = `portal-nav-item services-nav-link w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 group relative ${
            isActive ? "portal-nav-active services-nav-link-active" : ""
          }`
          if (item.href) {
            return (
              <motion.div
                key={item.id}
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
                  <Icon className="w-5 h-5 text-[#0B3A67]/70 group-hover:text-[#1D6FFF]" />
                  <span className="text-sm font-semibold text-[#102A43] group-hover:text-[#0B3A67]">
                    {item.label}
                  </span>
                </Link>
              </motion.div>
            )
          }
          return (
            <motion.button
              key={item.id}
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
              <Icon className={`w-5 h-5 ${isActive ? "text-[#1D6FFF]" : "text-[#0B3A67]/70 group-hover:text-[#1D6FFF]"}`} />
              {item.section === "class" ? (
                <MessagesClasseNavLabel isActive={isActive} />
              ) : (
                <span className={`text-sm font-semibold ${isActive ? "text-[#0B3A67]" : "text-[#102A43] group-hover:text-[#0B3A67]"}`}>
                  {item.label}
                </span>
              )}
              {isActive && (
                <motion.div
                  layoutId="activeIndicator"
                  className="absolute right-2 h-1.5 w-1.5 rounded-full bg-[#1D6FFF]"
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
      <div className="space-y-3 border-t border-[rgba(29,111,255,0.12)] p-4">
        <SocialLinksBar className="[&_a]:text-[#0B3A67] [&_a:hover]:text-[#1D6FFF]" />
        <p className="text-center text-xs text-[#64748B]">
          © {new Date().getFullYear()} BoToSchool
        </p>
      </div>
    </motion.aside>
  )
}


