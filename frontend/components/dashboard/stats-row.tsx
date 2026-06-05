"use client"

import { motion } from "framer-motion"
import { CheckCircle2, CheckSquare, FileText } from "lucide-react"
import { KPICard } from "@/frontend/components/admin-v2/KPICard"

const stats = [
  {
    label: "Taux de complétion",
    value: "87%",
    icon: CheckCircle2,
    description: "Progression ce mois",
    variant: "blue" as const,
  },
  {
    label: "Dossier administratif",
    value: "À jour",
    icon: FileText,
    description: "Tous les documents",
    variant: "purple" as const,
  },
  {
    label: "Statut inscription",
    value: "Confirmée",
    icon: CheckSquare,
    description: "Validée",
    variant: "orange" as const,
  },
]

export function StatsRow() {
  return (
    <div className="flex flex-col gap-[18px] sm:gap-5">
      {stats.map((stat, idx) => (
        <motion.div
          key={stat.label}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 + idx * 0.07 }}
        >
          <KPICard
            title={stat.label}
            value={stat.value}
            description={stat.description}
            variant={stat.variant}
            icon={stat.icon}
            index={idx}
          />
        </motion.div>
      ))}
    </div>
  )
}
