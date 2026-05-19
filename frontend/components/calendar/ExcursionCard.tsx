"use client"

import { useState } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { Bus, MapPin, Banknote, Users } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { formatPriceLabel } from "@/lib/calendar/format-event"

export type ExcursionEvent = {
  id: number
  title: string
  date: string
  description: string | null
  imageUrl: string | null
  price: string | null
  location: string | null
  meetingPoint: string | null
  details: string | null
}

type Props = {
  event: ExcursionEvent
  defaultExpanded?: boolean
}

export function ExcursionCard({ event, defaultExpanded = false }: Props) {
  const [expanded, setExpanded] = useState(defaultExpanded)
  const priceLabel = formatPriceLabel(event.price)

  return (
    <motion.div whileHover={{ y: -2 }}>
      <Card
        className="overflow-hidden cursor-pointer hover:shadow-lg transition-shadow border-emerald-100"
        onClick={() => setExpanded((v) => !v)}
      >
        {event.imageUrl && (
          <motion.img
            src={event.imageUrl}
            alt={event.title}
            className="w-full h-44 object-cover bg-slate-100"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
          />
        )}
        <CardContent className="p-4">
          <motion.div layout className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-100 flex items-center justify-center flex-shrink-0">
              <Bus className="w-5 h-5 text-emerald-700" />
            </div>
            <motion.div layout className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2 mb-1">
                <Badge variant="success" className="text-xs">
                  Sortie / Excursion
                </Badge>
                {priceLabel && (
                  <Badge variant="outline" className="text-xs gap-1 border-emerald-200 text-emerald-800">
                    <Banknote className="w-3 h-3" />
                    {priceLabel}
                  </Badge>
                )}
              </div>
              <p className="text-sm font-semibold text-slate-900">{event.title}</p>
              <p className="text-xs text-slate-600 mt-0.5">{event.date}</p>
              {event.location && (
                <p className="text-xs text-slate-600 mt-1 flex items-center gap-1">
                  <MapPin className="w-3 h-3 shrink-0 text-emerald-600" />
                  {event.location}
                </p>
              )}
            </motion.div>
          </motion.div>

          <AnimatePresence>
            {expanded && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="mt-3 pt-3 border-t border-emerald-100 space-y-2 text-xs text-slate-700"
              >
                {event.description && (
                  <p className="leading-relaxed font-medium text-slate-800">{event.description}</p>
                )}
                {event.meetingPoint && (
                  <p className="flex items-start gap-1.5">
                    <Users className="w-3.5 h-3.5 mt-0.5 shrink-0 text-emerald-600" />
                    <span>
                      <span className="font-medium">Rendez-vous :</span> {event.meetingPoint}
                    </span>
                  </p>
                )}
                {event.details && (
                  <p className="leading-relaxed whitespace-pre-wrap">{event.details}</p>
                )}
                {!event.description && !event.meetingPoint && !event.details && (
                  <p className="text-slate-500 italic">
                    Consultez l&apos;administration pour le programme détaillé de cette sortie.
                  </p>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </CardContent>
      </Card>
    </motion.div>
  )
}
