"use client"
import { memo } from "react"
import { motion } from "framer-motion"

const stats = [
  {
    label: "Taux de complétion",
    value: "87%",
    icon: "✓",
    color: "from-green-500 to-emerald-500",
  },
  {
    label: "Dossier administratif",
    value: "À jour",
    icon: "📋",
    color: "from-blue-500 to-cyan-500",
  },
  {
    label: "Statut inscription",
    value: "Confirmée",
    icon: "✅",
    color: "from-primary to-secondary",
  },
]

export const StatsRow = memo(function StatsRow() {
  return (
    <section aria-label="Statistiques du profil étudiant">
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 md:gap-6">
        {stats.map((stat, idx) => (
          <motion.article
            key={stat.label}
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.2 + idx * 0.1 }}
            whileHover={{ y: -5 }}
            className={`card-base p-5 md:p-6 overflow-hidden relative group hover-lift`}
            role="article"
            aria-labelledby={`stat-${idx}-label`}
          >
          {/* Background Gradient */}
          <div
            className={`absolute inset-0 bg-gradient-to-r ${stat.color} opacity-0 group-hover:opacity-5 smooth-transition`}
          />

          <div className="relative z-10">
            <div className="flex items-center justify-between mb-3">
              <p id={`stat-${idx}-label`} className="text-sm font-medium text-text-secondary">{stat.label}</p>
              <span className="text-2xl" aria-hidden="true">{stat.icon}</span>
            </div>
            <p className="text-2xl md:text-3xl font-bold gradient-text" aria-label={`${stat.label} : ${stat.value}`}>{stat.value}</p>
          </div>
        </motion.article>
      ))}
    </div>
    </section>
  )
})
