"use client"

import { useState, useEffect, useCallback } from "react"
import { motion } from "framer-motion"
import { Bus, Loader2, MapPin, Users, Trash2, Search } from "lucide-react"
import { Button } from "@/frontend/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/frontend/components/ui/card"
import { Input } from "@/frontend/components/ui/input"
import { Label } from "@/frontend/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/frontend/components/ui/select"
import { LiveBusMap } from "@/frontend/components/transport/LiveBusMap"
import { PageHeader } from "@/frontend/components/admin-ui/PageHeader"

const NONE_DRIVER = "__none__"

interface DriverOption {
  id: number
  email: string
  firstName: string | null
  lastName: string | null
}

interface BusRow {
  id: number
  name: string
  plateNumber: string | null
  driver: { id: number; firstName: string | null; lastName: string | null; email: string } | null
}

interface RouteRow {
  id: number
  name: string
  _count: { routeStudents: number }
  routeStudents: Array<{
    id: number
    studentId: number
    stopName: string | null
    stopLat: number | null
    stopLng: number | null
    student: { id: number; firstName: string; lastName: string; email: string }
  }>
}

interface StudentHit {
  id: number
  firstName: string
  lastName: string
  email: string
}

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

interface AcceptedGroup {
  group: number
  address: string
  count: number
  unassignedCount: number
  students: Array<{
    studentId: number
    firstName: string
    lastName: string
    email: string
    address: string
    liveRouteId: number | null
    liveRouteName: string | null
  }>
}

export default function AdminTransportLivePage() {
  const [activeTrips, setActiveTrips] = useState<ActiveTrip[]>([])
  const [buses, setBuses] = useState<BusRow[]>([])
  const [drivers, setDrivers] = useState<DriverOption[]>([])
  const [routes, setRoutes] = useState<RouteRow[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [busName, setBusName] = useState("")
  const [newBusDriverId, setNewBusDriverId] = useState("")
  const [busFormError, setBusFormError] = useState<string | null>(null)
  const [routeName, setRouteName] = useState("")
  const [saving, setSaving] = useState(false)
  const [mapTripId, setMapTripId] = useState<number | null>(null)
  const [assignRouteId, setAssignRouteId] = useState("")
  const [studentSearch, setStudentSearch] = useState("")
  const [studentHits, setStudentHits] = useState<StudentHit[]>([])
  const [pickStudentId, setPickStudentId] = useState<number | null>(null)
  const [assignStopName, setAssignStopName] = useState("")
  const [assignStopLat, setAssignStopLat] = useState("")
  const [assignStopLng, setAssignStopLng] = useState("")
  const [assignMsg, setAssignMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null)
  const [acceptedGroups, setAcceptedGroups] = useState<AcceptedGroup[]>([])
  const [groupLiveRoutePick, setGroupLiveRoutePick] = useState<Record<number, string>>({})
  const [assigningGroup, setAssigningGroup] = useState<number | null>(null)

  const load = useCallback(async () => {
    try {
      const [res, personnelRes] = await Promise.all([
        fetch("/api/admin/transport-live", { credentials: "include" }),
        fetch("/api/admin/personnel?role=DRIVER", { credentials: "include" }),
      ])
      const json = await res.json()
      if (!res.ok || !json.success) {
        setError(json?.error ?? "Erreur chargement")
        return
      }
      const personnelJson = await personnelRes.json()
      const driverList: DriverOption[] =
        personnelRes.ok && personnelJson.success && Array.isArray(personnelJson.data)
          ? personnelJson.data.map((d: { id: number; email: string; firstName: string | null; lastName: string | null }) => ({
              id: d.id,
              email: d.email,
              firstName: d.firstName,
              lastName: d.lastName,
            }))
          : []
      setDrivers(driverList)
      setActiveTrips(json.data.activeTrips ?? [])
      setBuses(json.data.buses ?? [])
      setRoutes(json.data.routes ?? [])
      setAcceptedGroups(json.data.acceptedGroups ?? [])
      setError(null)
    } catch {
      setError("Erreur réseau")
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (activeTrips.length === 0) {
      setMapTripId(null)
      return
    }
    setMapTripId((prev) =>
      prev != null && activeTrips.some((t) => t.id === prev) ? prev : activeTrips[0].id
    )
  }, [activeTrips])

  useEffect(() => {
    load()
    const t = setInterval(load, 15000)
    return () => clearInterval(t)
  }, [load])

  useEffect(() => {
    const q = studentSearch.trim()
    if (q.length < 2) {
      setStudentHits([])
      return
    }
    let cancelled = false
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/admin/students?q=${encodeURIComponent(q)}&pageSize=40`,
          { credentials: "include" }
        )
        const json = await res.json()
        if (cancelled || !json.success || !Array.isArray(json.data?.items)) return
        setStudentHits(
          json.data.items.map((s: { id: number; firstName: string; lastName: string; email: string }) => ({
            id: s.id,
            firstName: s.firstName,
            lastName: s.lastName,
            email: s.email,
          }))
        )
      } catch {
        if (!cancelled) setStudentHits([])
      }
    }, 400)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [studentSearch])

  const createBus = async () => {
    if (!busName.trim()) return
    if (!newBusDriverId) {
      setBusFormError("Choisissez un chauffeur : sans lui, le compte /driver ne verra aucun bus.")
      return
    }
    setBusFormError(null)
    setSaving(true)
    try {
      await fetch("/api/admin/transport-live", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "createBus",
          name: busName.trim(),
          driverId: Number(newBusDriverId),
        }),
      })
      setBusName("")
      setNewBusDriverId("")
      await load()
    } finally {
      setSaving(false)
    }
  }

  const updateBusDriver = async (transportId: number, driverIdStr: string) => {
    setSaving(true)
    try {
      const driverId = driverIdStr === NONE_DRIVER ? null : Number(driverIdStr)
      const res = await fetch("/api/admin/transport-live", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "updateBusDriver",
          transportId,
          driverId,
        }),
      })
      const json = await res.json()
      if (!res.ok || !json.success) {
        setError(json?.error ?? "Impossible de mettre à jour le chauffeur")
        return
      }
      await load()
    } finally {
      setSaving(false)
    }
  }

  function driverLabel(d: { firstName: string | null; lastName: string | null; email: string }) {
    const n = `${d.firstName ?? ""} ${d.lastName ?? ""}`.trim()
    return n || d.email
  }

  function scrollToElevesSection() {
    document.getElementById("transport-live-eleves-lignes")?.scrollIntoView({ behavior: "smooth", block: "start" })
  }

  const assignAcceptedGroupToRoute = async (group: number) => {
    const routeId = groupLiveRoutePick[group]
    if (!routeId) {
      setAssignMsg({ type: "err", text: "Choisissez une ligne pour ce groupe." })
      return
    }
    setAssigningGroup(group)
    setAssignMsg(null)
    try {
      const res = await fetch("/api/admin/transport-live", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "assignAcceptedGroup",
          routeId: Number(routeId),
          transportGroup: group,
        }),
      })
      const json = await res.json()
      if (!res.ok || !json.success) {
        setAssignMsg({ type: "err", text: json?.error ?? "Erreur d'affectation" })
        return
      }
      setAssignMsg({
        type: "ok",
        text: `Groupe ${group} : ${json.data.assigned} élève(s) ajouté(s)${json.data.skipped ? ` (${json.data.skipped} déjà sur la ligne)` : ""}.`,
      })
      await load()
    } finally {
      setAssigningGroup(null)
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

  const assignStudentToRoute = async () => {
    setAssignMsg(null)
    if (!assignRouteId || pickStudentId == null) {
      setAssignMsg({ type: "err", text: "Choisissez une ligne et un élève dans les résultats." })
      return
    }
    let stopLat: number | undefined
    let stopLng: number | undefined
    if (assignStopLat.trim()) {
      const la = parseFloat(assignStopLat.replace(",", "."))
      if (!Number.isFinite(la)) {
        setAssignMsg({ type: "err", text: "Latitude invalide (nombre décimal)." })
        return
      }
      stopLat = la
    }
    if (assignStopLng.trim()) {
      const lo = parseFloat(assignStopLng.replace(",", "."))
      if (!Number.isFinite(lo)) {
        setAssignMsg({ type: "err", text: "Longitude invalide (nombre décimal)." })
        return
      }
      stopLng = lo
    }
    setSaving(true)
    try {
      const res = await fetch("/api/admin/transport-live", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "assignStudent",
          routeId: Number(assignRouteId),
          studentId: pickStudentId,
          stopName: assignStopName.trim() || undefined,
          stopLat: stopLat ?? null,
          stopLng: stopLng ?? null,
        }),
      })
      const json = await res.json()
      if (!res.ok || !json.success) {
        setAssignMsg({ type: "err", text: json?.error ?? "Impossible d'ajouter l'élève." })
        return
      }
      setAssignMsg({
        type: "ok",
        text: "Élève inscrit sur la ligne. Les parents verront le trajet sur leur espace.",
      })
      setStudentSearch("")
      setStudentHits([])
      setPickStudentId(null)
      setAssignStopName("")
      setAssignStopLat("")
      setAssignStopLng("")
      await load()
    } finally {
      setSaving(false)
    }
  }

  const removeStudentFromRoute = async (routeStudentId: number) => {
    if (!window.confirm("Retirer cet élève de cette ligne ?")) return
    setAssignMsg(null)
    setSaving(true)
    try {
      const res = await fetch("/api/admin/transport-live", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "removeRouteStudent", routeStudentId }),
      })
      const json = await res.json()
      if (!res.ok || !json.success) {
        setAssignMsg({ type: "err", text: json?.error ?? "Impossible de retirer l'élève." })
        return
      }
      setAssignMsg({ type: "ok", text: "Élève retiré de la ligne." })
      await load()
    } finally {
      setSaving(false)
    }
  }

  const mapTrip =
    mapTripId != null ? activeTrips.find((t) => t.id === mapTripId) ?? null : null

  return (
    <motion.div className="space-y-4 sm:space-y-6">
      <PageHeader
        title="Transport — suivi live"
        subtitle="Position GPS du bus uniquement (chauffeur). Les demandes d'abonnement restent dans Transport."
        actions={
          <Button variant="outline" size="sm" className="w-full sm:w-auto" onClick={() => { setLoading(true); load() }}>
            Actualiser
          </Button>
        }
      />

      {!loading && (
        <div className="rounded-lg border border-blue-200 bg-blue-50/90 px-3 py-3 sm:px-4 flex flex-col gap-3">
          <p className="text-sm text-blue-950">
            <strong>Où ajouter des élèves au trajet ?</strong> Descendez jusqu’à la grande carte bleue « Élèves sur les lignes »
            (sous Bus et Lignes), ou utilisez le bouton.
          </p>
          <Button type="button" variant="secondary" size="sm" className="w-full sm:w-auto shrink-0 bg-white border-blue-200" onClick={scrollToElevesSection}>
            Aller à « Ajouter un élève »
          </Button>
        </div>
      )}

      {!loading && acceptedGroups.length > 0 && (
        <Card className="border-emerald-200 shadow-sm overflow-visible">
          <CardHeader className="px-4 pb-3 pt-4 sm:px-6 bg-emerald-50/60 border-b border-emerald-100">
            <CardTitle className="text-base sm:text-lg flex items-center gap-2">
              <Bus className="h-5 w-5 text-emerald-700 shrink-0" />
              Demandes transport acceptées
            </CardTitle>
            <CardDescription className="text-xs sm:text-sm">
              Élèves acceptés dans Transport (groupés par adresse). Chaque groupe est inscrit sur une ligne avec l&apos;adresse comme arrêt (stopName).
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 sm:space-y-4 px-4 pb-4 pt-4 sm:px-6 sm:pb-6">
            {acceptedGroups.map((g) => (
              <div key={g.group} className="rounded-lg border border-slate-200 bg-white p-3 sm:p-4 space-y-3">
                <div className="space-y-1.5">
                  <p className="text-sm font-semibold text-slate-900">
                    Groupe {g.group}
                    <span className="font-normal text-slate-500">
                      {" "}
                      ({g.count} élève{g.count > 1 ? "s" : ""}
                      {g.unassignedCount > 0 ? (
                        <span className="text-amber-700"> · {g.unassignedCount} sans ligne live</span>
                      ) : null}
                      )
                    </span>
                  </p>
                  <p className="text-sm text-slate-700 inline-flex items-start gap-1.5">
                    <MapPin className="h-4 w-4 shrink-0 mt-0.5 text-slate-500" />
                    <span>{g.address || "Sans adresse"}</span>
                  </p>
                </div>
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                  <Select
                    value={groupLiveRoutePick[g.group] ?? ""}
                    onValueChange={(v) =>
                      setGroupLiveRoutePick((prev) => ({ ...prev, [g.group]: v }))
                    }
                    disabled={routes.length === 0 || assigningGroup === g.group}
                  >
                    <SelectTrigger className="w-full bg-white">
                      <SelectValue placeholder="Ligne live…" />
                    </SelectTrigger>
                    <SelectContent position="popper" className="z-[350] max-h-[min(16rem,50vh)]">
                      {routes.map((r) => (
                        <SelectItem key={r.id} value={String(r.id)}>
                          {r.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Button
                    size="sm"
                    className="w-full shrink-0 sm:w-auto"
                    onClick={() => assignAcceptedGroupToRoute(g.group)}
                    disabled={assigningGroup === g.group || routes.length === 0}
                  >
                    {assigningGroup === g.group ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      "Affecter à la ligne"
                    )}
                  </Button>
                </div>
                <ul className="text-xs text-slate-600 space-y-1.5 max-h-28 overflow-y-auto rounded-md border border-slate-100 bg-slate-50/80 p-2">
                  {g.students.map((s) => (
                    <li key={s.studentId} className="flex flex-wrap gap-x-2">
                      <span>
                        {s.firstName} {s.lastName}
                      </span>
                      <span className="text-slate-400">{s.address}</span>
                      {s.liveRouteName ? (
                        <span className="text-emerald-700">→ {s.liveRouteName}</span>
                      ) : (
                        <span className="text-amber-700">non affecté</span>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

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
          {activeTrips.length > 0 && mapTrip && (
            <Card className="border-blue-100 shadow-sm overflow-visible">
              <CardHeader className="px-4 pb-2 pt-4 sm:px-6">
                <CardTitle className="text-base sm:text-lg flex items-center gap-2">
                  <MapPin className="h-5 w-5 text-blue-600 shrink-0" />
                  Carte — localisation du chauffeur (bus)
                </CardTitle>
                <CardDescription className="text-xs sm:text-sm">
                  Position GPS envoyée par le chauffeur ; cette page se met à jour automatiquement (~15 s).
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4 px-4 pb-4 sm:px-6 sm:pb-6">
                {activeTrips.length > 1 && (
                  <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                    <Label className="text-sm text-slate-700 shrink-0 sm:w-36">Trajet affiché</Label>
                    <Select
                      value={String(mapTripId ?? mapTrip.id)}
                      onValueChange={(v) => setMapTripId(Number(v))}
                    >
                      <SelectTrigger className="w-full sm:max-w-lg bg-white">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent position="popper" className="z-[350] max-h-[min(16rem,50vh)]">
                        {activeTrips.map((t) => (
                          <SelectItem key={t.id} value={String(t.id)}>
                            {t.transport.name} — {t.route.name} ({t.status})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}
                <LiveBusMap
                  lat={mapTrip.lastLat}
                  lng={mapTrip.lastLng}
                  lastUpdatedAt={mapTrip.lastLocationAt}
                  subtitle={`${mapTrip.transport.name} · ligne « ${mapTrip.route.name} » · chauffeur : ${[mapTrip.driver.firstName, mapTrip.driver.lastName].filter(Boolean).join(" ") || "—"}`}
                />
              </CardContent>
            </Card>
          )}

          <motion.div className="grid gap-4 lg:grid-cols-2">
            <Card className="overflow-visible">
              <CardHeader className="px-4 pt-4 sm:px-6">
                <CardTitle className="text-base sm:text-lg flex items-center gap-2">
                  <Bus className="h-5 w-5 shrink-0" /> Bus actifs
                </CardTitle>
                <CardDescription className="text-xs sm:text-sm">{buses.length} véhicule(s)</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 px-4 pb-4 sm:px-6 sm:pb-6">
                <p className="text-xs text-slate-600">
                  Chaque bus doit avoir un <strong>chauffeur</strong> (compte Personnel → Chauffeur), sinon l&apos;espace{" "}
                  <code className="rounded bg-slate-100 px-1">/driver</code> affiche « Aucun bus assigné ».
                </p>
                <ul className="text-sm space-y-3 max-h-56 overflow-y-auto">
                  {buses.map((b) => (
                    <li key={b.id} className="border-b border-slate-100 pb-2 space-y-1">
                      <div className="flex justify-between gap-2">
                        <span className="font-medium">{b.name}</span>
                        <span className="text-slate-500 shrink-0">{b.plateNumber ?? "—"}</span>
                      </div>
                      <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                        <Label className="text-xs text-slate-500 sm:w-28 shrink-0">Chauffeur</Label>
                        <Select
                          value={b.driver ? String(b.driver.id) : NONE_DRIVER}
                          onValueChange={(v) => updateBusDriver(b.id, v)}
                          disabled={saving || drivers.length === 0}
                        >
                          <SelectTrigger className="w-full bg-white">
                            <SelectValue placeholder="Choisir…" />
                          </SelectTrigger>
                          <SelectContent position="popper" className="z-[350] max-h-[min(16rem,50vh)]">
                            <SelectItem value={NONE_DRIVER}>— Non assigné —</SelectItem>
                            {drivers.map((d) => (
                              <SelectItem key={d.id} value={String(d.id)}>
                                {driverLabel(d)}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </li>
                  ))}
                </ul>
                {drivers.length === 0 && (
                  <p className="text-xs text-amber-800 bg-amber-50 border border-amber-100 rounded-md px-2 py-2">
                    Aucun compte chauffeur. Créez-en un dans <strong>Personnel</strong> (type Chauffeur), puis actualisez cette page.
                  </p>
                )}
                {busFormError && <p className="text-xs text-red-600">{busFormError}</p>}
                <div className="space-y-2 pt-2 border-t border-slate-100">
                  <Label className="text-xs text-slate-600">Nouveau bus</Label>
                  <Input placeholder="Nom du bus" value={busName} onChange={(e) => setBusName(e.target.value)} />
                  <div className="flex flex-col gap-2">
                    <Label className="text-xs text-slate-600">Chauffeur du bus (obligatoire)</Label>
                    <Select
                      value={newBusDriverId || undefined}
                      onValueChange={setNewBusDriverId}
                      disabled={drivers.length === 0}
                    >
                      <SelectTrigger className="w-full bg-white">
                        <SelectValue placeholder="Choisir un chauffeur" />
                      </SelectTrigger>
                      <SelectContent position="popper" className="z-[350] max-h-[min(16rem,50vh)]">
                        {drivers.map((d) => (
                          <SelectItem key={d.id} value={String(d.id)}>
                            {driverLabel(d)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <Button className="w-full sm:w-auto" onClick={createBus} disabled={saving || drivers.length === 0}>
                    Ajouter le bus
                  </Button>
                </div>
              </CardContent>
            </Card>

            <Card className="overflow-visible">
              <CardHeader className="px-4 pt-4 sm:px-6">
                <CardTitle className="text-base sm:text-lg flex items-center gap-2">
                  <MapPin className="h-5 w-5 shrink-0" /> Lignes
                </CardTitle>
                <CardDescription className="text-xs sm:text-sm">
                  {routes.length} ligne(s). Les élèves ne s&apos;ajoutent pas ici : utilisez le lien ci‑dessous.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 px-4 pb-4 sm:px-6 sm:pb-6">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="w-full border-blue-200 text-blue-800 hover:bg-blue-50"
                  onClick={scrollToElevesSection}
                >
                  → Ajouter des élèves à une ligne (trajet)
                </Button>
                <ul className="text-sm space-y-1 max-h-40 overflow-y-auto">
                  {routes.map((r) => (
                    <li key={r.id} className="flex justify-between border-b border-slate-100 py-1">
                      <span>{r.name}</span>
                      <span className="text-slate-500">{r._count.routeStudents} élève(s)</span>
                    </li>
                  ))}
                </ul>
                <div className="flex flex-col gap-2 pt-2 sm:flex-row">
                  <Input placeholder="Nom de la ligne" value={routeName} onChange={(e) => setRouteName(e.target.value)} />
                  <Button className="w-full sm:w-auto shrink-0" onClick={createRoute} disabled={saving}>Ajouter</Button>
                </div>
              </CardContent>
            </Card>
          </motion.div>

          <Card id="transport-live-eleves-lignes" className="scroll-mt-24 border-blue-200 shadow-md ring-1 ring-blue-100 overflow-visible">
            <CardHeader className="px-4 pb-3 pt-4 sm:px-6 bg-blue-50/50 border-b border-blue-100">
              <CardTitle className="text-base sm:text-lg flex items-center gap-2">
                <Users className="h-5 w-5 text-blue-600 shrink-0" />
                Élèves sur les lignes — ajouter au trajet
              </CardTitle>
              <CardDescription className="text-xs sm:text-sm">
                Associez des élèves à une ligne pour que leurs parents voient le trajet sur{" "}
                <code className="rounded bg-slate-100 px-1 text-xs">/parent/transport</code>. Recherche : au moins 2 caractères.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 sm:space-y-6 px-4 pb-4 sm:px-6 sm:pb-6">
              {assignMsg && (
                <div
                  className={`rounded-lg border px-3 py-2 text-sm ${
                    assignMsg.type === "ok"
                      ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                      : "border-red-200 bg-red-50 text-red-800"
                  }`}
                >
                  {assignMsg.text}
                </div>
              )}

              <div className="grid gap-4 lg:grid-cols-2">
                <div className="space-y-3 rounded-xl border border-blue-100 bg-slate-50/80 p-3 sm:p-4">
                  <h3 className="text-sm sm:text-base font-semibold text-slate-900">Ajouter un élève au trajet</h3>
                  <div className="space-y-2">
                    <Label>Ligne</Label>
                    <Select
                      value={assignRouteId || undefined}
                      onValueChange={setAssignRouteId}
                      disabled={routes.length === 0 || saving}
                    >
                      <SelectTrigger className="w-full bg-white">
                        <SelectValue
                          placeholder={routes.length === 0 ? "Créez une ligne d'abord" : "Choisir la ligne"}
                        />
                      </SelectTrigger>
                      <SelectContent position="popper" className="z-[350] max-h-[min(16rem,50vh)]">
                        {routes.map((r) => (
                          <SelectItem key={r.id} value={String(r.id)}>
                            {r.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label className="flex items-center gap-2">
                      <Search className="h-4 w-4 text-slate-500 shrink-0" aria-hidden />
                      Rechercher un élève
                    </Label>
                    <Input
                      placeholder="Prénom, nom ou email…"
                      value={studentSearch}
                      onChange={(e) => {
                        setStudentSearch(e.target.value)
                        setPickStudentId(null)
                      }}
                      disabled={saving}
                    />
                    <p className="text-xs text-slate-500">Tapez au moins 2 lettres pour lancer la recherche.</p>
                    {studentHits.length > 0 && (
                      <ul className="max-h-40 overflow-y-auto rounded-md border border-slate-200 bg-white text-sm">
                        {studentHits.map((s) => (
                          <li key={s.id}>
                            <button
                              type="button"
                              className={`flex w-full flex-col items-start gap-0.5 px-3 py-2 text-left hover:bg-blue-50 ${
                                pickStudentId === s.id ? "bg-blue-100" : ""
                              }`}
                              onMouseDown={(e) => e.preventDefault()}
                              onClick={() => setPickStudentId(s.id)}
                            >
                              <span className="font-medium">
                                {s.firstName} {s.lastName}
                              </span>
                              <span className="text-xs text-slate-500">{s.email}</span>
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                  <div className="grid gap-2 grid-cols-1 sm:grid-cols-3">
                    <div className="space-y-1 sm:col-span-3">
                      <Label className="text-xs">Nom de l&apos;arrêt (optionnel)</Label>
                      <Input
                        placeholder="ex. Place de la République"
                        value={assignStopName}
                        onChange={(e) => setAssignStopName(e.target.value)}
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Latitude (optionnel)</Label>
                      <Input
                        placeholder="48.8566"
                        value={assignStopLat}
                        onChange={(e) => setAssignStopLat(e.target.value)}
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Longitude (optionnel)</Label>
                      <Input
                        placeholder="2.3522"
                        value={assignStopLng}
                        onChange={(e) => setAssignStopLng(e.target.value)}
                      />
                    </div>
                  </div>
                  <Button onClick={assignStudentToRoute} disabled={saving || routes.length === 0} className="w-full bg-blue-600 hover:bg-blue-700 sm:w-auto">
                    Ajouter l&apos;élève à la ligne
                  </Button>
                </div>

                <div className="space-y-3 rounded-xl border border-slate-100 bg-white p-3 sm:p-4">
                  <h3 className="text-sm font-semibold text-slate-900">Inscrits par ligne</h3>
                  {routes.length === 0 ? (
                    <p className="text-sm text-slate-500">Aucune ligne. Créez-en une dans la carte « Lignes ».</p>
                  ) : (
                    <ul className="space-y-4 max-h-[28rem] overflow-y-auto pr-1">
                      {routes.map((r) => (
                        <li key={r.id} className="border-b border-slate-100 pb-3 last:border-0">
                          <p className="text-sm font-medium text-slate-900">{r.name}</p>
                          {r.routeStudents.length === 0 ? (
                            <p className="text-xs text-slate-500 mt-1">Aucun élève sur cette ligne.</p>
                          ) : (
                            <ul className="mt-2 space-y-1">
                              {r.routeStudents.map((rs) => (
                                <li
                                  key={rs.id}
                                  className="flex flex-col gap-2 rounded-md bg-slate-50 px-2.5 py-2 text-sm sm:flex-row sm:items-center sm:justify-between"
                                >
                                  <span className="min-w-0">
                                    {rs.student.firstName} {rs.student.lastName}
                                    <span className="text-slate-500"> · {rs.student.email}</span>
                                    {rs.stopName ? (
                                      <span className="block text-xs text-slate-500">Arrêt : {rs.stopName}</span>
                                    ) : null}
                                  </span>
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    title="Retirer de la ligne"
                                    className="h-8 w-full text-red-600 hover:text-red-700 hover:bg-red-50 sm:w-auto"
                                    onClick={() => removeStudentFromRoute(rs.id)}
                                    disabled={saving}
                                  >
                                    <Trash2 className="h-4 w-4" />
                                    <span className="sr-only">Retirer</span>
                                  </Button>
                                </li>
                              ))}
                            </ul>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="px-4 pt-4 sm:px-6">
              <CardTitle className="text-base sm:text-lg">Trajets en cours</CardTitle>
              <CardDescription className="text-xs sm:text-sm">
                {activeTrips.length === 0
                  ? "Aucun trajet actif."
                  : `${activeTrips.length} trajet(s) — actualisation auto 15 s`}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 px-4 pb-4 sm:px-6 sm:pb-6">
              {activeTrips.length === 0 ? (
                <p className="text-sm text-slate-500">Le chauffeur démarre un trajet depuis l&apos;espace chauffeur.</p>
              ) : (
                <ul className="space-y-2">
                  {activeTrips.map((t) => (
                    <li
                      key={t.id}
                      className="rounded-lg border border-slate-200 p-3 text-sm flex flex-col gap-1.5 sm:flex-row sm:justify-between sm:gap-2"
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

            </CardContent>
          </Card>
        </>
      )}
    </motion.div>
  )
}
