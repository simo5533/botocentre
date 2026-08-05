"use client"

import { useState, useEffect, useRef, useCallback } from "react"
import { useRouter } from "next/navigation"
import { Bus, Loader2, Play, Pause, Square, MapPin } from "lucide-react"
import { PortalSubpage } from "@/frontend/components/portal/PortalSubpage"
import { Button } from "@/frontend/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/frontend/components/ui/card"
import { Label } from "@/frontend/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/frontend/components/ui/select"

interface Trip {
  id: number
  status: string
  route: { id: number; name: string }
  transport: { id: number; name: string }
}

export default function DriverTransportPage() {
  const router = useRouter()
  const watchIdRef = useRef<number | null>(null)
  const [loading, setLoading] = useState(true)
  const [buses, setBuses] = useState<Array<{ id: number; name: string }>>([])
  const [routes, setRoutes] = useState<Array<{ id: number; name: string }>>([])
  const [activeTrip, setActiveTrip] = useState<Trip | null>(null)
  const [transportId, setTransportId] = useState<string>("")
  const [routeId, setRouteId] = useState<string>("")
  const [consent, setConsent] = useState(false)
  const [statusMsg, setStatusMsg] = useState("")
  const [gpsOn, setGpsOn] = useState(false)
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    const [meRes, routesRes] = await Promise.all([
      fetch("/api/driver/auth/me", { credentials: "include" }),
      fetch("/api/driver/routes", { credentials: "include" }),
    ])
    if (!meRes.ok) {
      router.replace("/driver/login")
      return
    }
    const me = await meRes.json()
    if (me.success) {
      setActiveTrip(me.data.activeTrip ?? null)
      const driverBuses = me.data.driver?.busTransportsAsDriver ?? []
      setBuses(driverBuses)
      if (driverBuses.length === 1) setTransportId(String(driverBuses[0].id))
    }
    if (routesRes.ok) {
      const r = await routesRes.json()
      if (r.success) {
        setRoutes(r.data.routes ?? [])
        setBuses((prev) => (prev.length ? prev : r.data.buses ?? []))
      }
    }
    setLoading(false)
  }, [router])

  useEffect(() => {
    load()
  }, [load])

  const sendLocation = useCallback(
    async (tripId: number, lat: number, lng: number, accuracy?: number) => {
      await fetch("/api/transport/trips/location", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tripId, lat, lng, accuracy }),
      })
    },
    []
  )

  const startGps = useCallback(
    (tripId: number) => {
      if (!navigator.geolocation) {
        setStatusMsg("Géolocalisation non supportée sur cet appareil.")
        return
      }
      if (watchIdRef.current != null) navigator.geolocation.clearWatch(watchIdRef.current)
      watchIdRef.current = navigator.geolocation.watchPosition(
        (pos) => {
          void sendLocation(tripId, pos.coords.latitude, pos.coords.longitude, pos.coords.accuracy)
        },
        () => setStatusMsg("Impossible d'obtenir le GPS."),
        { enableHighAccuracy: true, maximumAge: 5000, timeout: 15000 }
      )
      setGpsOn(true)
    },
    [sendLocation]
  )

  const stopGps = () => {
    if (watchIdRef.current != null) {
      navigator.geolocation.clearWatch(watchIdRef.current)
      watchIdRef.current = null
    }
    setGpsOn(false)
  }

  useEffect(() => {
    if (activeTrip?.status === "STARTED" && activeTrip.id) {
      startGps(activeTrip.id)
    }
    return () => stopGps()
  }, [activeTrip?.id, activeTrip?.status, startGps])

  const startTrip = async () => {
    if (!transportId || !routeId || !consent) {
      setStatusMsg("Sélectionnez bus et ligne, et acceptez le partage GPS.")
      return
    }
    setBusy(true)
    setStatusMsg("")
    try {
      let lat: number | undefined
      let lng: number | undefined
      if (navigator.geolocation) {
        const pos = await new Promise<GeolocationPosition>((resolve, reject) =>
          navigator.geolocation.getCurrentPosition(resolve, reject, { enableHighAccuracy: true })
        )
        lat = pos.coords.latitude
        lng = pos.coords.longitude
      }
      const res = await fetch("/api/transport/trips/start", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          transportId: Number(transportId),
          routeId: Number(routeId),
          lat,
          lng,
          driverConsented: true,
        }),
      })
      const json = await res.json()
      if (!res.ok || !json.success) {
        setStatusMsg(json.error ?? "Échec du démarrage")
        return
      }
      await load()
      setStatusMsg("Trajet démarré — position envoyée au serveur.")
    } catch {
      setStatusMsg("Erreur réseau")
    } finally {
      setBusy(false)
    }
  }

  const pauseTrip = async () => {
    if (!activeTrip) return
    setBusy(true)
    stopGps()
    const res = await fetch("/api/transport/trips/pause", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tripId: activeTrip.id }),
    })
    const json = await res.json()
    if (json.success) await load()
    setBusy(false)
  }

  const finishTrip = async () => {
    if (!activeTrip) return
    // Action irréversible déclenchée depuis un téléphone en conduite : on confirme.
    if (!confirm("Terminer le trajet et arrêter le partage GPS ?")) return
    setBusy(true)
    stopGps()
    const res = await fetch("/api/transport/trips/finish", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tripId: activeTrip.id }),
    })
    const json = await res.json()
    if (json.success) {
      setActiveTrip(null)
      await load()
      setStatusMsg("Trajet terminé.")
    }
    setBusy(false)
  }


  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
      </div>
    )
  }

  return (
    <PortalSubpage
      title="Transport en direct"
      subtitle="Partagez la position GPS du bus pendant le trajet."
      maxWidth="lg"
      leading={<Bus className="h-7 w-7 shrink-0 text-blue-600" aria-hidden />}
    >
      {statusMsg && (
        <p
          role="status"
          aria-live="polite"
          className="rounded-[var(--bs-radius-card)] border border-[var(--bs-border-strong)] bg-[var(--bs-primary-soft)] px-3 py-2.5 text-sm font-medium text-[var(--bs-primary-strong)]"
        >
          {statusMsg}
        </p>
      )}

      {activeTrip ? (
        <Card className="admin-data-card">
          <CardHeader>
            <CardTitle className="text-lg">Trajet en cours</CardTitle>
            <CardDescription>
              {activeTrip.transport.name} — {activeTrip.route.name} ({activeTrip.status})
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            {/*
              L'état GPS est annoncé par le texte et l'icône, jamais par la seule couleur.
              Boutons hauts et pleine largeur : usage à une main, écran en plein soleil.
            */}
            <p
              className="flex items-center gap-2 rounded-[var(--bs-radius-control)] border border-[var(--bs-border-strong)] bg-[var(--bs-surface-soft)] px-3 py-2.5 text-sm font-semibold text-[var(--bs-navy)]"
              role="status"
              aria-live="polite"
            >
              <MapPin className="h-5 w-5 shrink-0" aria-hidden />
              GPS {gpsOn && activeTrip.status === "STARTED" ? "actif" : "inactif"}
            </p>
            {activeTrip.status === "STARTED" && (
              <Button variant="outline" onClick={pauseTrip} disabled={busy} className="h-14 w-full text-base">
                <Pause className="mr-2 h-5 w-5" aria-hidden /> Mettre en pause
              </Button>
            )}
            <Button
              variant="destructive"
              onClick={finishTrip}
              disabled={busy}
              className="h-14 w-full text-base"
            >
              <Square className="mr-2 h-5 w-5" aria-hidden /> Terminer le trajet
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Card className="admin-data-card">
          <CardHeader>
            <CardTitle className="text-lg">Démarrer un trajet</CardTitle>
            <CardDescription>Seul le bus est géolocalisé, jamais les élèves.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {buses.length === 0 ? (
              <p className="text-sm text-red-600">Aucun bus assigné. Contactez l&apos;administration.</p>
            ) : (
              <>
                <div className="space-y-2">
                  <Label>Bus</Label>
                  <Select value={transportId} onValueChange={setTransportId}>
                    <SelectTrigger>
                      <SelectValue placeholder="Choisir le bus" />
                    </SelectTrigger>
                    <SelectContent>
                      {buses.map((b) => (
                        <SelectItem key={b.id} value={String(b.id)}>
                          {b.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Ligne</Label>
                  <Select value={routeId} onValueChange={setRouteId}>
                    <SelectTrigger>
                      <SelectValue placeholder="Choisir la ligne" />
                    </SelectTrigger>
                    <SelectContent>
                      {routes.map((r) => (
                        <SelectItem key={r.id} value={String(r.id)}>
                          {r.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <label className="flex min-h-11 cursor-pointer items-start gap-3 rounded-[var(--bs-radius-control)] border border-[var(--bs-border)] bg-[var(--bs-surface-soft)] p-3 text-sm text-[var(--bs-text-secondary)]">
                  <input
                    type="checkbox"
                    checked={consent}
                    onChange={(e) => setConsent(e.target.checked)}
                    className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--bs-primary)]"
                  />
                  J&apos;accepte le partage de la position GPS du bus pendant ce trajet.
                </label>
                <Button className="h-14 w-full text-base" onClick={startTrip} disabled={busy}>
                  <Play className="mr-2 h-5 w-5" aria-hidden /> Démarrer le trajet
                </Button>
              </>
            )}
          </CardContent>
        </Card>
      )}
    </PortalSubpage>
  )
}
