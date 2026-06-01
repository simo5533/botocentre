/**
 * PageHeader — titre + sous-titre + cartes d'action (maquette BoToSchool)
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
  return (
    <motion.div
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      className={cn("mb-5 space-y-4 sm:mb-6", className)}
    >
      <div className="min-w-0">
        <h1 className="admin-page-title">{title}</h1>
        {subtitle && <p className="admin-page-subtitle">{subtitle}</p>}
      </div>

      {actionCards && actionCards.length > 0 && (
        <div className="admin-service-actions flex flex-col gap-3">
          {actionCards.map((card, index) => (
            <ServiceActionCard key={card.title} {...card} index={index} />
          ))}
        </div>
      )}

      {actions && !actionCards?.length && (
        <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:flex-wrap sm:items-center sm:justify-end [&_button]:w-full sm:[&_button]:w-auto">
          {actions}
        </div>
      )}
    </motion.div>
  )
}
