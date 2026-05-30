/**
 * Admin – Cantine : menu hebdomadaire, tarifs, réservations (effectifs par jour)
 */

"use client"

import { useState, useEffect } from "react"
import { Loader2, Save, Calendar, Users, Coins, CalendarDays, Download } from "lucide-react"
import { Button } from "@/frontend/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/frontend/components/ui/card"
import { Input } from "@/frontend/components/ui/input"
import { Label } from "@/frontend/components/ui/label"
import { DAY_NAMES } from "@/lib/canteen-utils"
import { PageHeader } from "@/frontend/components/admin-ui/PageHeader"

export default function AdminCanteenPage() {
  const [menuWeekStart, setMenuWeekStart] = useState("")
  const [menuDays, setMenuDays] = useState<Record<string, string>>({})
  const [menuSaving, setMenuSaving] = useState(false)
  const [priceDay, setPriceDay] = useState(0)
  const [priceMonth, setPriceMonth] = useState(0)
  const [tariffSaving, setTariffSaving] = useState(false)
  const [reservFrom, setReservFrom] = useState("")
  const [reservTo, setReservTo] = useState("")
  const [reservations, setReservations] = useState<{ date: string; count: number; students: { id: number; firstName: string; lastName: string }[] }[]>([])
  const [reservationsByMonth, setReservationsByMonth] = useState<{ month: string; countReservations: number; countSubscriptions: number }[]>([])
  const [reservLoading, setReservLoading] = useState(false)
  const [exportLoading, setExportLoading] = useState(false)

  useEffect(() => {
    const m = new Date()
    m.setDate(m.getDate() - m.getDay() + (m.getDay() === 0 ? -6 : 1))
    setMenuWeekStart(m.toISOString().slice(0, 10))
    setReservFrom(new Date().toISOString().slice(0, 10))
    const t = new Date()
    t.setDate(t.getDate() + 14)
    setReservTo(t.toISOString().slice(0, 10))
  }, [])

  useEffect(() => {
    if (!reservFrom || !reservTo) return
    setReservLoading(true)
    fetch(`/api/admin/canteen/reservations?from=${reservFrom}&to=${reservTo}`, { credentials: "include" })
      .then((r) => r.json())
      .then((d) => {
        if (d.success) {
          setReservations(Array.isArray(d.data?.summary) ? d.data.summary : [])
          setReservationsByMonth(Array.isArray(d.data?.summaryByMonth) ? d.data.summaryByMonth : [])
        } else {
          setReservations([])
          setReservationsByMonth([])
        }
      })
      .catch(() => {
        setReservations([])
        setReservationsByMonth([])
      })
      .finally(() => setReservLoading(false))
  }, [reservFrom, reservTo])

  useEffect(() => {
    if (!menuWeekStart) return
    fetch(`/api/admin/canteen/menu?weekStart=${menuWeekStart}`, { credentials: "include" })
      .then((r) => r.json())
      .then((d) => {
        if (d.success && d.data?.current?.menu) {
          try {
            const parsed = typeof d.data.current.menu === "string" ? JSON.parse(d.data.current.menu) : d.data.current.menu
            setMenuDays(parsed)
          } catch {
            setMenuDays({})
          }
        } else {
          const empty: Record<string, string> = {}
          for (let i = 1; i <= 7; i++) empty[String(i)] = ""
          setMenuDays(empty)
        }
      })
      .catch(() => setMenuDays({}))
  }, [menuWeekStart])

  useEffect(() => {
    fetch("/api/admin/canteen/tariffs", { credentials: "include" })
      .then((r) => r.json())
      .then((d) => {
        if (d.success && d.data) {
          setPriceDay(d.data.priceDay ?? 0)
          setPriceMonth(d.data.priceMonth ?? 0)
        }
      })
      .catch(() => {})
  }, [])

  const saveMenu = () => {
    setMenuSaving(true)
    fetch("/api/admin/canteen/menu", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ weekStart: menuWeekStart, menu: menuDays }),
    })
      .then((r) => r.json())
      .then((d) => {
        if (d.success) setMenuDays(d.data?.menu ?? menuDays)
      })
      .finally(() => setMenuSaving(false))
  }

  const saveTariffs = () => {
    setTariffSaving(true)
    fetch("/api/admin/canteen/tariffs", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ priceDay, priceMonth }),
    })
      .then((r) => r.json())
      .then((d) => {
        if (d.success) {
          setPriceDay(d.data?.priceDay ?? 0)
          setPriceMonth(d.data?.priceMonth ?? 0)
        }
      })
      .finally(() => setTariffSaving(false))
  }

  const loadReservations = () => {
    setReservLoading(true)
    fetch(`/api/admin/canteen/reservations?from=${reservFrom}&to=${reservTo}`, { credentials: "include" })
      .then((r) => r.json())
      .then((d) => {
        if (d.success) {
          setReservations(Array.isArray(d.data?.summary) ? d.data.summary : [])
          setReservationsByMonth(Array.isArray(d.data?.summaryByMonth) ? d.data.summaryByMonth : [])
        } else {
          setReservations([])
          setReservationsByMonth([])
        }
      })
      .catch(() => {
        setReservations([])
        setReservationsByMonth([])
      })
      .finally(() => setReservLoading(false))
  }

  const downloadStudentList = async () => {
    setExportLoading(true)
    try {
      const res = await fetch("/api/admin/canteen/export", { credentials: "include" })
      const filename = `liste-cantine-etudiants-${new Date().toISOString().slice(0, 10)}.csv`
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        alert(err?.error ?? "Erreur lors du téléchargement")
        return
      }
      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      a.download = filename
      a.style.display = "none"
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      setTimeout(() => URL.revokeObjectURL(url), 200)
    } finally {
      setExportLoading(false)
    }
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      <PageHeader
        title="Cantine"
        subtitle="Menu de la semaine, tarifs et réservations — effectifs par jour pour organiser les couverts."
      />

      <Card>
        <CardHeader className="px-4 pt-4 pb-3 sm:px-6">
          <CardTitle className="text-base sm:text-lg">Menu de la semaine</CardTitle>
          <CardDescription className="text-xs sm:text-sm">
            Saisissez le menu pour chaque jour (lundi à dimanche). Une semaine = un lundi.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 px-4 pb-4 sm:px-6 sm:pb-6">
          <div className="space-y-2">
            <Label htmlFor="menu-week-start">Lundi de la semaine</Label>
            <Input
              id="menu-week-start"
              type="date"
              value={menuWeekStart}
              onChange={(e) => setMenuWeekStart(e.target.value)}
              className="w-full sm:max-w-xs"
            />
          </div>
          <div className="space-y-3">
            {[1, 2, 3, 4, 5, 6, 7].map((i) => (
              <div key={i} className="space-y-1.5 rounded-lg border border-slate-100 bg-slate-50/60 p-3">
                <Label htmlFor={`menu-day-${i}`} className="text-sm font-semibold text-slate-800">
                  {DAY_NAMES[i] ?? `Jour ${i}`}
                </Label>
                <Input
                  id={`menu-day-${i}`}
                  value={menuDays[String(i)] ?? ""}
                  onChange={(e) => setMenuDays((prev) => ({ ...prev, [String(i)]: e.target.value }))}
                  placeholder={`Ex. salade, tajine, fruit…`}
                  className="bg-white"
                />
              </div>
            ))}
          </div>
          <Button onClick={saveMenu} disabled={menuSaving} className="w-full sm:w-auto">
            {menuSaving ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Save className="w-4 h-4 mr-2" />}
            {menuSaving ? "Enregistrement…" : "Enregistrer le menu"}
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="px-4 pt-4 pb-3 sm:px-6">
          <CardTitle className="text-base sm:text-lg flex items-center gap-2">
            <Coins className="w-5 h-5 shrink-0 text-slate-600" />
            Tarifs
          </CardTitle>
          <CardDescription className="text-xs sm:text-sm">
            Prix au repas (jour) et abonnement mensuel. Affichés aux étudiants sur leur espace.
          </CardDescription>
        </CardHeader>
        <CardContent className="px-4 pb-4 sm:px-6 sm:pb-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:items-end">
            <div className="space-y-2">
              <Label htmlFor="price-day">Prix par jour (DH)</Label>
              <Input
                id="price-day"
                type="number"
                min={0}
                step={0.01}
                value={priceDay}
                onChange={(e) => setPriceDay(parseFloat(e.target.value) || 0)}
                className="w-full"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="price-month">Prix par mois (DH)</Label>
              <Input
                id="price-month"
                type="number"
                min={0}
                step={0.01}
                value={priceMonth}
                onChange={(e) => setPriceMonth(parseFloat(e.target.value) || 0)}
                className="w-full"
              />
            </div>
            <Button onClick={saveTariffs} disabled={tariffSaving} className="w-full lg:w-auto">
              {tariffSaving ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Save className="w-4 h-4 mr-2" />}
              Enregistrer les tarifs
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="px-4 pt-4 pb-3 sm:px-6">
          <CardTitle className="text-base sm:text-lg flex items-center gap-2">
            <Users className="w-5 h-5 shrink-0 text-slate-600" />
            Réservations
          </CardTitle>
          <CardDescription className="text-xs sm:text-sm">
            Nombre de couverts par jour et par mois. Les étudiants réservent depuis leur portail.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5 px-4 pb-4 sm:space-y-6 sm:px-6 sm:pb-6">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-2">
              <Label htmlFor="reserv-from">Du</Label>
              <Input id="reserv-from" type="date" value={reservFrom} onChange={(e) => setReservFrom(e.target.value)} className="w-full" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="reserv-to">Au</Label>
              <Input id="reserv-to" type="date" value={reservTo} onChange={(e) => setReservTo(e.target.value)} className="w-full" />
            </div>
            <Button variant="outline" className="w-full sm:mt-auto" onClick={loadReservations} disabled={reservLoading}>
              {reservLoading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Calendar className="w-4 h-4 mr-2" />}
              Actualiser
            </Button>
            <Button variant="outline" className="w-full sm:mt-auto" disabled={exportLoading} onClick={downloadStudentList}>
              {exportLoading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Download className="w-4 h-4 mr-2" />}
              <span className="text-left sm:text-center">Exporter la liste (CSV)</span>
            </Button>
          </div>

          <section className="space-y-3">
            <h3 className="text-sm font-semibold text-slate-800 flex items-center gap-2">
              <CalendarDays className="w-4 h-4 shrink-0 text-slate-500" />
              Synthèse par mois
            </h3>

            {reservationsByMonth.length === 0 && !reservLoading ? (
              <p className="text-sm text-slate-500 rounded-lg border border-dashed border-slate-200 p-4 text-center">
                Aucune donnée sur la période sélectionnée.
              </p>
            ) : (
              <>
                <ul className="space-y-2 sm:hidden">
                  {reservationsByMonth.map((row) => (
                    <li key={row.month} className="rounded-lg border border-slate-200 bg-white p-3 space-y-2">
                      <p className="text-sm font-semibold text-slate-900">{row.month}</p>
                      <div className="flex flex-wrap gap-2 text-sm">
                        <span className="inline-flex items-center font-semibold text-blue-800 bg-blue-50 rounded-md px-2.5 py-1">
                          {row.countReservations} repas
                        </span>
                        <span className="inline-flex items-center font-medium text-slate-700 bg-slate-100 rounded-md px-2.5 py-1">
                          {row.countSubscriptions} abonnement{row.countSubscriptions !== 1 ? "s" : ""}
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
                <div className="hidden sm:block rounded-lg border overflow-x-auto">
                  <table className="w-full min-w-[28rem] text-sm">
                    <thead className="bg-slate-50">
                      <tr>
                        <th className="text-left p-2.5 font-medium text-slate-700">Mois</th>
                        <th className="text-left p-2.5 font-medium text-slate-700">Repas réservés</th>
                        <th className="text-left p-2.5 font-medium text-slate-700">Abonnements</th>
                      </tr>
                    </thead>
                    <tbody>
                      {reservationsByMonth.map((row) => (
                        <tr key={row.month} className="border-t border-slate-100">
                          <td className="p-2.5 font-medium text-slate-900">{row.month}</td>
                          <td className="p-2.5">
                            <span className="inline-flex items-center font-semibold text-blue-800 bg-blue-50 rounded-md px-2 py-0.5">
                              {row.countReservations} repas
                            </span>
                          </td>
                          <td className="p-2.5">
                            <span className="inline-flex items-center font-medium text-slate-700 bg-slate-100 rounded-md px-2 py-0.5">
                              {row.countSubscriptions} abonnement{row.countSubscriptions !== 1 ? "s" : ""}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </section>

          <section className="space-y-3">
            <h3 className="text-sm font-semibold text-slate-800 flex items-center gap-2">
              <Calendar className="w-4 h-4 shrink-0 text-slate-500" />
              Détail par jour
            </h3>

            {reservations.length === 0 && !reservLoading ? (
              <p className="text-sm text-slate-500 rounded-lg border border-dashed border-slate-200 p-4 text-center">
                Aucune réservation sur la période. Modifiez les dates ou cliquez sur Actualiser.
              </p>
            ) : (
              <>
                <ul className="space-y-2 sm:hidden">
                  {reservations.map((row) => (
                    <li key={row.date} className="rounded-lg border border-slate-200 bg-white p-3 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-semibold text-slate-900">{row.date}</p>
                        <span className="inline-flex shrink-0 items-center font-semibold text-blue-800 bg-blue-50 rounded-md px-2.5 py-1 text-sm">
                          {row.count} repas
                        </span>
                      </div>
                      <p className="text-sm text-slate-600 leading-relaxed">
                        {row.students.length > 0
                          ? row.students.map((s) => `${s.firstName} ${s.lastName}`).join(", ")
                          : "Aucun étudiant listé"}
                      </p>
                    </li>
                  ))}
                </ul>
                <div className="hidden sm:block rounded-lg border overflow-x-auto">
                  <table className="w-full min-w-[32rem] text-sm">
                    <thead className="bg-slate-50">
                      <tr>
                        <th className="text-left p-2.5 font-medium text-slate-700">Date</th>
                        <th className="text-left p-2.5 font-medium text-slate-700">Repas</th>
                        <th className="text-left p-2.5 font-medium text-slate-700">Étudiants</th>
                      </tr>
                    </thead>
                    <tbody>
                      {reservations.map((row) => (
                        <tr key={row.date} className="border-t border-slate-100">
                          <td className="p-2.5 font-medium text-slate-900 whitespace-nowrap">{row.date}</td>
                          <td className="p-2.5">
                            <span className="inline-flex items-center font-semibold text-blue-800 bg-blue-50 rounded-md px-2 py-0.5">
                              {row.count} repas
                            </span>
                          </td>
                          <td className="p-2.5 text-slate-600">
                            {row.students.map((s) => `${s.firstName} ${s.lastName}`).join(", ") || "—"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </section>
        </CardContent>
      </Card>
    </div>
  )
}
