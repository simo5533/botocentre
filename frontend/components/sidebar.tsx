"use client"

import { motion } from "framer-motion"
import Link from "next/link"
import { usePathname, useSearchParams } from "next/navigation"
import { STUDENT_DASHBOARD_NAV, isStudentNavEntryActive, studentNavHref } from "@/lib/student-dashboard-nav"
import { MessagesClasseNavLabel } from "./MessagesClasseNavLabel"
import { PortalBrandLogo } from "@/frontend/components/portal/PortalBrandLogo"

export function Sidebar() {
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const searchSection = searchParams.get("section")

  return (
    <motion.aside
      initial={{ x: -20, opacity: 0 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      className="services-sidebar portal-sidebar-dark hidden lg:flex w-64 flex-col h-screen sticky top-0"
      role="complementary"
      aria-label="Navigation latérale"
    >
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="portal-lateral-menu-logo p-4 sm:p-5"
      >
        <Link href="/dashboard" className="block w-full" aria-label="BoTo School">
          <PortalBrandLogo className="h-auto w-full max-w-full object-contain" priority />
        </Link>
        <div className="mt-2 min-w-0">
          <h1 className="text-sm font-bold leading-tight text-[#102A43]">Assistant</h1>
          <p className="text-xs text-[#64748B]">Scolarité</p>
        </div>
      </motion.div>

      <nav className="flex-1 px-4 py-6 space-y-1 overflow-y-auto" role="navigation">
        {STUDENT_DASHBOARD_NAV.map((item, idx) => {
          const isActive = isStudentNavEntryActive(item, pathname, searchSection)
          const Icon = item.icon
          const href = studentNavHref(item)
          const baseClass = `portal-nav-item services-nav-link w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 group relative ${
            isActive ? "portal-nav-active services-nav-link-active" : ""
          }`

          return (
            <motion.div
              key={item.id}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.1 + idx * 0.05 }}
              whileHover={{ x: 2 }}
            >
              <Link href={href} className={baseClass} aria-current={isActive ? "page" : undefined}>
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
              </Link>
            </motion.div>
          )
        })}
      </nav>

      <div className="border-t border-[rgba(29,111,255,0.12)] p-4">
        <p className="text-center text-xs text-[#64748B]">
          © {new Date().getFullYear()} BoToSchool
        </p>
      </div>
    </motion.aside>
  )
}
