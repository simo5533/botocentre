"use client"
import { memo, useMemo } from "react"
import { motion } from "framer-motion"
import { useStudent } from "@/hooks/useStudent"

export const HeroCard = memo(function HeroCard() {
  const { data: student } = useStudent()
  
  const stats = useMemo(() => [
    { label: "Documents", value: "12", icon: "📄" },
    { label: "Demandes", value: "3", icon: "📝" },
    { label: "Notifications", value: "2", icon: "🔔" },
  ], [])

  return (
    <motion.section
      initial={{ y: 20, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ delay: 0.2, duration: 0.6 }}
      className="card-base p-6 md:p-8 lg:p-12 overflow-hidden relative"
      aria-labelledby="hero-title"
    >
      {/* Gradient Background */}
      <div className="absolute inset-0 grad-accent opacity-5" />

      <div className="relative z-10">
        <motion.h2
          id="hero-title"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="text-3xl sm:text-4xl md:text-5xl font-bold mb-4"
        >
          <span className="gradient-text">Bienvenue</span>
          <span className="text-text mx-3">à</span>
          <span className="gradient-text">{student?.firstName}</span>
        </motion.h2>

        <motion.p
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="text-text-secondary text-lg mb-8 max-w-2xl"
        >
          Vous êtes inscrit en {student?.filiere} ({student?.annee}). Utilisez cet assistant pour accéder à vos
          documents, générer des attestations et obtenir du support administratif.
        </motion.p>

        {/* Stats - Demo indicators (Phase 3: could be calculated from real data) */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 md:gap-6" role="list" aria-label="Statistiques rapides">
          {stats.map((stat, idx) => (
            <motion.div
              key={stat.label}
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.5 + idx * 0.1 }}
              className="glass p-4 text-center"
              role="listitem"
            >
              <div className="text-3xl mb-2">{stat.icon}</div>
              <p className="text-2xl font-bold text-primary">{stat.value}</p>
              <p className="text-xs text-text-secondary">{stat.label}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </motion.section>
  )
})
