"use client"

import { useState, useEffect, useCallback } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { Bus, Loader2, ArrowLeft } from "lucide-react"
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
import { LiveBusMap } from "@/frontend/components/transport/LiveBusMap"

interface ActiveTrip {
  id: number
  status: string
  lastLat: number | null
  lastLng: number | null
  lastLocationAt: string | null
  transport: { name: string; plateNumber: string | null }
  route: { name: string }
}

export default function ParentTransportPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [activeTrips, setActiveTrips] = useState<ActiveTrip[]>([])
  const [notifications, setNotifications] = useState<Array<{ id: number; message: string; createdAt: string; type: string }>>([])
  const [routes, setRoutes] = useState<Array<{ route: { name: string }; student: { firstName: string; lastName: string } }>>([])
  const [selectedTripId, setSelectedTripId] = useState<number | null>(null)

  const parentAuthHeaders = (): HeadersInit => {
    if (typeof window === "undefined") return {}
    const token = sessionStorage.getItem("parent-token")
    return token ? { Authorization: `Bearer ${token}` } : {}
  }

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/parent/transport", {
        credentials: "include",
        headers: parentAuthHeaders(),
      })
      if (!res.ok) {
        router.replace("/parent/login")
        return
      }
      const json = await res.json()
      if (json.success) {
        setActiveTrips(json.data.activeTrips ?? [])
        setNotifications(json.data.notifications ?? [])
        setRoutes(json.data.routes ?? [])
      }
    } finally {
      setLoading(false)
    }
  }, [router])

  useEffect(() => {
    if (activeTrips.length === 0) {
      setSelectedTripId(null)
      return
    }
    setSelectedTripId((prev) =>
      prev != null && activeTrips.some((t) => t.id === prev) ? prev : activeTrips[0].id
    )
  }, [activeTrips])

  useEffect(() => {
    load()
    const t = setInterval(load, 20000)
    return () => clearInterval(t)
  }, [load])

  const selectedTrip =
    activeTrips.length === 0
      ? undefined
      : activeTrips.find((t) => t.id === selectedTripId) ?? activeTrips[0]

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-slate-50 p-4 max-w-4xl mx-auto space-y-4">
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="sm" asChild>
          <Link href="/parent/dashboard">
            <ArrowLeft className="h-4 w-4 mr-1" /> Tableau de bord
          </Link>
        </Button>
      </div>

      <h1 className="text-2xl font-bold flex items-center gap-2">
        <Bus className="h-7 w-7 text-blue-600" />
        Transport scolaire
      </h1>
      <p className="text-sm text-slate-600">
        Carte : position du bus (chauffeur) uniquement. Votre position n&apos;est jamais collectée.
      </p>

      {activeTrips.length > 0 && selectedTrip && (
        <Card className="border-blue-100 shadow-sm overflow-hidden">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg">Carte — bus en route</CardTitle>
            <CardDescription>
              {selectedTrip.transport.name}
              {selectedTrip.transport.plateNumber ? ` (${selectedTrip.transport.plateNumber})` : ""} — ligne «{" "}
              {selectedTrip.route.name} » ({selectedTrip.status})
            </CardDescription>
            {activeTrips.length > 1 && (
              <div className="flex flex-col sm:flex-row sm:items-center gap-2 pt-2">
                <Label className="text-sm text-slate-700 shrink-0 sm:w-40">Autre ligne suivie</Label>
                <Select value={String(selectedTripId ?? selectedTrip.id)} onValueChange={(v) => setSelectedTripId(Number(v))}>
                  <SelectTrigger className="w-full sm:max-w-md bg-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {activeTrips.map((t) => (
                      <SelectItem key={t.id} value={String(t.id)}>
                        {t.route.name} · {t.transport.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
          </CardHeader>
          <CardContent>
            <LiveBusMap
              lat={selectedTrip.lastLat}
              lng={selectedTrip.lastLng}
              lastUpdatedAt={selectedTrip.lastLocationAt}
              iframeClassName="h-[min(380px,50vh)]"
            />
          </CardContent>
        </Card>
      )}

      {routes.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Lignes de vos enfants</CardTitle>
          </CardHeader>
          <CardContent className="text-sm space-y-1">
            {routes.map((rs, i) => (
              <p key={i}>
                {rs.student.firstName} {rs.student.lastName} — {rs.route.name}
              </p>
            ))}
          </CardContent>
        </Card>
      )}

      {activeTrips.length === 0 && (
        <Card>
          <CardContent className="py-8 text-center text-slate-500 text-sm">
            Aucun trajet en cours pour le moment.
          </CardContent>
        </Card>
      )}

      {notifications.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Notifications transport</CardTitle>
          </CardHeader>
          <CardContent className="text-sm space-y-2 max-h-48 overflow-y-auto">
            {notifications.map((n) => (
              <div key={n.id} className="border-b border-slate-100 pb-2">
                <p>{n.message}</p>
                <p className="text-xs text-slate-400">{new Date(n.createdAt).toLocaleString("fr-FR")}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  )
}
