"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { ArrowLeft, Loader2 } from "lucide-react"
import { PageHeader } from "@/frontend/components/admin-ui/PageHeader"
import { Button } from "@/frontend/components/ui/button"
import { Card, CardContent } from "@/frontend/components/ui/card"
import { Input } from "@/frontend/components/ui/input"
import { Label } from "@/frontend/components/ui/label"
import { Textarea } from "@/frontend/components/ui/textarea"
import { Badge } from "@/frontend/components/ui/badge"
import { MEETING_STATUSES } from "@/lib/orientation/constants"

type Meeting = {
  id: number
  studentName: string
  postTitle: string | null
  subject: string
  status: string
  message: string
  proposedAvailability: string | null
  meetingLink: string | null
  meetingLocation: string | null
  adminResponse: string | null
}

export default function AdminOrientationReunionsPage() {
  const [rows, setRows] = useState<Meeting[]>([])
  const [loading, setLoading] = useState(true)
  const [savingId, setSavingId] = useState<number | null>(null)
  const [draft, setDraft] = useState<Record<number, { status: string; meetingLink: string; meetingLocation: string; adminResponse: string }>>({})

  const load = () => {
    setLoading(true)
    fetch("/api/admin/orientation/reunions", { credentials: "include" })
      .then((r) => r.json())
      .then((d) => setRows(d.success ? d.data : []))
      .finally(() => setLoading(false))
  }

  useEffect(() => { load() }, [])

  const save = async (id: number) => {
    const d = draft[id] ?? { status: "ACCEPTED", meetingLink: "", meetingLocation: "", adminResponse: "" }
    setSavingId(id)
    try {
      const res = await fetch("/api/admin/orientation/reunions", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ id, ...d, confirmedAt: d.status === "ACCEPTED" ? new Date().toISOString() : null }),
      })
      const json = await res.json()
      if (!json.success) throw new Error(json.error)
      load()
    } finally {
      setSavingId(null)
    }
  }

  return (
    <div className="space-y-6 p-4 md:p-6">
      <Button asChild variant="ghost" size="sm" className="gap-2 -ml-2">
        <Link href="/admin/orientation"><ArrowLeft className="w-4 h-4" />Retour</Link>
      </Button>
      <PageHeader title="Demandes de réunion" subtitle="Accepter, refuser ou planifier les réunions d'orientation." />

      {loading ? (
        <p className="flex items-center gap-2 text-slate-500"><Loader2 className="w-4 h-4 animate-spin" />Chargement…</p>
      ) : rows.length === 0 ? (
        <p className="text-slate-500">Aucune demande de réunion.</p>
      ) : (
        <div className="space-y-4">
          {rows.map((m) => {
            const d = draft[m.id] ?? {
              status: m.status,
              meetingLink: m.meetingLink ?? "",
              meetingLocation: m.meetingLocation ?? "",
              adminResponse: m.adminResponse ?? "",
            }
            return (
              <Card key={m.id}>
                <CardContent className="p-4 space-y-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <strong>{m.studentName}</strong>
                    <Badge variant="outline">{MEETING_STATUSES.find((s) => s.value === m.status)?.label ?? m.status}</Badge>
                    {m.postTitle && <span className="text-sm text-slate-500">— {m.postTitle}</span>}
                  </div>
                  <p className="font-medium">{m.subject}</p>
                  <p className="text-sm text-slate-600 whitespace-pre-wrap">{m.message}</p>
                  {m.proposedAvailability && <p className="text-xs text-slate-500">Disponibilités : {m.proposedAvailability}</p>}
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="space-y-1">
                      <Label>Statut</Label>
                      <select
                        className="w-full border rounded-md h-9 px-2 text-sm"
                        value={d.status}
                        onChange={(e) => setDraft({ ...draft, [m.id]: { ...d, status: e.target.value } })}
                      >
                        {MEETING_STATUSES.map((s) => (
                          <option key={s.value} value={s.value}>{s.label}</option>
                        ))}
                      </select>
                    </div>
                    <div className="space-y-1">
                      <Label>Lien réunion</Label>
                      <Input value={d.meetingLink} onChange={(e) => setDraft({ ...draft, [m.id]: { ...d, meetingLink: e.target.value } })} />
                    </div>
                    <div className="space-y-1">
                      <Label>Lieu</Label>
                      <Input value={d.meetingLocation} onChange={(e) => setDraft({ ...draft, [m.id]: { ...d, meetingLocation: e.target.value } })} />
                    </div>
                    <div className="space-y-1 sm:col-span-2">
                      <Label>Réponse admin</Label>
                      <Textarea rows={2} value={d.adminResponse} onChange={(e) => setDraft({ ...draft, [m.id]: { ...d, adminResponse: e.target.value } })} />
                    </div>
                  </div>
                  <Button size="sm" disabled={savingId === m.id} onClick={() => save(m.id)}>
                    {savingId === m.id ? <Loader2 className="w-4 h-4 animate-spin" /> : "Enregistrer"}
                  </Button>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}
