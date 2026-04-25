/**
 * Admin Transport – accepter les demandes et grouper par adresse
 * Les élèves ayant la même adresse sont mis dans le même groupe de transport.
 */

"use client"

import { useState, useEffect } from "react"
import { motion } from "framer-motion"
import { Bus, Loader2, MapPin, CheckCircle } from "lucide-react"
import { Button } from "@/frontend/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/frontend/components/ui/card"

interface TransportRow {
  id: number
  studentId: number
  firstName: string
  lastName: string
  email: string
  filiere: string
  annee: string
  address: string
  transportAccepted: boolean
  transportGroup: number | null
  createdAt: string
}

interface GroupSummary {
  group: number
  address: string
  count: number
  students: { id: number; firstName: string; lastName: string; email: string; address: string }[]
}

export default function AdminTransportPage() {
  const [list, setList] = useState<TransportRow[]>([])
  const [schoolYear, setSchoolYear] = useState("")
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [assigning, setAssigning] = useState(false)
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
      const res = await fetch("/api/admin/transport", { credentials: "include" })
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

  const pendingCount = list.filter((x) => !x.transportAccepted).length
  const acceptedCount = list.filter((x) => x.transportAccepted).length

  return (
    <div className="space-y-6">
      <div>
        <h1 className="portal-title-invert flex items-center gap-2">
          <Bus className="w-7 h-7 text-blue-600" />
          Transport
        </h1>
        <p className="text-slate-600 dark:text-slate-400 mt-1">
          Acceptez les demandes et groupez par ville : les élèves de la même ville sont regroupés dans un même transport (année {schoolYear || "—"}).
        </p>
      </div>

      {/* Grouper par adresse */}
      <Card className="border-slate-200 dark:border-slate-700">
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <MapPin className="w-5 h-5" />
            Grouper par ville
          </CardTitle>
          <CardDescription>
            Les élèves ayant choisi la même ville seront acceptés et mis dans un même groupe de transport. Chaque ville = un groupe.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button onClick={acceptAndAssign} disabled={assigning || list.length === 0}>
            {assigning ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin mr-2" />
                Répartition…
              </>
            ) : (
              "Accepter et grouper par ville"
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

      {/* Résumé des groupes après répartition */}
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

      {/* Liste des demandes */}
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
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-700 text-left text-slate-600 dark:text-slate-400">
                    <th className="pb-2 pr-4 font-medium">Nom</th>
                    <th className="pb-2 pr-4 font-medium">Email</th>
                    <th className="pb-2 pr-4 font-medium">Filière / Année</th>
                    <th className="pb-2 pr-4 font-medium">Ville</th>
                    <th className="pb-2 font-medium">Statut</th>
                  </tr>
                </thead>
                <tbody>
                  {list.map((row) => (
                    <tr
                      key={row.id}
                      className="border-b border-slate-100 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50"
                    >
                      <td className="py-3 pr-4 font-medium text-slate-900 dark:text-white">
                        {row.firstName} {row.lastName}
                      </td>
                      <td className="py-3 pr-4 text-slate-600 dark:text-slate-400">{row.email}</td>
                      <td className="py-3 pr-4 text-slate-600 dark:text-slate-400">
                        {row.filiere} / {row.annee}
                      </td>
                      <td className="py-3 pr-4 text-slate-500 dark:text-slate-400">
                        {row.address || "—"}
                      </td>
                      <td className="py-3">
                        {row.transportAccepted && row.transportGroup != null ? (
                          <span className="inline-flex items-center rounded-full bg-blue-100 dark:bg-blue-900/40 text-blue-800 dark:text-blue-200 px-2.5 py-0.5 text-xs font-medium">
                            Groupe {row.transportGroup}
                          </span>
                        ) : (
                          <span className="inline-flex items-center rounded-full bg-amber-100 dark:bg-amber-900/40 text-amber-800 dark:text-amber-200 px-2.5 py-0.5 text-xs font-medium">
                            En attente
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
