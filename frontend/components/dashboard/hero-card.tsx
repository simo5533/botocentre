"use client"

import { motion } from "framer-motion"
import { useAuth } from "@/context/AuthContext"
import { Sparkles, ArrowRight } from "lucide-react"
import { CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { StudentFeatherCard } from "@/frontend/components/portal/design/StudentFeatherCard"
import { PortalDashboardBookDeco } from "@/frontend/components/portal/design/PortalDashboardBookDeco"

type HeroCardProps = {
  onStartChat?: () => void
}

export function HeroCard({ onStartChat }: HeroCardProps) {
  const { student } = useAuth()

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
    >
      <StudentFeatherCard tone="blue" variant="primary" className="relative overflow-hidden">
        <PortalDashboardBookDeco variant="hero-light" />
        <div className="relative z-10 min-w-0 flex-1 px-4 py-4 sm:px-5 sm:py-5">
            <div className="mb-4 flex items-center gap-3">
              <div className="admin-service-icon-box-primary flex h-11 w-11 items-center justify-center rounded-xl sm:h-12 sm:w-12">
                <Sparkles className="h-6 w-6 text-blue-600" />
              </div>
              <div>
                <p className="text-sm font-semibold text-[#0B3A67]">Tableau de bord</p>
                <p className="text-xs text-blue-800/75">Portail étudiant</p>
              </div>
            </div>

            <CardTitle className="mb-3 text-2xl font-bold text-[#0B3A67] sm:text-3xl md:text-4xl">
              Bienvenue, <span className="text-blue-700">{student?.firstName}</span>
            </CardTitle>

            <CardDescription className="mb-6 max-w-2xl text-sm text-blue-900/80 sm:text-base">
              Vous êtes inscrit en <strong className="text-[#0B3A67]">{student?.filiere}</strong> (
              {student?.annee}). Utilisez cet assistant pour accéder à vos documents, générer des
              attestations et obtenir du support administratif.
            </CardDescription>

            <Button
              onClick={() => onStartChat?.()}
              className="group w-full bg-white text-blue-700 hover:bg-blue-50 sm:w-auto"
              variant="secondary"
              size="lg"
            >
              Commencer une discussion avec l&apos;assistant IA
              <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Button>
        </div>

        <div className="relative z-10 grid grid-cols-3 gap-3 border-t border-blue-200/40 px-4 pb-4 pt-4 sm:gap-4 sm:px-5 sm:pb-5">
          {[
            { label: "Documents", value: "12", icon: "📄" },
            { label: "Demandes", value: "3", icon: "📝" },
            { label: "Notifications", value: "2", icon: "🔔" },
          ].map((stat, idx) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 + idx * 0.1 }}
              className="rounded-xl border border-white/60 bg-white/85 p-3 backdrop-blur-sm sm:p-4"
            >
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xl" role="img" aria-label={stat.label}>
                  {stat.icon}
                </span>
                <div className="h-1.5 w-1.5 rounded-full bg-blue-500" />
              </div>
              <p className="mb-1 text-2xl font-bold text-slate-900">{stat.value}</p>
              <p className="text-xs font-medium text-slate-600">{stat.label}</p>
            </motion.div>
          ))}
        </div>
      </StudentFeatherCard>
    </motion.div>
  )
}
