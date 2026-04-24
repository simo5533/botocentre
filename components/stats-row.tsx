"use client"

import { motion } from "framer-motion"
import { CheckCircle2, FileText, CheckSquare } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"

const stats = [
  {
    label: "Taux de complétion",
    value: "87%",
    icon: CheckCircle2,
    trend: "+5%",
    description: "Progression ce mois",
  },
  {
    label: "Dossier administratif",
    value: "À jour",
    icon: FileText,
    trend: "✓",
    description: "Tous les documents",
  },
  {
    label: "Statut inscription",
    value: "Confirmée",
    icon: CheckSquare,
    trend: "✓",
    description: "Validée",
  },
]

function ProgressRing({ percentage }: { percentage: number }) {
  const radius = 40
  const circumference = 2 * Math.PI * radius
  const offset = circumference - (percentage / 100) * circumference

  return (
    <svg className="w-24 h-24 transform -rotate-90" viewBox="0 0 100 100">
      <circle
        cx="50"
        cy="50"
        r={radius}
        stroke="#E5E7EB"
        strokeWidth="8"
        fill="none"
      />
      <motion.circle
        cx="50"
        cy="50"
        r={radius}
        stroke="#10B981"
        strokeWidth="8"
        fill="none"
        strokeLinecap="round"
        strokeDasharray={circumference}
        initial={{ strokeDashoffset: circumference }}
        animate={{ strokeDashoffset: offset }}
        transition={{ duration: 1.5, ease: "easeOut" }}
      />
    </svg>
  )
}

export function StatsRow() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      {stats.map((stat, idx) => {
        const Icon = stat.icon
        return (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 + idx * 0.1 }}
            whileHover={{ y: -4 }}
          >
            <Card className="h-full hover:shadow-lg transition-shadow">
              <CardContent className="p-6">
                <div className="flex items-start justify-between mb-6">
                  <div className="flex-1">
                    <p className="text-xs font-semibold text-slate-600 uppercase tracking-wide mb-2">
                      {stat.label}
                    </p>
                    <div className="flex items-baseline gap-2 mb-2">
                      <p className="text-3xl font-bold text-slate-900">
                        {stat.value}
                      </p>
                      {stat.trend && (
                        <Badge variant="success" className="text-xs">
                          {stat.trend}
                        </Badge>
                      )}
                    </div>
                    <p className="text-xs text-slate-500">{stat.description}</p>
                  </div>
                  
                  <div className="w-12 h-12 rounded-xl bg-emerald-100 flex items-center justify-center">
                    <Icon className="w-6 h-6 text-emerald-600" />
                  </div>
                </div>
                
                {stat.label === "Taux de complétion" && (
                  <div className="flex items-center justify-center mt-4">
                    <div className="relative">
                      <ProgressRing percentage={87} />
                      <div className="absolute inset-0 flex items-center justify-center">
                        <span className="text-lg font-bold text-slate-900">87%</span>
                      </div>
                    </div>
                  </div>
                )}
                
                {stat.label !== "Taux de complétion" && (
                  <div className="mt-4 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: "100%" }}
                      transition={{ delay: 0.3 + idx * 0.1, duration: 1 }}
                      className="h-full bg-emerald-500 rounded-full"
                    />
                  </div>
                )}
              </CardContent>
            </Card>
          </motion.div>
        )
      })}
    </div>
  )
}
