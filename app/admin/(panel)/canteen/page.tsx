/**
 * Admin – Cantine : menu hebdomadaire, tarifs, réservations (effectifs par jour)
 */

"use client"

import { useState, useEffect } from "react"
import { UtensilsCrossed, Loader2, Save, Calendar, Users, Coins, CalendarDays, Download } from "lucide-react"
import { Button } from "@/frontend/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/frontend/components/ui/card"
import { Input } from "@/frontend/components/ui/input"
import { Label } from "@/frontend/components/ui/label"
import { DAY_NAMES } from "@/lib/canteen-utils"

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

  return (
    <div className="space-y-6 p-6">
      <div>
        <h1 className="portal-title flex items-center gap-2">
          <UtensilsCrossed className="w-7 h-7" />
          Cantine
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Menu de la semaine, tarifs et réservations (effectifs par jour pour les couverts).
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">Menu de la semaine</CardTitle>
          <CardDescription>
            Saisissez le menu pour chaque jour (lundi à dimanche). Une semaine = un lundi.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-2">
            <Label>Lundi de la semaine</Label>
            <Input
              type="date"
              value={menuWeekStart}
              onChange={(e) => setMenuWeekStart(e.target.value)}
              className="w-40"
            />
          </div>
          <div className="grid gap-2">
            {[1, 2, 3, 4, 5, 6, 7].map((i) => (
              <div key={i} className="flex items-center gap-2">
                <Label className="w-24">{DAY_NAMES[i] ?? `Jour ${i}`}</Label>
                <Input
                  value={menuDays[String(i)] ?? ""}
                  onChange={(e) => setMenuDays((prev) => ({ ...prev, [String(i)]: e.target.value }))}
                  placeholder={`Menu ${DAY_NAMES[i] ?? ""}`}
                />
              </div>
            ))}
          </div>
          <Button onClick={saveMenu} disabled={menuSaving}>
            {menuSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            {menuSaving ? "Enregistrement…" : "Enregistrer le menu"}
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><Coins className="w-5 h-5" /> Tarifs</CardTitle>
          <CardDescription>Prix au repas (jour) et abonnement mois. Affichés aux étudiants.</CardDescription>
        </CardHeader>
        <CardContent className="p-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
            <div className="space-y-2">
              <Label>Prix / jour (DH)</Label>
              <Input
                type="number"
                min={0}
                step={0.01}
                value={priceDay}
                onChange={(e) => setPriceDay(parseFloat(e.target.value) || 0)}
                className="w-full max-w-[10rem]"
              />
            </div>
            <div className="space-y-2">
              <Label>Prix / mois (DH)</Label>
              <Input
                type="number"
                min={0}
                step={0.01}
                value={priceMonth}
                onChange={(e) => setPriceMonth(parseFloat(e.target.value) || 0)}
                className="w-full max-w-[10rem]"
              />
            </div>
            <div className="flex sm:justify-start">
              <Button onClick={saveTariffs} disabled={tariffSaving} className="w-full sm:w-auto">
                {tariffSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                Enregistrer
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><Users className="w-5 h-5" /> Réservations (effectifs)</CardTitle>
          <CardDescription>
            Nombre de couverts par jour et par mois. Les réservations sont incrémentées par les étudiants.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_auto_auto] lg:items-end">
            <div className="space-y-2">
              <Label>Du</Label>
              <Input type="date" value={reservFrom} onChange={(e) => setReservFrom(e.target.value)} className="w-full max-w-[12rem]" />
            </div>
            <div className="space-y-2">
              <Label>Au</Label>
              <Input type="date" value={reservTo} onChange={(e) => setReservTo(e.target.value)} className="w-full max-w-[12rem]" />
            </div>
            <Button variant="outline" className="w-full lg:w-auto shrink-0" onClick={loadReservations} disabled={reservLoading}>
              {reservLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Calendar className="w-4 h-4" />}
              Actualiser
            </Button>
            <Button
              variant="outline"
              className="w-full lg:w-auto shrink-0"
              disabled={exportLoading}
              onClick={async () => {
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
              }}
            >
              {exportLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
              Télécharger la liste des étudiants (cantine)
            </Button>
          </div>

          <div>
            <h4 className="font-medium text-slate-700 flex items-center gap-2 mb-2"><CalendarDays className="w-4 h-4" /> Par mois</h4>
            <div className="rounded-lg border overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="text-left p-2">Mois</th>
                    <th className="text-left p-2">Nombre de repas (réservations)</th>
                    <th className="text-left p-2">Abonnements mois</th>
                  </tr>
                </thead>
                <tbody>
                  {reservationsByMonth.length === 0 && !reservLoading && (
                    <tr><td colSpan={3} className="p-3 text-slate-500">Aucune donnée sur la période.</td></tr>
                  )}
                  {reservationsByMonth.map((row) => (
                    <tr key={row.month} className="border-t">
                      <td className="p-2 font-medium">{row.month}</td>
                      <td className="p-2">
                        <span className="inline-flex items-center font-bold text-blue-700 bg-blue-50 rounded px-2 py-0.5">
                          {row.countReservations} repas
                        </span>
                      </td>
                      <td className="p-2">
                        <span className="inline-flex items-center font-medium text-slate-700 bg-slate-100 rounded px-2 py-0.5">
                          {row.countSubscriptions} abonnement{row.countSubscriptions !== 1 ? "s" : ""}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div>
            <h4 className="font-medium text-slate-700 flex items-center gap-2 mb-2"><Calendar className="w-4 h-4" /> Par jour</h4>
            <div className="rounded-lg border overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-slate-50">
                <tr>
                  <th className="text-left p-2">Date (jour)</th>
                  <th className="text-left p-2">Nombre de réservations</th>
                  <th className="text-left p-2">Étudiants</th>
                </tr>
              </thead>
              <tbody>
                {reservations.length === 0 && !reservLoading && (
                  <tr><td colSpan={3} className="p-4 text-slate-500">Aucune réservation sur la période. Modifiez les dates ou cliquez Actualiser.</td></tr>
                )}
                {reservations.map((row) => (
                  <tr key={row.date} className="border-t">
                    <td className="p-2 font-medium">{row.date}</td>
                    <td className="p-2">
                      <span className="inline-flex items-center justify-center min-w-[2rem] font-bold text-blue-700 bg-blue-50 rounded px-2 py-0.5">
                        {row.count} réservation{row.count !== 1 ? "s" : ""}
                      </span>
                    </td>
                    <td className="p-2 text-slate-600">
                      {row.students.map((s) => `${s.firstName} ${s.lastName}`).join(", ") || "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
