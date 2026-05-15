"use client"

import { useState, useEffect, useCallback } from "react"
import { motion } from "framer-motion"
import { Bus, Loader2, MapPin, Radio } from "lucide-react"
import { Button } from "@/frontend/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/frontend/components/ui/card"
import { Input } from "@/frontend/components/ui/input"
import { Label } from "@/frontend/components/ui/label"

interface ActiveTrip {
  id: number
  status: string
  startedAt: string
  lastLat: number | null
  lastLng: number | null
  lastLocationAt: string | null
  transport: { id: number; name: string; plateNumber: string | null }
  route: { id: number; name: string }
  driver: { id: number; firstName: string | null; lastName: string | null }
}

function osmEmbedUrl(lat: number, lng: number, zoom = 15) {
  const delta = 0.01
  const bbox = `${lng - delta},${lat - delta},${lng + delta},${lat + delta}`
  return `https://www.openstreetmap.org/export/embed.html?bbox=${encodeURIComponent(bbox)}&layer=mapnik&marker=${lat}%2C${lng}`
}

export default function AdminTransportLivePage() {
  const [activeTrips, setActiveTrips] = useState<ActiveTrip[]>([])
  const [buses, setBuses] = useState<Array<{ id: number; name: string; plateNumber: string | null }>>([])
  const [routes, setRoutes] = useState<Array<{ id: number; name: string; _count: { routeStudents: number } }>>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [busName, setBusName] = useState("")
  const [routeName, setRouteName] = useState("")
  const [saving, setSaving] = useState(false)

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/transport-live", { credentials: "include" })
      const json = await res.json()
      if (!res.ok || !json.success) {
        setError(json?.error ?? "Erreur chargement")
        return
      }
      setActiveTrips(json.data.activeTrips ?? [])
      setBuses(json.data.buses ?? [])
      setRoutes(json.data.routes ?? [])
      setError(null)
    } catch {
      setError("Erreur réseau")
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
    const t = setInterval(load, 15000)
    return () => clearInterval(t)
  }, [load])

  const createBus = async () => {
    if (!busName.trim()) return
    setSaving(true)
    try {
      await fetch("/api/admin/transport-live", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "createBus", name: busName.trim() }),
      })
      setBusName("")
      await load()
    } finally {
      setSaving(false)
    }
  }

  const createRoute = async () => {
    if (!routeName.trim()) return
    setSaving(true)
    try {
      await fetch("/api/admin/transport-live", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "createRoute", name: routeName.trim() }),
      })
      setRouteName("")
      await load()
    } finally {
      setSaving(false)
    }
  }

  const selected = activeTrips[0]

  return (
    <motion.div className="space-y-6 p-4 sm:p-6">
      <motion.div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <motion.div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <Radio className="h-7 w-7 text-blue-600" />
            Transport — suivi live
          </h1>
          <p className="text-slate-600 text-sm mt-1">
            Position GPS du bus uniquement (chauffeur). Les demandes d&apos;abonnement restent dans Transport.
          </p>
        </motion.div>
        <Button variant="outline" size="sm" onClick={() => { setLoading(true); load() }}>
          Actualiser
        </Button>
      </motion.div>

      {loading && (
        <motion.div className="flex justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
        </motion.div>
      )}

      {error && (
        <motion.div className="rounded-lg bg-red-50 border border-red-100 px-4 py-3 text-sm text-red-700">
          {error}
        </motion.div>
      )}

      {!loading && (
        <>
          <motion.div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Bus className="h-5 w-5" /> Bus actifs
                </CardTitle>
                <CardDescription>{buses.length} véhicule(s)</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <ul className="text-sm space-y-1 max-h-40 overflow-y-auto">
                  {buses.map((b) => (
                    <li key={b.id} className="flex justify-between border-b border-slate-100 py-1">
                      <span>{b.name}</span>
                      <span className="text-slate-500">{b.plateNumber ?? "—"}</span>
                    </li>
                  ))}
                </ul>
                <div className="flex gap-2 pt-2">
                  <Input placeholder="Nom du bus" value={busName} onChange={(e) => setBusName(e.target.value)} />
                  <Button onClick={createBus} disabled={saving}>Ajouter</Button>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <MapPin className="h-5 w-5" /> Lignes
                </CardTitle>
                <CardDescription>{routes.length} ligne(s)</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <ul className="text-sm space-y-1 max-h-40 overflow-y-auto">
                  {routes.map((r) => (
                    <li key={r.id} className="flex justify-between border-b border-slate-100 py-1">
                      <span>{r.name}</span>
                      <span className="text-slate-500">{r._count.routeStudents} élève(s)</span>
                    </li>
                  ))}
                </ul>
                <div className="flex gap-2 pt-2">
                  <Input placeholder="Nom de la ligne" value={routeName} onChange={(e) => setRouteName(e.target.value)} />
                  <Button onClick={createRoute} disabled={saving}>Ajouter</Button>
                </div>
              </CardContent>
            </Card>
          </motion.div>

          <Card>
            <CardHeader>
              <CardTitle>Trajets en cours</CardTitle>
              <CardDescription>
                {activeTrips.length === 0
                  ? "Aucun trajet actif."
                  : `${activeTrips.length} trajet(s) — actualisation auto 15 s`}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {activeTrips.length === 0 ? (
                <p className="text-sm text-slate-500">Le chauffeur démarre un trajet depuis l&apos;espace chauffeur.</p>
              ) : (
                <ul className="space-y-2">
                  {activeTrips.map((t) => (
                    <li
                      key={t.id}
                      className="rounded-lg border border-slate-200 p-3 text-sm flex flex-wrap justify-between gap-2"
                    >
                      <span>
                        <strong>{t.transport.name}</strong> — {t.route.name} ({t.status})
                      </span>
                      <span className="text-slate-500">
                        {t.driver.firstName} {t.driver.lastName}
                        {t.lastLocationAt && ` · MAJ ${new Date(t.lastLocationAt).toLocaleTimeString("fr-FR")}`}
                      </span>
                    </li>
                  ))}
                </ul>
              )}

              {selected?.lastLat != null && selected.lastLng != null && (
                <motion.div className="space-y-2">
                  <Label>Carte (dernière position)</Label>
                  <iframe
                    title="Carte bus"
                    className="w-full h-72 rounded-lg border border-slate-200"
                    src={osmEmbedUrl(selected.lastLat, selected.lastLng)}
                  />
                </motion.div>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </motion.div>
  )
}
