"use client"

import { useCallback, useEffect, useState } from "react"
import Link from "next/link"
import {
  ExternalLink,
  Loader2,
  RefreshCw,
  Save,
  Link2,
  CheckCircle2,
  AlertCircle,
  Clock,
} from "lucide-react"
import { Button } from "@/frontend/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/frontend/components/ui/card"
import { Input } from "@/frontend/components/ui/input"
import { Label } from "@/frontend/components/ui/label"

type MassarConfig = {
  enabled: boolean
  portalUrl: string
  apiBaseUrl: string | null
  establishmentCode: string | null
}

type QueueItem = {
  id: number
  entityType: string
  entityId: number
  status: string
  attempts: number
  lastError: string | null
  syncedAt: string | null
  createdAt: string
  student: {
    id: number
    firstName: string
    lastName: string
    codeMassar: string | null
    registrationNumber: string | null
  }
  payload: Record<string, unknown> | null
}

type StudentRow = {
  id: number
  firstName: string
  lastName: string
  email: string
  codeMassar: string | null
  registrationNumber: string | null
}

const STATUS_LABEL: Record<string, string> = {
  PENDING: "En attente",
  SYNCED: "Synchronisé",
  FAILED: "Échec",
  SKIPPED: "Ignoré",
}

export default function AdminMassarPage() {
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [syncing, setSyncing] = useState(false)
  const [config, setConfig] = useState<MassarConfig>({
    enabled: false,
    portalUrl: "https://massar.men.gov.ma/",
    apiBaseUrl: "",
    establishmentCode: "",
  })
  const [stats, setStats] = useState({
    pending: 0,
    failed: 0,
    synced: 0,
    skipped: 0,
    studentsWithoutCode: 0,
  })
  const [queue, setQueue] = useState<QueueItem[]>([])
  const [message, setMessage] = useState<string | null>(null)
  const [mapSearch, setMapSearch] = useState("")
  const [students, setStudents] = useState<StudentRow[]>([])
  const [mapLoading, setMapLoading] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch("/api/admin/massar", { credentials: "include" })
      const data = await res.json()
      if (res.ok && data.success) {
        const c = data.data.config as MassarConfig
        setConfig({
          enabled: c.enabled,
          portalUrl: c.portalUrl,
          apiBaseUrl: c.apiBaseUrl ?? "",
          establishmentCode: c.establishmentCode ?? "",
        })
        setStats(data.data.stats)
        setQueue(data.data.queue ?? [])
      }
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const saveConfig = async () => {
    setSaving(true)
    setMessage(null)
    try {
      const res = await fetch("/api/admin/massar", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "saveConfig",
          config: {
            enabled: config.enabled,
            portalUrl: config.portalUrl || "https://massar.men.gov.ma/",
            apiBaseUrl: config.apiBaseUrl?.trim() || null,
            establishmentCode: config.establishmentCode?.trim() || null,
          },
        }),
      })
      const data = await res.json()
      if (!res.ok) {
        setMessage(data.error ?? "Erreur enregistrement")
        return
      }
      setMessage("Configuration MASSAR enregistrée.")
      await load()
    } finally {
      setSaving(false)
    }
  }

  const runSync = async () => {
    setSyncing(true)
    setMessage(null)
    try {
      const res = await fetch("/api/admin/massar", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "syncNow", limit: 100 }),
      })
      const data = await res.json()
      if (!res.ok) {
        setMessage(data.error ?? "Synchronisation impossible")
        return
      }
      setMessage(
        `Traitement : ${data.data.processed} ligne(s) — ${data.data.synced} OK, ${data.data.failed} échec(s), ${data.data.skipped} ignorée(s).`
      )
      await load()
    } finally {
      setSyncing(false)
    }
  }

  const loadStudents = async () => {
    setMapLoading(true)
    try {
      const params = new URLSearchParams({ view: "students-mapping" })
      if (mapSearch.trim()) params.set("q", mapSearch.trim())
      const res = await fetch(`/api/admin/massar?${params}`, { credentials: "include" })
      const data = await res.json()
      if (res.ok && data.success) setStudents(data.data.students ?? [])
    } finally {
      setMapLoading(false)
    }
  }

  const updateCode = async (studentId: number, codeMassar: string) => {
    await fetch("/api/admin/massar", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "updateStudentCode", studentId, codeMassar }),
    })
    await loadStudents()
    await load()
  }

  return (
    <div className="space-y-6 p-4 sm:p-6 max-w-6xl">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <Link2 className="h-7 w-7 text-indigo-600" />
            MASSAR — synchronisation
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Les absences et notes saisies dans le portail sont envoyées vers MASSAR (si l&apos;API est configurée).
          </p>
        </div>
        <Button type="button" variant="outline" asChild>
          <a href={config.portalUrl || "https://massar.men.gov.ma/"} target="_blank" rel="noopener noreferrer">
            <ExternalLink className="h-4 w-4 mr-2" />
            Ouvrir le portail MASSAR
          </a>
        </Button>
      </div>

      {message && (
        <div className="rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-900">
          {message}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="pt-4">
            <p className="text-xs text-slate-500">En attente</p>
            <p className="text-2xl font-bold text-amber-700">{stats.pending}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="text-xs text-slate-500">Synchronisés</p>
            <p className="text-2xl font-bold text-emerald-700">{stats.synced}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="text-xs text-slate-500">Échecs</p>
            <p className="text-2xl font-bold text-red-700">{stats.failed}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="text-xs text-slate-500">Élèves sans code Massar</p>
            <p className="text-2xl font-bold text-slate-800">{stats.studentsWithoutCode}</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Configuration</CardTitle>
          <CardDescription>
            Activez la synchro et renseignez l&apos;URL de l&apos;API fournie par votre établissement / le MEN. Variable
            serveur optionnelle : <code className="text-xs">MASSAR_API_BASE_URL</code>,{" "}
            <code className="text-xs">MASSAR_API_TOKEN</code>.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={config.enabled}
              onChange={(e) => setConfig((c) => ({ ...c, enabled: e.target.checked }))}
            />
            Activer la synchronisation automatique (notes + absences)
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label>URL portail MASSAR</Label>
              <Input
                className="mt-1"
                value={config.portalUrl}
                onChange={(e) => setConfig((c) => ({ ...c, portalUrl: e.target.value }))}
              />
            </div>
            <div>
              <Label>Code établissement</Label>
              <Input
                className="mt-1"
                value={config.establishmentCode ?? ""}
                onChange={(e) => setConfig((c) => ({ ...c, establishmentCode: e.target.value }))}
                placeholder="ex. établissement"
              />
            </div>
            <div className="sm:col-span-2">
              <Label>URL API de synchronisation</Label>
              <Input
                className="mt-1"
                value={config.apiBaseUrl ?? ""}
                onChange={(e) => setConfig((c) => ({ ...c, apiBaseUrl: e.target.value }))}
                placeholder="https://…/api (fournie par l'administration / intégrateur MASSAR)"
              />
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button type="button" onClick={saveConfig} disabled={saving}>
              {saving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Save className="h-4 w-4 mr-2" />}
              Enregistrer
            </Button>
            <Button type="button" variant="secondary" onClick={runSync} disabled={syncing || loading}>
              {syncing ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <RefreshCw className="h-4 w-4 mr-2" />}
              Relancer la file d&apos;attente
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Liaison code Massar — élèves</CardTitle>
          <CardDescription>
            Chaque élève doit avoir un code Massar pour la synchronisation. Sinon le numéro d&apos;immatriculation est
            utilisé s&apos;il correspond au code Massar.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex flex-wrap gap-2">
            <Input
              placeholder="Rechercher un élève…"
              value={mapSearch}
              onChange={(e) => setMapSearch(e.target.value)}
              className="max-w-xs"
            />
            <Button type="button" variant="outline" onClick={loadStudents} disabled={mapLoading}>
              {mapLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Afficher"}
            </Button>
            <Button type="button" variant="link" asChild>
              <Link href="/admin/students">Gérer les fiches élèves</Link>
            </Button>
          </div>
          {students.length > 0 && (
            <ul className="border rounded-lg divide-y max-h-64 overflow-y-auto text-sm">
              {students.map((s) => (
                <li key={s.id} className="p-2 flex flex-wrap items-center gap-2">
                  <span className="font-medium min-w-[140px]">
                    {s.firstName} {s.lastName}
                  </span>
                  <Input
                    className="h-8 w-36"
                    defaultValue={s.codeMassar ?? ""}
                    placeholder="Code Massar"
                    onBlur={(e) => {
                      const v = e.target.value.trim()
                      if (v !== (s.codeMassar ?? "")) updateCode(s.id, v)
                    }}
                  />
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>File de synchronisation récente</CardTitle>
          <CardDescription>
            Chaque absence ou note enregistrée crée une entrée. Statut mis à jour après envoi vers l&apos;API MASSAR.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex justify-center py-8">
              <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
            </div>
          ) : queue.length === 0 ? (
            <p className="text-sm text-slate-500">Aucune entrée pour le moment.</p>
          ) : (
            <ul className="divide-y border rounded-lg">
              {queue.map((q) => (
                <li key={q.id} className="p-3 text-sm flex flex-col gap-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium">
                      {q.student.firstName} {q.student.lastName}
                    </span>
                    <span className="text-xs rounded px-2 py-0.5 bg-slate-100">
                      {q.entityType === "GRADE" ? "Note" : "Absence"}
                    </span>
                    <StatusBadge status={q.status} />
                  </div>
                  {q.lastError && <p className="text-xs text-red-600">{q.lastError}</p>}
                  <p className="text-xs text-slate-400">
                    {new Date(q.createdAt).toLocaleString("fr-FR")}
                    {q.syncedAt ? ` · sync ${new Date(q.syncedAt).toLocaleString("fr-FR")}` : ""}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

function StatusBadge({ status }: { status: string }) {
  const label = STATUS_LABEL[status] ?? status
  if (status === "SYNCED") {
    return (
      <span className="inline-flex items-center gap-1 text-xs text-emerald-700">
        <CheckCircle2 className="h-3.5 w-3.5" />
        {label}
      </span>
    )
  }
  if (status === "FAILED") {
    return (
      <span className="inline-flex items-center gap-1 text-xs text-red-700">
        <AlertCircle className="h-3.5 w-3.5" />
        {label}
      </span>
    )
  }
  if (status === "PENDING") {
    return (
      <span className="inline-flex items-center gap-1 text-xs text-amber-700">
        <Clock className="h-3.5 w-3.5" />
        {label}
      </span>
    )
  }
  return <span className="text-xs text-slate-500">{label}</span>
}
