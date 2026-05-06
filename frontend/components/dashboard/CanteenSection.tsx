"use client"

import { useState, useEffect, useCallback } from "react"
import { motion } from "framer-motion"
import { UtensilsCrossed, Loader2, Calendar, Coins, CheckCircle, List } from "lucide-react"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { SectionHeader } from "@/components/ui/section-header"
import { DAY_NAMES } from "@/lib/canteen-utils"

type ReservationItem = { id: number; mealDate: string; subscriptionId: number | null }
type SubscriptionItem = { month: string; id: number }

export function CanteenSection() {
  const [menu, setMenu] = useState<Record<string, string>>({})
  const [weekStart, setWeekStart] = useState("")
  const [tariffs, setTariffs] = useState({ priceDay: 0, priceMonth: 0 })
  const [loading, setLoading] = useState(true)
  const [reservations, setReservations] = useState<ReservationItem[]>([])
  const [subscriptions, setSubscriptions] = useState<SubscriptionItem[]>([])
  const [reservationsLoading, setReservationsLoading] = useState(false)
  const [reserveType, setReserveType] = useState<"day" | "month">("day")
  const [mealDate, setMealDate] = useState("")
  const [month, setMonth] = useState("")
  const [reserving, setReserving] = useState(false)
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null)

  const fetchReservations = useCallback(() => {
    setReservationsLoading(true)
    fetch("/api/canteen/reservations", { credentials: "include" })
      .then((r) => r.json())
      .then((d) => {
        if (d.success && d.data) {
          setReservations(d.data.reservations ?? [])
          setSubscriptions(d.data.subscriptions ?? [])
        }
      })
      .catch(() => {})
      .finally(() => setReservationsLoading(false))
  }, [])

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    Promise.all([
      fetch("/api/canteen/menu", { credentials: "include" }).then((r) => r.json()),
      fetch("/api/canteen/tariffs", { credentials: "include" }).then((r) => r.json()),
    ])
      .then(([menuRes, tariffRes]) => {
        if (!cancelled && menuRes.success && menuRes.data) {
          setMenu(menuRes.data.menu ?? {})
          setWeekStart(menuRes.data.weekStart ?? "")
        }
        if (!cancelled && tariffRes.success && tariffRes.data) {
          setTariffs({ priceDay: tariffRes.data.priceDay ?? 0, priceMonth: tariffRes.data.priceMonth ?? 0 })
        }
      })
      .catch(() => {})
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [])

  useEffect(() => {
    fetchReservations()
  }, [fetchReservations])

  const minDate = (() => {
    const d = new Date()
    d.setDate(d.getDate() + 1)
    return d.toISOString().slice(0, 10)
  })()

  const handleReserve = () => {
    setReserving(true)
    setMessage(null)
    const body = reserveType === "day" ? { type: "day", mealDate } : { type: "month", month }
    fetch("/api/canteen/reservations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(body),
    })
      .then((r) => r.json())
      .then((d) => {
        if (d.success) {
          setMessage({ type: "success", text: d.data?.message ?? "Enregistré." })
          if (reserveType === "day") setMealDate("")
          if (reserveType === "month") setMonth("")
          fetchReservations()
        } else {
          setMessage({ type: "error", text: d.error ?? "Erreur" })
        }
      })
      .catch(() => setMessage({ type: "error", text: "Erreur réseau" }))
      .finally(() => setReserving(false))
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="space-y-6"
    >
      <SectionHeader
        icon={UtensilsCrossed}
        title="Cantine"
        description="Consultez le menu de la semaine, les tarifs et réservez (par jour ou par mois). Réservation à la journée : au moins 24 h à l'avance."
      />

      {loading ? (
        <Card>
          <CardContent className="flex items-center justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-slate-400" />
          </CardContent>
        </Card>
      ) : (
        <>
          <Card>
            <CardHeader className="pb-2">
              <h3 className="font-semibold flex items-center gap-2">
                <UtensilsCrossed className="w-5 h-5" />
                Menu de la semaine
                {weekStart && <span className="text-sm font-normal text-slate-500">(semaine du {weekStart})</span>}
              </h3>
            </CardHeader>
            <CardContent>
              {Object.keys(menu).length === 0 ? (
                <p className="text-slate-500 text-sm">Aucun menu renseigné pour cette semaine.</p>
              ) : (
                <ul className="space-y-2">
                  {[1, 2, 3, 4, 5, 6, 7].map((i) => {
                    const text = menu[String(i)]
                    if (!text) return null
                    return (
                      <li key={i} className="flex gap-2 text-sm">
                        <span className="font-medium text-slate-600 w-24">{DAY_NAMES[i] ?? `Jour ${i}`}</span>
                        <span className="text-slate-800">{text}</span>
                      </li>
                    )
                  })}
                </ul>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <h3 className="font-semibold flex items-center gap-2"><Coins className="w-5 h-5" /> Tarifs</h3>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-6">
                <div>
                  <p className="text-sm text-slate-600">Au repas (par jour)</p>
                  <p className="text-xl font-bold text-slate-900">{tariffs.priceDay.toFixed(2)} DH</p>
                </div>
                <div>
                  <p className="text-sm text-slate-600">Abonnement mois</p>
                  <p className="text-xl font-bold text-slate-900">{tariffs.priceMonth.toFixed(2)} DH</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <h3 className="font-semibold flex items-center gap-2"><List className="w-5 h-5" /> Mes réservations et abonnements</h3>
              <p className="text-sm text-slate-500">
                Vos abonnements mois et les jours où vous avez réservé un repas.
              </p>
            </CardHeader>
            <CardContent className="space-y-3">
              {reservationsLoading ? (
                <p className="text-sm text-slate-500 flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" /> Chargement…</p>
              ) : (
                <>
                  {subscriptions.length > 0 && (
                    <div>
                      <p className="text-xs font-medium text-slate-600 uppercase tracking-wide mb-1">Abonnements mois</p>
                      <ul className="flex flex-wrap gap-2">
                        {subscriptions.map((s) => (
                          <li key={s.id} className="inline-flex items-center rounded-md bg-blue-50 text-blue-800 px-2.5 py-1 text-sm">
                            {s.month}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {reservations.length > 0 && (
                    <div>
                      <p className="text-xs font-medium text-slate-600 uppercase tracking-wide mb-1">Réservations par jour ({reservations.length})</p>
                      <ul className="flex flex-wrap gap-2">
                        {reservations.map((r) => (
                          <li key={r.id} className="inline-flex items-center rounded-md bg-slate-100 text-slate-800 px-2.5 py-1 text-sm">
                            {r.mealDate}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {!reservationsLoading && subscriptions.length === 0 && reservations.length === 0 && (
                    <p className="text-sm text-slate-500">Aucune réservation ni abonnement pour le moment.</p>
                  )}
                </>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <h3 className="font-semibold flex items-center gap-2"><Calendar className="w-5 h-5" /> Réserver</h3>
              <p className="text-sm text-slate-500">
                Par jour : réservez au moins 24 h à l&apos;avance. Par mois : prenez l&apos;abonnement puis réservez chaque jour souhaité (toujours 24 h à l&apos;avance).
              </p>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-wrap gap-4">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="reserveType"
                    checked={reserveType === "day"}
                    onChange={() => setReserveType("day")}
                    className="rounded-full"
                  />
                  <span>Par jour</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="reserveType"
                    checked={reserveType === "month"}
                    onChange={() => setReserveType("month")}
                    className="rounded-full"
                  />
                  <span>Par mois (abonnement)</span>
                </label>
              </div>
              {reserveType === "day" && (
                <div className="flex items-center gap-2">
                  <label className="text-sm font-medium">Date du repas</label>
                  <input
                    type="date"
                    value={mealDate}
                    onChange={(e) => setMealDate(e.target.value)}
                    min={minDate}
                    className="rounded border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
              )}
              {reserveType === "month" && (
                <div className="flex items-center gap-2">
                  <label className="text-sm font-medium">Mois (YYYY-MM)</label>
                  <input
                    type="month"
                    value={month}
                    onChange={(e) => setMonth(e.target.value)}
                    className="rounded border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
              )}
              <Button
                onClick={handleReserve}
                disabled={reserving || (reserveType === "day" && !mealDate) || (reserveType === "month" && !month)}
              >
                {reserving ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle className="w-4 h-4" />}
                {reserving ? "Enregistrement…" : reserveType === "day" ? "Réserver ce jour" : "S'abonner au mois"}
              </Button>
              {message && (
                <p className={`text-sm ${message.type === "error" ? "text-red-600" : "text-blue-600"}`}>
                  {message.text}
                </p>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </motion.div>
  )
}
