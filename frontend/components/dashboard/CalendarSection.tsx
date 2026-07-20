"use client"

import { useState, useEffect, useMemo } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { Calendar as CalendarIcon, BookOpen, FileEdit, Umbrella, GraduationCap, Lightbulb, CalendarClock, Bus } from "lucide-react"
import { ExcursionCard } from "@/frontend/components/calendar/ExcursionCard"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { SectionHeader } from "@/components/ui/section-header"
import { buildScheduleTimeAxis, timeToRowIndex } from "@/lib/schedule-config"

interface ApiEvent {
  id: number
  title: string
  date: string
  type: string
  category: string
  description: string | null
  imageUrl: string | null
  price: string | null
  location: string | null
  meetingPoint: string | null
  details: string | null
  sortOrder: number
}

interface ScheduleSlot {
  id: number
  dayOfWeek: number
  startTime: string
  endTime: string
  subject: string
  room: string | null
}

const DAYS = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi"] as const

const typeToIcon: Record<string, typeof BookOpen> = {
  event: BookOpen,
  exam: FileEdit,
  inscription: GraduationCap,
  holiday: Umbrella,
  semester: CalendarIcon,
  excursion: Bus,
}

export function CalendarSection() {
  const [selectedEvent, setSelectedEvent] = useState<number | null>(null)
  const [events, setEvents] = useState<ApiEvent[]>([])
  const [loading, setLoading] = useState(true)
  const [scheduleSlots, setScheduleSlots] = useState<ScheduleSlot[]>([])
  const [className, setClassName] = useState<string | null>(null)
  const [loadingSchedule, setLoadingSchedule] = useState(true)

  useEffect(() => {
    fetch("/api/calendar/events", { credentials: "include" })
      .then((res) => res.json())
      .then((data) => {
        if (data.success && Array.isArray(data.data)) setEvents(data.data)
      })
      .catch(() => setEvents([]))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    fetch("/api/student/schedule", { credentials: "include" })
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.data) {
          setScheduleSlots(Array.isArray(data.data.slots) ? data.data.slots : [])
          setClassName(data.data.className ?? null)
        }
      })
      .catch(() => setScheduleSlots([]))
      .finally(() => setLoadingSchedule(false))
  }, [])

  const semesterEvents = events.filter((e) => e.type === "semester")
  const excursionEvents = events.filter((e) => e.type === "excursion")
  const importantDates = events.filter((e) => e.type !== "semester" && e.type !== "excursion")
  const scheduleTimeAxis = useMemo(() => buildScheduleTimeAxis(scheduleSlots), [scheduleSlots])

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

  const getDefaultDescription = (type: string) => {
    switch (type) {
      case "exam":
        return "Préparez-vous bien et consultez votre emploi du temps pour les salles d'examen."
      case "inscription":
        return "Assurez-vous d'avoir tous les documents nécessaires. Consultez la section Inscriptions pour plus de détails."
      case "holiday":
        return "Profitez de cette pause bien méritée !"
      case "event":
        return "Marque le début de l'année académique. Bonne rentrée !"
      case "excursion":
        return "Sortie scolaire organisée par l'établissement. Cliquez pour voir les détails."
      default:
        return ""
    }
  }

  return (
    <div className="space-y-6">
      <SectionHeader
        icon={CalendarIcon}
        title="Calendrier Académique"
        description="Consultez les dates importantes de l'année académique : examens, inscriptions, vacances, etc."
      />

      {/* Current Period (semester events from admin) */}
      {(semesterEvents.length > 0 || loading) && (
        <Card>
          <CardContent className="p-6">
            <h3 className="text-lg font-semibold text-slate-900 mb-6">Période actuelle</h3>
            {loading ? (
              <div className="text-center py-4 text-slate-500 text-sm">Chargement...</div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {semesterEvents.slice(0, 2).map((ev, i) => (
                  <motion.div
                    key={ev.id}
                    whileHover={{ y: -2 }}
                    className="p-4 bg-blue-50 rounded-xl border border-blue-100"
                  >
                    <p className="text-xs text-slate-600 mb-2 font-medium">
                      {i === 0 ? "Semestre en cours" : "Prochaine période"}
                    </p>
                    <p className="text-2xl font-bold text-slate-900 mb-1">{ev.title}</p>
                    <p className="text-sm text-slate-600">{ev.date}</p>
                  </motion.div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Emploi du temps (classe de l'étudiant) */}
      <Card>
        <CardContent className="p-6">
          <h3 className="text-lg font-semibold text-slate-900 mb-2 flex items-center gap-2">
            <CalendarClock className="w-5 h-5 text-blue-600" />
            Votre emploi du temps
            {className && (
              <span className="text-sm font-normal text-slate-600">— {className}</span>
            )}
          </h3>
          {loadingSchedule ? (
            <div className="text-center py-6 text-slate-500 text-sm">Chargement...</div>
          ) : !className ? (
            <p className="text-sm text-slate-500 py-4">
              Vous n&apos;êtes pas assigné à une classe. L&apos;emploi du temps apparaîtra ici une fois assigné.
            </p>
          ) : scheduleSlots.length === 0 ? (
            <p className="text-sm text-slate-500 py-4">Aucun créneau défini pour votre classe.</p>
          ) : (
            <div className="overflow-x-auto rounded-lg border border-slate-200 mt-2">
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr className="bg-slate-100">
                    <th className="w-16 border-b border-r border-slate-200 p-2 text-left font-medium text-slate-600">
                      Heure
                    </th>
                    {DAYS.map((d) => (
                      <th key={d} className="border-b border-slate-200 p-2 text-center font-medium text-slate-600">
                        {d}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {scheduleTimeAxis.map((timeLabel, rowIndex) => (
                    <tr key={timeLabel} className="border-b border-slate-100 last:border-b-0">
                      <td className="border-r border-slate-200 p-1.5 text-slate-500 font-medium w-16">
                        {timeLabel}
                      </td>
                      {DAYS.map((_dayLabel, dayIndex) => {
                        const slot = scheduleSlots.find(
                          (s) =>
                            s.dayOfWeek === dayIndex &&
                            rowIndex >= timeToRowIndex(s.startTime, scheduleTimeAxis) &&
                            rowIndex < timeToRowIndex(s.endTime, scheduleTimeAxis)
                        )
                        const isStart = slot && rowIndex === timeToRowIndex(slot.startTime, scheduleTimeAxis)
                        if (slot && !isStart) return null
                        if (slot && isStart) {
                          const rowSpan = Math.max(
                            1,
                            timeToRowIndex(slot.endTime, scheduleTimeAxis) -
                              timeToRowIndex(slot.startTime, scheduleTimeAxis)
                          )
                          return (
                            <td
                              key={dayIndex}
                              rowSpan={rowSpan}
                              className="border-r border-slate-200 p-0 align-top last:border-r-0"
                            >
                              <div className="flex h-full min-h-[2.5rem] flex-col rounded bg-blue-500/90 p-2 text-white shadow-sm">
                                <span className="font-semibold">{slot.subject}</span>
                                {slot.room && <span className="text-xs opacity-95">{slot.room}</span>}
                                <span className="text-xs opacity-90">
                                  {slot.startTime} – {slot.endTime}
                                </span>
                              </div>
                            </td>
                          )
                        }
                        return (
                          <td key={dayIndex} className="border-r border-slate-100 p-1.5 last:border-r-0" />
                        )
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Excursions et sorties */}
      {(excursionEvents.length > 0 || loading) && (
        <Card className="border-emerald-100">
          <CardContent className="p-6">
            <h3 className="text-lg font-semibold text-slate-900 mb-2 flex items-center gap-2">
              <Bus className="w-5 h-5 text-emerald-600" />
              Excursions et sorties
            </h3>
            <p className="text-sm text-slate-600 mb-4">
              Sorties scolaires : destination, prix et informations pratiques.
            </p>
            {loading ? (
              <motion.div className="text-center py-6 text-slate-500 text-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                Chargement...
              </motion.div>
            ) : (
              <div className="space-y-3">
                {excursionEvents.map((event, idx) => (
                  <motion.div
                    key={event.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.05 }}
                  >
                    <ExcursionCard event={event} defaultExpanded={idx === 0} />
                  </motion.div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Important Dates */}
      <Card>
        <CardContent className="p-6">
          <h3 className="text-lg font-semibold text-slate-900 mb-6">Dates importantes</h3>
          {loading ? (
            <div className="text-center py-8 text-slate-500 text-sm">Chargement...</div>
          ) : importantDates.length === 0 ? (
            <div className="text-center py-8 text-slate-500 text-sm">
              Aucune date pour le moment. Les dates sont gérées par l'administration.
            </div>
          ) : (
            <div className="space-y-3">
              {importantDates.map((event, idx) => {
                const Icon = typeToIcon[event.type] ?? BookOpen
                return (
                  <motion.div
                    key={event.id}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: idx * 0.05 }}
                    whileHover={{ y: -2 }}
                  >
                    <Card
                      className="cursor-pointer hover:shadow-lg transition-shadow"
                      onClick={() =>
                        setSelectedEvent(selectedEvent === event.id ? null : event.id)
                      }
                    >
                      <CardContent className="p-4">
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex items-center gap-3 flex-1">
                            <div className="w-10 h-10 rounded-xl bg-blue-100 flex items-center justify-center flex-shrink-0">
                              <Icon className="w-5 h-5 text-blue-600" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 mb-2">
                                <Badge
                                  variant={getCategoryBadge(event.category) as "default" | "destructive" | "secondary" | "success" | "outline"}
                                  className="text-xs"
                                >
                                  {event.category}
                                </Badge>
                              </div>
                              <p className="text-sm font-semibold text-slate-900 mb-1">
                                {event.title}
                              </p>
                              <p className="text-xs text-slate-600">{event.date}</p>
                            </div>
                          </div>
                        </div>
                        <AnimatePresence>
                          {selectedEvent === event.id && (
                            <motion.div
                              initial={{ opacity: 0, height: 0 }}
                              animate={{ opacity: 1, height: "auto" }}
                              exit={{ opacity: 0, height: 0 }}
                              className="mt-3 pt-3 border-t border-blue-100"
                            >
                              <p className="text-xs text-slate-600 leading-relaxed">
                                {event.description ||
                                  getDefaultDescription(event.type)}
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
          )}
        </CardContent>
      </Card>

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
      >
        <Card className="bg-blue-50 border-blue-200">
          <CardContent className="p-6">
            <div className="flex items-start gap-4">
              <div className="w-10 h-10 rounded-xl bg-blue-100 flex items-center justify-center flex-shrink-0">
                <Lightbulb className="w-5 h-5 text-blue-600" />
              </div>
              <p className="text-sm text-slate-700">
                💡 Pour des informations détaillées sur les horaires de cours, consultez votre
                emploi du temps sur le portail étudiant officiel.
              </p>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  )
}
