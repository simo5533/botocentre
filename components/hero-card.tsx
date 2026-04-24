"use client"

import { motion } from "framer-motion"
import { useAuth } from "@/context/AuthContext"
import { Sparkles, ArrowRight } from "lucide-react"
import { Card, CardContent, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"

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
      <Card className="relative overflow-hidden border-emerald-200/50">
        {/* Subtle emerald gradient overlay */}
        <div className="absolute inset-0 bg-gradient-to-br from-emerald-50/50 via-white to-emerald-50/30" />
        
        <CardContent className="relative p-8 md:p-10">
          <div className="flex items-start justify-between gap-8 mb-8">
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-12 h-12 rounded-xl bg-emerald-100 flex items-center justify-center">
                  <Sparkles className="w-6 h-6 text-emerald-600" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-600">Tableau de bord</p>
                  <p className="text-xs text-slate-500">Portail étudiant</p>
                </div>
              </div>

              <CardTitle className="text-3xl md:text-4xl font-bold mb-4 text-slate-900">
                Bienvenue,{" "}
                <span className="text-emerald-600">
                  {student?.firstName}
                </span>
              </CardTitle>

              <CardDescription className="text-base text-slate-600 mb-8 max-w-2xl">
                Vous êtes inscrit en <strong className="text-slate-900">{student?.filiere}</strong> ({student?.annee}). 
                Utilisez cet assistant pour accéder à vos documents, générer des attestations et obtenir du support administratif.
              </CardDescription>

              <Button
                onClick={() => onStartChat?.()}
                className="group"
                variant="default"
                size="lg"
              >
                Commencer une discussion avec l'assistant IA
                <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" />
              </Button>
            </div>
          </div>

          {/* Stats Row */}
          <div className="grid grid-cols-3 gap-4 pt-6 border-t border-emerald-100">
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
                className="p-4 bg-emerald-50 rounded-xl border border-emerald-100 hover:bg-emerald-100 transition-colors"
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xl">{stat.icon}</span>
                  <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                </div>
                <p className="text-2xl font-bold text-slate-900 mb-1">{stat.value}</p>
                <p className="text-xs text-slate-600 font-medium">{stat.label}</p>
              </motion.div>
            ))}
          </div>
        </CardContent>
      </Card>
    </motion.div>
  )
}
