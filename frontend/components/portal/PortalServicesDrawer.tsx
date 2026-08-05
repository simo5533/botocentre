"use client"

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react"
import { createPortal } from "react-dom"
import { Menu } from "lucide-react"
import type { LucideIcon } from "lucide-react"
import { motion, AnimatePresence } from "framer-motion"
import { StudentServicesDrawerHeader } from "@/frontend/components/portal/StudentServicesDrawerHeader"
import { ServiceMenuCard } from "@/frontend/components/portal/ServiceMenuCard"
import { resolveServiceMenuColor } from "@/lib/service-menu-card"
import { cn } from "@/lib/utils"

export type PortalDrawerItem = {
  key: string
  label: string
  /** Libellé enrichi (badge de messages non lus, etc.) */
  labelContent?: ReactNode
  href: string
  icon: LucideIcon
  active: boolean
  /** Clé de couleur si le libellé affiché n'est pas représentatif */
  colorKey?: string
}

export type PortalDrawerVariant = "student" | "parent" | "teacher" | "admin"
export type PortalDrawerRole = "student" | "parent" | "prof" | "admin"

interface PortalServicesDrawerProps {
  items: PortalDrawerItem[]
  variant: PortalDrawerVariant
  serviceRole: PortalDrawerRole
  logoHref: string
  /** Libellé du dialogue pour les lecteurs d'écran */
  drawerLabel: string
  triggerLabel?: string
  /**
   * `true` : barre collante sous l'en-tête (gabarit mobile unifié du portail).
   * `false` : bouton dans le flux de la page.
   */
  sticky?: boolean
  className?: string
}

/**
 * Menu « Tous les services » du portail — déclencheur mobile + tiroir latéral.
 *
 * Source unique pour les espaces Élève, Parent, Professeur et Administration :
 * même gabarit, même hauteur, même animation, même comportement clavier.
 */
export function PortalServicesDrawer({
  items,
  variant,
  serviceRole,
  logoHref,
  drawerLabel,
  triggerLabel = "Tous les services",
  sticky = true,
  className,
}: PortalServicesDrawerProps) {
  const [open, setOpen] = useState(false)
  const [mounted, setMounted] = useState(false)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLElement>(null)

  useEffect(() => {
    setMounted(true)
  }, [])

  const close = useCallback(() => setOpen(false), [])

  useEffect(() => {
    if (typeof window === "undefined" || !open) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = "hidden"
    return () => {
      document.body.style.overflow = previousOverflow || ""
    }
  }, [open])

  // Escape ferme le tiroir, et le focus revient sur le déclencheur.
  useEffect(() => {
    if (!open) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.stopPropagation()
        close()
      }
    }
    document.addEventListener("keydown", onKeyDown)
    return () => document.removeEventListener("keydown", onKeyDown)
  }, [open, close])

  useEffect(() => {
    if (open) {
      panelRef.current?.focus()
    } else if (mounted) {
      triggerRef.current?.focus({ preventScroll: true })
    }
    // `mounted` évite de voler le focus au premier rendu.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  const drawer =
    mounted &&
    createPortal(
      <AnimatePresence>
        {open && (
          <>
            <motion.div
              key="portal-services-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              className="fixed inset-0 z-[80] bg-[rgba(16,42,67,0.45)] backdrop-blur-sm"
              onClick={close}
              aria-hidden
            />
            <motion.aside
              key="portal-services-drawer"
              ref={panelRef}
              tabIndex={-1}
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", stiffness: 380, damping: 32 }}
              className={cn(
                "services-sidebar portal-sidebar-dark portal-mobile-drawer bs-depth-3",
                `services-sidebar-${serviceRole}`,
                "fixed inset-y-0 left-0 z-[90] flex h-dvh w-[min(100%,20rem)] max-w-full flex-col outline-none safe-top safe-bottom",
              )}
              role="dialog"
              aria-modal="true"
              aria-label={drawerLabel}
            >
              <StudentServicesDrawerHeader onClose={close} logoHref={logoHref} />
              <nav className="service-menu-nav portal-scroll-y min-h-0 flex-1 p-3 safe-bottom">
                {items.map((entry) => (
                  <ServiceMenuCard
                    key={entry.key}
                    label={entry.label}
                    labelContent={entry.labelContent}
                    icon={entry.icon}
                    href={entry.href}
                    active={entry.active}
                    color={resolveServiceMenuColor(entry.colorKey ?? entry.label)}
                    variant={variant}
                    onClick={close}
                  />
                ))}
              </nav>
            </motion.aside>
          </>
        )}
      </AnimatePresence>,
      document.body,
    )

  const trigger = (
    <button
      ref={triggerRef}
      type="button"
      onClick={() => setOpen(true)}
      className="portal-mobile-navbar-trigger"
      aria-haspopup="dialog"
      aria-expanded={open}
    >
      <Menu className="h-5 w-5 shrink-0" aria-hidden />
      {triggerLabel}
    </button>
  )

  if (sticky) {
    return (
      <div className={cn("portal-mobile-navbar lg:hidden", className)}>
        {trigger}
        {drawer}
      </div>
    )
  }

  return (
    <div className={cn("mb-4 lg:hidden", className)}>
      {trigger}
      {drawer}
    </div>
  )
}
