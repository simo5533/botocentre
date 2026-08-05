"use client"

import { usePathname, useSearchParams } from "next/navigation"
import { PortalServicesDrawer } from "@/frontend/components/portal/PortalServicesDrawer"
import { MessagesClasseNavLabel } from "@/frontend/components/MessagesClasseNavLabel"
import {
  STUDENT_DASHBOARD_NAV,
  isStudentNavEntryActive,
  studentNavHref,
} from "@/lib/student-dashboard-nav"

type Props = {
  className?: string
  sticky?: boolean
}

export function StudentMobileNav({ className, sticky = true }: Props) {
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const searchSection = searchParams.get("section")

  return (
    <PortalServicesDrawer
      items={STUDENT_DASHBOARD_NAV.map((entry) => {
        const active = isStudentNavEntryActive(entry, pathname, searchSection)
        return {
          key: entry.id,
          label: entry.label,
          labelContent:
            entry.section === "class" ? (
              <MessagesClasseNavLabel
                isActive={active}
                className={
                  active
                    ? "text-sm font-semibold text-white"
                    : "text-sm font-semibold text-[#102A63]"
                }
              />
            ) : undefined,
          href: studentNavHref(entry),
          icon: entry.icon,
          active,
          colorKey: `${entry.id} ${entry.label}`,
        }
      })}
      variant="student"
      serviceRole="student"
      logoHref="/dashboard"
      drawerLabel="Services du portail élève"
      sticky={sticky}
      className={className}
    />
  )
}
