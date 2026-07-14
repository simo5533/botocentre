"use client"

import { motion } from "framer-motion"
import { usePathname, useSearchParams } from "next/navigation"
import { STUDENT_DASHBOARD_NAV, isStudentNavEntryActive, studentNavHref } from "@/lib/student-dashboard-nav"
import { MessagesClasseNavLabel } from "./MessagesClasseNavLabel"
import { PortalBrandLogo } from "@/frontend/components/portal/PortalBrandLogo"
import { ServiceMenuCard } from "@/frontend/components/portal/ServiceMenuCard"
import { resolveServiceMenuColor } from "@/lib/service-menu-card"
import Link from "next/link"

export function Sidebar() {
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const searchSection = searchParams.get("section")

  return (
    <motion.aside
      initial={{ x: -20, opacity: 0 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      className="services-sidebar portal-sidebar-dark services-sidebar-student hidden lg:flex w-64 flex-col h-screen sticky top-0"
      role="complementary"
      aria-label="Navigation latérale"
    >
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="portal-lateral-menu-logo"
      >
        <Link href="/dashboard" className="block w-full" aria-label="BoTo School">
          <PortalBrandLogo className="w-full max-w-full object-contain object-left" priority />
        </Link>
      </motion.div>

      <nav className="service-menu-nav portal-scroll-y flex-1 overflow-y-auto px-3 py-4" role="navigation">
        {STUDENT_DASHBOARD_NAV.map((item, idx) => {
          const isActive = isStudentNavEntryActive(item, pathname, searchSection)
          const href = studentNavHref(item)
          return (
            <motion.div
              key={item.id}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: Math.min(0.05 + idx * 0.03, 0.4) }}
            >
              <ServiceMenuCard
                label={item.label}
                labelContent={
                  item.section === "class" ? (
                    <MessagesClasseNavLabel
                      isActive={isActive}
                      className={
                        isActive
                          ? "text-sm font-semibold text-white"
                          : "text-sm font-semibold text-[#102A63]"
                      }
                    />
                  ) : undefined
                }
                icon={item.icon}
                href={href}
                active={isActive}
                color={resolveServiceMenuColor(item.id + " " + item.label)}
                variant="student"
              />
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
