"use client"

import { useState, useEffect, useCallback } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { Bus, Loader2, ArrowLeft, MapPin } from "lucide-react"
import { Button } from "@/frontend/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/frontend/components/ui/card"

interface ActiveTrip {
  id: number
  status: string
  lastLat: number | null
  lastLng: number | null
  lastLocationAt: string | null
  transport: { name: string; plateNumber: string | null }
  route: { name: string }
}

function osmEmbedUrl(lat: number, lng: number) {
  const delta = 0.008
  const bbox = `${lng - delta},${lat - delta},${lng + delta},${lat + delta}`
  return `https://www.openstreetmap.org/export/embed.html?bbox=${encodeURIComponent(bbox)}&layer=mapnik&marker=${lat}%2C${lng}`
}

export default function ParentTransportPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [activeTrips, setActiveTrips] = useState<ActiveTrip[]>([])
  const [notifications, setNotifications] = useState<Array<{ id: number; message: string; createdAt: string; type: string }>>([])
  const [routes, setRoutes] = useState<Array<{ route: { name: string }; student: { firstName: string; lastName: string } }>>([])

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
    load()
    const t = setInterval(load, 20000)
    return () => clearInterval(t)
  }, [load])

  const trip = activeTrips[0]

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-slate-50 p-4 max-w-2xl mx-auto space-y-4">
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
        Suivi du bus uniquement. Votre position n&apos;est jamais collectée.
      </p>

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

      {trip ? (
        <Card>
          <CardHeader>
            <CardTitle>Bus en route</CardTitle>
            <CardDescription>
              {trip.transport.name}
              {trip.transport.plateNumber ? ` (${trip.transport.plateNumber})` : ""} — {trip.route.name}
              {trip.lastLocationAt &&
                ` · Dernière MAJ ${new Date(trip.lastLocationAt).toLocaleTimeString("fr-FR")}`}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {trip.lastLat != null && trip.lastLng != null ? (
              <iframe
                title="Position du bus"
                className="w-full h-64 rounded-lg border border-slate-200"
                src={osmEmbedUrl(trip.lastLat, trip.lastLng)}
              />
            ) : (
              <p className="text-sm text-slate-500 flex items-center gap-1">
                <MapPin className="h-4 w-4" /> En attente de la première position GPS…
              </p>
            )}
          </CardContent>
        </Card>
      ) : (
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
