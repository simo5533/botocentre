"use client"

import { useState } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { Calendar as CalendarIcon, BookOpen, FileEdit, Umbrella, GraduationCap, Lightbulb } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { SectionHeader } from "@/components/ui/section-header"

export function CalendarSection() {
  const [selectedEvent, setSelectedEvent] = useState<number | null>(null)
  
  const importantDates = [
    {
      date: "15 septembre 2024",
      title: "Rentrée académique",
      type: "event",
      category: "Rentrée",
      icon: BookOpen,
    },
    {
      date: "20-25 janvier 2025",
      title: "Examens du semestre 1",
      type: "exam",
      category: "Examens",
      icon: FileEdit,
    },
    {
      date: "15 janvier 2025",
      title: "Ouverture des inscriptions S2",
      type: "inscription",
      category: "Inscriptions",
      icon: GraduationCap,
    },
    {
      date: "1-5 février 2025",
      title: "Vacances d'hiver",
      type: "holiday",
      category: "Vacances",
      icon: Umbrella,
    },
    {
      date: "15-20 juin 2025",
      title: "Examens du semestre 2",
      type: "exam",
      category: "Examens",
      icon: FileEdit,
    },
    {
      date: "1-15 juillet 2025",
      title: "Inscriptions pour l'année suivante",
      type: "inscription",
      category: "Inscriptions",
      icon: GraduationCap,
    },
  ]

  const getCategoryBadge = (category: string) => {
    switch (category) {
      case "Rentrée":
        return "default"
      case "Examens":
        return "destructive"
      case "Inscriptions":
        return "secondary"
      case "Vacances":
        return "success"
      default:
        return "outline"
    }
  }

  return (
    <div className="space-y-6">
      {/* Section Header */}
      <SectionHeader
        icon={CalendarIcon}
        title="Calendrier Académique"
        description="Consultez les dates importantes de l'année académique : examens, inscriptions, vacances, etc."
      />

      {/* Current Period */}
      <Card>
        <CardContent className="p-6">
          <h3 className="text-lg font-semibold text-slate-900 mb-6">Période actuelle</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <motion.div
              whileHover={{ y: -2 }}
              className="p-4 bg-emerald-50 rounded-xl border border-emerald-100"
            >
              <p className="text-xs text-slate-600 mb-2 font-medium">Semestre en cours</p>
              <p className="text-2xl font-bold text-slate-900 mb-1">Semestre 1</p>
              <p className="text-sm text-slate-600">Septembre 2024 - Janvier 2025</p>
            </motion.div>
            <motion.div
              whileHover={{ y: -2 }}
              className="p-4 bg-emerald-50 rounded-xl border border-emerald-100"
            >
              <p className="text-xs text-slate-600 mb-2 font-medium">Prochaine période</p>
              <p className="text-2xl font-bold text-slate-900 mb-1">Semestre 2</p>
              <p className="text-sm text-slate-600">Février 2025 - Juin 2025</p>
            </motion.div>
          </div>
        </CardContent>
      </Card>

      {/* Important Dates */}
      <Card>
        <CardContent className="p-6">
          <h3 className="text-lg font-semibold text-slate-900 mb-6">Dates importantes</h3>
          <div className="space-y-3">
            {importantDates.map((event, idx) => {
              const Icon = event.icon
              return (
                <motion.div
                  key={idx}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: idx * 0.05 }}
                  whileHover={{ y: -2 }}
                >
                  <Card
                    className="cursor-pointer hover:shadow-lg transition-shadow"
                    onClick={() => setSelectedEvent(selectedEvent === idx ? null : idx)}
                  >
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex items-center gap-3 flex-1">
                          <div className="w-10 h-10 rounded-xl bg-emerald-100 flex items-center justify-center flex-shrink-0">
                            <Icon className="w-5 h-5 text-emerald-600" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-2">
                              <Badge variant={getCategoryBadge(event.category) as any} className="text-xs">
                                {event.category}
                              </Badge>
                            </div>
                            <p className="text-sm font-semibold text-slate-900 mb-1">{event.title}</p>
                            <p className="text-xs text-slate-600">{event.date}</p>
                          </div>
                        </div>
                      </div>
                      <AnimatePresence>
                        {selectedEvent === idx && (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: "auto" }}
                            exit={{ opacity: 0, height: 0 }}
                            className="mt-3 pt-3 border-t border-emerald-100"
                          >
                            <p className="text-xs text-slate-600 leading-relaxed">
                              {event.type === "exam" && "Préparez-vous bien et consultez votre emploi du temps pour les salles d'examen."}
                              {event.type === "inscription" && "Assurez-vous d'avoir tous les documents nécessaires. Consultez la section Inscriptions pour plus de détails."}
                              {event.type === "holiday" && "Profitez de cette pause bien méritée !"}
                              {event.type === "event" && "Marque le début de l'année académique. Bonne rentrée !"}
                            </p>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </CardContent>
                  </Card>
                </motion.div>
              )
            })}
          </div>
        </CardContent>
      </Card>

      {/* Info Card */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
      >
        <Card className="bg-emerald-50 border-emerald-200">
          <CardContent className="p-6">
            <div className="flex items-start gap-4">
              <div className="w-10 h-10 rounded-xl bg-emerald-100 flex items-center justify-center flex-shrink-0">
                <Lightbulb className="w-5 h-5 text-emerald-600" />
              </div>
              <p className="text-sm text-slate-700">
                💡 Pour des informations détaillées sur les horaires de cours, consultez votre emploi du temps sur le portail étudiant officiel.
              </p>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  )
}
