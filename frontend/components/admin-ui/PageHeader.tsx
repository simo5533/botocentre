/**
 * PageHeader — titre + sous-titre + cartes d'action (maquette BotoSchool)
 */

"use client"

import { motion } from "framer-motion"
import { cn } from "@/lib/utils"
import { ServiceActionCard, type ServiceActionCardProps } from "./ServiceActionCard"

interface PageHeaderProps {
  title: React.ReactNode
  subtitle?: React.ReactNode
  /** Cartes d'action empilées (style maquette services) */
  actionCards?: ServiceActionCardProps[]
  /** Boutons classiques (desktop / pages simples) */
  actions?: React.ReactNode
  className?: string
}

export function PageHeader({ title, subtitle, actionCards, actions, className }: PageHeaderProps) {
  const hasActionCards = Boolean(actionCards?.length)

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: [0.2, 0.8, 0.2, 1] }}
      className={cn("mb-5 sm:mb-6", className)}
    >
      {/*
        Mobile : titre puis actions en pleine largeur.
        Desktop : titre à gauche, actions alignées à droite sur la même ligne.
      */}
      <div className={cn(!hasActionCards && "portal-page-header")}>
        <div className="min-w-0">
          <h1 className="admin-page-title">{title}</h1>
          {subtitle && <p className="admin-page-subtitle">{subtitle}</p>}
        </div>

        {actions && !hasActionCards && (
          <div className="portal-page-header-actions [&_button]:w-full sm:[&_button]:w-auto">
            {actions}
          </div>
        )}
      </div>

      {hasActionCards && (
        <div className="admin-service-actions mt-4 flex flex-col gap-3">
          {actionCards!.map((card, index) => (
            <ServiceActionCard key={card.title} {...card} index={index} />
          ))}
        </div>
      )}
    </motion.div>
  )
}
