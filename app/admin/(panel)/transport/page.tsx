/**
 * Admin Transport – accepter les demandes et grouper par adresse
 * Les élèves ayant la même adresse sont mis dans le même groupe de transport.
 */

"use client"

import { useState, useEffect, useMemo } from "react"
import Link from "next/link"
import { Loader2, MapPin, CheckCircle, Route } from "lucide-react"
import { Button } from "@/frontend/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/frontend/components/ui/card"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/frontend/components/ui/select"
import { PageHeader } from "@/frontend/components/admin-ui/PageHeader"

interface TransportRow {
  id: number
  studentId: number
  firstName: string
  lastName: string
  email: string
  filiere: string
  annee: string
  address: string
  acceptedAddress: string
  transportAccepted: boolean
  transportGroup: number | null
  liveRouteId: number | null
  liveRouteName: string | null
  createdAt: string
}

interface GroupSummary {
  group: number
  address: string
  count: number
  students: { id: number; firstName: string; lastName: string; email: string; address: string }[]
}

interface LiveRouteOption {
  id: number
  name: string
}

export default function AdminTransportPage() {
  const [list, setList] = useState<TransportRow[]>([])
  const [liveRoutes, setLiveRoutes] = useState<LiveRouteOption[]>([])
  const [schoolYear, setSchoolYear] = useState("")
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [assigning, setAssigning] = useState(false)
  const [assigningLiveGroup, setAssigningLiveGroup] = useState<number | null>(null)
  const [groupRoutePick, setGroupRoutePick] = useState<Record<number, string>>({})
  const [assignMessage, setAssignMessage] = useState<{ type: "success" | "error"; text: string } | null>(null)
  const [lastResult, setLastResult] = useState<{
    totalAccepted: number
    groupCount: number
    byGroup: GroupSummary[]
  } | null>(null)

  const fetchList = async () => {
    setLoading(true)
    setError(null)
    try {
      const [res, liveRes] = await Promise.all([
        fetch("/api/admin/transport", { credentials: "include" }),
        fetch("/api/admin/transport-live", { credentials: "include" }),
      ])
      const json = await res.json()
      if (!res.ok) {
        setError(json?.error ?? "Erreur lors du chargement")
        setList([])
        return
      }
      if (json.success && json.data) {
        setList(json.data.list ?? [])
        setSchoolYear(json.data.schoolYear ?? "")
      }
      const liveJson = await liveRes.json()
      if (liveRes.ok && liveJson.success && Array.isArray(liveJson.data?.routes)) {
        setLiveRoutes(
          liveJson.data.routes.map((r: { id: number; name: string }) => ({
            id: r.id,
            name: r.name,
          }))
        )
      }
    } catch {
      setError("Erreur réseau.")
      setList([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchList()
  }, [])

  const acceptedGroupsFromList = useMemo(() => {
    const map = new Map<number, { group: number; address: string; rows: TransportRow[] }>()
    for (const row of list) {
      if (!row.transportAccepted || row.transportGroup == null) continue
      const g = row.transportGroup
      if (!map.has(g)) {
        map.set(g, {
          group: g,
          address: row.acceptedAddress || row.address,
          rows: [],
        })
      }
      map.get(g)!.rows.push(row)
    }
    return Array.from(map.values())
      .sort((a, b) => a.group - b.group)
      .map((x) => ({
        group: x.group,
        address: x.address,
        count: x.rows.length,
        unassigned: x.rows.filter((r) => !r.liveRouteId).length,
        students: x.rows.map((r) => ({
          id: r.studentId,
          firstName: r.firstName,
          lastName: r.lastName,
          email: r.email,
          address: r.acceptedAddress || r.address,
          liveRouteName: r.liveRouteName,
        })),
      }))
  }, [list])

  const acceptAndAssign = async () => {
    setAssigning(true)
    setAssignMessage(null)
    setLastResult(null)
    try {
      const res = await fetch("/api/admin/transport", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({}),
      })
      const json = await res.json()
      if (!res.ok) {
        setAssignMessage({ type: "error", text: json?.error ?? "Erreur lors de la répartition" })
        return
      }
      if (json.success && json.data) {
        setAssignMessage({
          type: "success",
          text: `${json.data.totalAccepted} élève(s) accepté(s), répartis en ${json.data.groupCount} groupe(s).`,
        })
        setLastResult({
          totalAccepted: json.data.totalAccepted,
          groupCount: json.data.groupCount,
          byGroup: json.data.byGroup ?? [],
        })
        await fetchList()
      }
    } catch {
      setAssignMessage({ type: "error", text: "Erreur réseau." })
    } finally {
      setAssigning(false)
    }
  }

  const assignGroupToLive = async (group: number) => {
    const routeId = groupRoutePick[group]
    if (!routeId) {
      setAssignMessage({ type: "error", text: "Choisissez une ligne transport live pour ce groupe." })
      return
    }
    setAssigningLiveGroup(group)
    setAssignMessage(null)
    try {
      const res = await fetch("/api/admin/transport", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          action: "assignToLiveRoute",
          routeId: Number(routeId),
          transportGroup: group,
        }),
      })
      const json = await res.json()
      if (!res.ok || !json.success) {
        setAssignMessage({ type: "error", text: json?.error ?? "Erreur d'affectation" })
        return
      }
      setAssignMessage({
        type: "success",
        text: `Groupe ${group} : ${json.data.assigned} élève(s) ajouté(s) à la ligne${json.data.skipped ? ` (${json.data.skipped} déjà inscrits)` : ""}.`,
      })
      await fetchList()
    } catch {
      setAssignMessage({ type: "error", text: "Erreur réseau." })
    } finally {
      setAssigningLiveGroup(null)
    }
  }

  const pendingCount = list.filter((x) => !x.transportAccepted).length
  const acceptedCount = list.filter((x) => x.transportAccepted).length

  const renderGroupAssign = (g: { group: number; address: string; count: number; unassigned?: number }) => (
    <div key={g.group} className="rounded-lg border border-slate-200 bg-slate-50/50 p-3 space-y-3 dark:border-slate-700 dark:bg-slate-800/30">
      <div className="space-y-1 text-sm">
        <p className="font-semibold text-slate-900 dark:text-white">
          Groupe {g.group}
          <span className="font-normal text-slate-500">
            {" "}
            ({g.count} élève{g.count > 1 ? "s" : ""}
            {g.unassigned != null && g.unassigned > 0 ? (
              <span className="text-amber-700 dark:text-amber-300"> · {g.unassigned} sans ligne live</span>
            ) : null}
            )
          </span>
        </p>
        <p className="text-slate-700 dark:text-slate-300 inline-flex items-start gap-1.5">
          <MapPin className="h-4 w-4 shrink-0 mt-0.5 text-slate-500" />
          <span>{g.address}</span>
        </p>
      </div>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <Select
          value={groupRoutePick[g.group] ?? ""}
          onValueChange={(v) => setGroupRoutePick((prev) => ({ ...prev, [g.group]: v }))}
          disabled={liveRoutes.length === 0 || assigningLiveGroup === g.group}
        >
          <SelectTrigger className="w-full bg-white dark:bg-slate-900">
            <SelectValue placeholder="Ligne live…" />
          </SelectTrigger>
          <SelectContent position="popper" className="z-[350] max-h-[min(16rem,50vh)]">
            {liveRoutes.map((r) => (
              <SelectItem key={r.id} value={String(r.id)}>
                {r.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button
          size="sm"
          className="w-full shrink-0 sm:w-auto"
          onClick={() => assignGroupToLive(g.group)}
          disabled={assigningLiveGroup === g.group || liveRoutes.length === 0}
        >
          {assigningLiveGroup === g.group ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            "Affecter à la ligne"
          )}
        </Button>
      </div>
    </div>
  )

  return (
    <div className="space-y-4 sm:space-y-6">
      <PageHeader
        title="Transport"
        subtitle={
          <>
            Demandes des élèves, adresses acceptées et affectation aux lignes du{" "}
            <Link href="/admin/transport-live" className="text-blue-600 hover:underline">
              transport live
            </Link>{" "}
            (année {schoolYear || "—"}).
          </>
        }
      />

      <Card className="border-slate-200 dark:border-slate-700 overflow-visible">
        <CardHeader className="px-4 pt-4 pb-3 sm:px-6">
          <CardTitle className="text-base sm:text-lg flex items-center gap-2">
            <MapPin className="w-5 h-5 shrink-0" />
            Grouper par secteur
          </CardTitle>
          <CardDescription className="text-xs sm:text-sm">
            Les élèves ayant choisi le même secteur seront acceptés et mis dans un même groupe. L&apos;adresse acceptée
            apparaît ensuite dans le tableau et sur l&apos;espace élève.
          </CardDescription>
        </CardHeader>
        <CardContent className="px-4 pb-4 sm:px-6 sm:pb-6">
          <Button className="w-full sm:w-auto" onClick={acceptAndAssign} disabled={assigning || list.length === 0}>
            {assigning ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin mr-2" />
                Répartition…
              </>
            ) : (
              "Accepter et grouper par secteur"
            )}
          </Button>
          {assignMessage && (
            <div className="mt-4">
              <div
                className={`rounded-lg px-4 py-2 text-sm ${
                  assignMessage.type === "success"
                    ? "bg-blue-50 dark:bg-blue-900/30 text-blue-800 dark:text-blue-200"
                    : "bg-red-50 dark:bg-red-900/30 text-red-800 dark:text-red-200"
                }`}
              >
                {assignMessage.text}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {acceptedGroupsFromList.length > 0 && (
        <Card className="border-blue-200 dark:border-blue-800 overflow-visible">
          <CardHeader className="px-4 pt-4 pb-3 sm:px-6">
            <CardTitle className="text-base sm:text-lg flex items-center gap-2">
              <Route className="w-5 h-5 shrink-0 text-blue-600" />
              Affecter aux lignes transport live
            </CardTitle>
            <CardDescription className="text-xs sm:text-sm">
              Chaque groupe accepté est inscrit sur une ligne avec l&apos;adresse comme arrêt de bus.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 px-4 pb-4 sm:px-6 sm:pb-6">
            {liveRoutes.length === 0 && (
              <p className="text-sm text-amber-800 dark:text-amber-200">
                Créez d&apos;abord une ligne dans{" "}
                <Link href="/admin/transport-live" className="underline">
                  Transport live
                </Link>
                .
              </p>
            )}
            {acceptedGroupsFromList.map((g) => renderGroupAssign(g))}
          </CardContent>
        </Card>
      )}

      {lastResult && lastResult.byGroup.length > 0 && (
        <Card className="border-slate-200 dark:border-slate-700">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <CheckCircle className="w-5 h-5 text-blue-600" />
              Groupes constitués
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {lastResult.byGroup.map((g) => (
              <div key={g.group} className="rounded-lg border border-slate-200 dark:border-slate-700 overflow-hidden">
                <div className="bg-slate-100 dark:bg-slate-800 px-4 py-2 font-medium text-slate-900 dark:text-white flex items-center gap-2 flex-wrap">
                  <span>Groupe {g.group}</span>
                  <span className="text-slate-500 dark:text-slate-400">—</span>
                  <span className="flex items-center gap-1">
                    <MapPin className="w-4 h-4" />
                    {g.address}
                  </span>
                  <span className="text-slate-500 dark:text-slate-400">({g.count} élève(s))</span>
                </div>
                <ul className="divide-y divide-slate-200 dark:divide-slate-700">
                  {g.students.map((s) => (
                    <li key={s.id} className="px-4 py-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
                      <span className="font-medium text-slate-900 dark:text-white">
                        {s.firstName} {s.lastName}
                      </span>
                      <span className="text-slate-500 dark:text-slate-400">{s.email}</span>
                      {s.address && (
                        <span className="flex items-center gap-1 text-slate-500 dark:text-slate-400">
                          <MapPin className="w-3.5 h-3.5" />
                          {s.address}
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      <Card className="border-slate-200 dark:border-slate-700">
        <CardHeader>
          <CardTitle>Demandes de transport</CardTitle>
          <CardDescription>
            {list.length} demande(s) — {acceptedCount} acceptée(s), {pendingCount} en attente
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-8 h-8 animate-spin text-slate-400" />
            </div>
          ) : error ? (
            <p className="text-red-600 dark:text-red-400 py-4">{error}</p>
          ) : list.length === 0 ? (
            <p className="text-slate-500 dark:text-slate-400 py-8 text-center">
              Aucune demande de transport pour l&apos;année en cours.
            </p>
          ) : (
            <div className="space-y-3">
              <div className="admin-table-wrap hidden md:block">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Nom</th>
                      <th>Email</th>
                      <th>Filière / Année</th>
                      <th>Secteur demandé</th>
                      <th>Adresse acceptée</th>
                      <th>Ligne live</th>
                      <th>Statut</th>
                    </tr>
                  </thead>
                  <tbody>
                    {list.map((row) => (
                      <tr key={row.id}>
                        <td>
                          {row.firstName} {row.lastName}
                        </td>
                        <td
                          className="portal-td-clip text-slate-600"
                          title={row.email || undefined}
                        >
                          {row.email?.trim() ? row.email : "—"}
                        </td>
                        <td className="text-slate-600 whitespace-nowrap">
                          {row.filiere?.trim() || "—"} / {row.annee?.trim() || "—"}
                        </td>
                        <td
                          className="portal-td-clip text-slate-500"
                          title={row.address || undefined}
                        >
                          {row.address?.trim() ? row.address : "—"}
                        </td>
                        <td
                          className="portal-td-clip text-slate-700"
                          title={
                            row.transportAccepted
                              ? row.acceptedAddress || row.address || undefined
                              : undefined
                          }
                        >
                          {row.transportAccepted
                            ? row.acceptedAddress?.trim() || row.address?.trim() || "—"
                            : "—"}
                        </td>
                        <td className="text-slate-600">{row.liveRouteName ?? "—"}</td>
                        <td>
                          {row.transportAccepted && row.transportGroup != null ? (
                            <span className="admin-table-badge admin-table-badge--info">
                              Groupe {row.transportGroup}
                            </span>
                          ) : (
                            <span className="admin-table-badge admin-table-badge--warning">
                              En attente
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="portal-table-mobile-list md:hidden">
                {list.map((row) => (
                  <div key={row.id} className="portal-table-mobile-card">
                    <p className="portal-table-mobile-card-title">
                      {row.firstName} {row.lastName}
                    </p>
                    <p className="portal-table-mobile-card-meta break-all">{row.email || "—"}</p>
                    <p className="portal-table-mobile-card-meta">
                      {row.filiere || "—"} / {row.annee || "—"}
                      {" · "}
                      Secteur : {row.address?.trim() ? row.address : "—"}
                    </p>
                    <p className="portal-table-mobile-card-meta">
                      Adresse acceptée :{" "}
                      {row.transportAccepted
                        ? row.acceptedAddress?.trim() || row.address?.trim() || "—"
                        : "—"}
                    </p>
                    <p className="portal-table-mobile-card-meta">
                      Ligne live : {row.liveRouteName ?? "—"}
                    </p>
                    <div className="mt-2">
                      {row.transportAccepted && row.transportGroup != null ? (
                        <span className="admin-table-badge admin-table-badge--info">
                          Groupe {row.transportGroup}
                        </span>
                      ) : (
                        <span className="admin-table-badge admin-table-badge--warning">
                          En attente
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
