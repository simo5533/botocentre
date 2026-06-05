"use client"

import { motion } from "framer-motion"
import { useAuth } from "@/context/AuthContext"
import { Sparkles, ArrowRight } from "lucide-react"
import { CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { StudentFeatherCard } from "@/frontend/components/portal/design/StudentFeatherCard"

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
      <StudentFeatherCard tone="blue">
        <div className="flex items-start justify-between gap-6">
          <div className="min-w-0 flex-1">
            <div className="mb-6 flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-100">
                <Sparkles className="h-6 w-6 text-blue-600" />
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-600">Tableau de bord</p>
                <p className="text-xs text-slate-500">Portail étudiant</p>
              </div>
            </div>

            <CardTitle className="mb-4 text-3xl font-bold text-slate-900 md:text-4xl">
              Bienvenue, <span className="text-blue-600">{student?.firstName}</span>
            </CardTitle>

            <CardDescription className="mb-8 max-w-2xl text-base text-slate-600">
              Vous êtes inscrit en <strong className="text-slate-900">{student?.filiere}</strong> (
              {student?.annee}). Utilisez cet assistant pour accéder à vos documents, générer des
              attestations et obtenir du support administratif.
            </CardDescription>

            <Button onClick={() => onStartChat?.()} className="group" variant="default" size="lg">
              Commencer une discussion avec l&apos;assistant IA
              <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Button>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-3 gap-4 border-t border-blue-100/80 pt-6">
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
              className="rounded-xl border border-blue-100 bg-white/70 p-4 backdrop-blur-sm"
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
