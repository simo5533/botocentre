"use client"

import { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { ArrowLeft, Users, CalendarDays, PartyPopper, Plus } from "lucide-react"
import { Button } from "@/frontend/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/frontend/components/ui/card"
import { Input } from "@/frontend/components/ui/input"

type AssociationResponse = {
  association: {
    id: number
    nomAssociation: string
    description: string | null
    members: Array<{ id: number; role: string; parent: { id: number; firstName: string | null; lastName: string | null; email: string } }>
    meetings: Array<{ id: number; titre: string; date: string; description: string | null }>
    events: Array<{ id: number; nom: string; date: string; description: string | null; registrations: Array<{ parentId: number }> }>
  } | null
  role: string | null
  isPresident: boolean
  me: { parentId: number }
}

export default function ParentAssociationPage() {
  const [data, setData] = useState<AssociationResponse | null>(null)
  const [status, setStatus] = useState<string | null>(null)
  const [meetingForm, setMeetingForm] = useState({ titre: "", date: "", description: "" })
  const [eventForm, setEventForm] = useState({ nom: "", date: "", description: "" })

  const parentAuthHeaders = (): HeadersInit => {
    if (typeof window === "undefined") return {}
    const token = sessionStorage.getItem("parent-token")
    return token ? { Authorization: `Bearer ${token}` } : {}
  }

  const load = async () => {
    const res = await fetch("/api/parent/association", { credentials: "include", headers: parentAuthHeaders() })
    const json = await res.json()
    if (!res.ok || !json?.success) return
    setData(json.data)
  }

  useEffect(() => {
    load()
  }, [])

  const registeredIds = useMemo(() => {
    const ids = new Set<number>()
    if (!data?.association || !data.me) return ids
    for (const ev of data.association.events) {
      if (ev.registrations.some((r) => r.parentId === data.me.parentId)) ids.add(ev.id)
    }
    return ids
  }, [data])

  const toggleRegister = async (eventId: number, isRegistered: boolean) => {
    const method = isRegistered ? "DELETE" : "POST"
    const res = await fetch(`/api/parent/association/events/${eventId}/register`, {
      method,
      credentials: "include",
      headers: parentAuthHeaders(),
    })
    const d = await res.json()
    setStatus(d?.error || (isRegistered ? "Désinscription effectuée" : "Inscription effectuée"))
    await load()
  }

  const createMeeting = async (e: React.FormEvent) => {
    e.preventDefault()
    const res = await fetch("/api/parent/association/meetings", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json", ...parentAuthHeaders() },
      body: JSON.stringify(meetingForm),
    })
    const d = await res.json()
    setStatus(d?.error || "Réunion créée")
    setMeetingForm({ titre: "", date: "", description: "" })
    await load()
  }

  const createEvent = async (e: React.FormEvent) => {
    e.preventDefault()
    const res = await fetch("/api/parent/association/events", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json", ...parentAuthHeaders() },
      body: JSON.stringify(eventForm),
    })
    const d = await res.json()
    setStatus(d?.error || "Événement créé")
    setEventForm({ nom: "", date: "", description: "" })
    await load()
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <main className="max-w-5xl mx-auto p-6 space-y-6">
        <div className="flex items-center gap-3">
          <Link href="/parent/dashboard" className="text-sm text-slate-600 hover:text-blue-600 inline-flex items-center gap-1">
            <ArrowLeft className="w-4 h-4" /> Retour
          </Link>
        </div>

        <div>
          <h1 className="portal-title">Association des parents d'élèves</h1>
          <p className="text-sm text-slate-600 mt-1">Consultation, participation et gestion selon votre rôle.</p>
        </div>

        {status && <div className="text-sm rounded border border-slate-200 bg-white px-3 py-2">{status}</div>}

        {!data?.association ? (
          <Card><CardContent className="py-8 text-sm text-slate-500">Aucune association disponible pour votre compte.</CardContent></Card>
        ) : (
          <>
            <Card>
              <CardHeader><CardTitle className="flex items-center gap-2"><Users className="w-5 h-5" />{data.association.nomAssociation}</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                <p className="text-sm text-slate-600">{data.association.description || "Sans description"}</p>
                <p className="text-sm">Votre rôle : <strong>{data.role ?? "MEMBRE"}</strong></p>
                <ul className="space-y-2">
                  {data.association.members.map((m) => (
                    <li key={m.id} className="text-sm rounded border border-slate-200 px-3 py-2 flex justify-between">
                      <span>{`${m.parent.firstName ?? ""} ${m.parent.lastName ?? ""}`.trim() || m.parent.email}</span>
                      <span className="font-medium">{m.role}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>

            <Card>
              <CardHeader><CardTitle className="flex items-center gap-2"><CalendarDays className="w-5 h-5" />Réunions</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                {data.isPresident && (
                  <form className="grid gap-2 sm:grid-cols-4" onSubmit={createMeeting}>
                    <Input placeholder="Titre" value={meetingForm.titre} onChange={(e) => setMeetingForm((s) => ({ ...s, titre: e.target.value }))} />
                    <Input type="datetime-local" value={meetingForm.date} onChange={(e) => setMeetingForm((s) => ({ ...s, date: e.target.value }))} />
                    <Input placeholder="Description" value={meetingForm.description} onChange={(e) => setMeetingForm((s) => ({ ...s, description: e.target.value }))} />
                    <Button type="submit"><Plus className="w-4 h-4 mr-1" />Ajouter</Button>
                  </form>
                )}
                {data.association.meetings.map((m) => (
                  <div key={m.id} className="rounded border border-slate-200 px-3 py-2 text-sm">
                    <div className="font-medium">{m.titre}</div>
                    <div className="text-slate-500">{new Date(m.date).toLocaleString("fr-FR")}</div>
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card>
              <CardHeader><CardTitle className="flex items-center gap-2"><PartyPopper className="w-5 h-5" />Événements & participation</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                {data.isPresident && (
                  <form className="grid gap-2 sm:grid-cols-4" onSubmit={createEvent}>
                    <Input placeholder="Nom événement" value={eventForm.nom} onChange={(e) => setEventForm((s) => ({ ...s, nom: e.target.value }))} />
                    <Input type="datetime-local" value={eventForm.date} onChange={(e) => setEventForm((s) => ({ ...s, date: e.target.value }))} />
                    <Input placeholder="Description" value={eventForm.description} onChange={(e) => setEventForm((s) => ({ ...s, description: e.target.value }))} />
                    <Button type="submit"><Plus className="w-4 h-4 mr-1" />Ajouter</Button>
                  </form>
                )}
                {data.association.events.map((ev) => {
                  const isRegistered = registeredIds.has(ev.id)
                  return (
                    <div key={ev.id} className="rounded border border-slate-200 px-3 py-2 text-sm flex items-center justify-between gap-3">
                      <div>
                        <div className="font-medium">{ev.nom}</div>
                        <div className="text-slate-500">{new Date(ev.date).toLocaleString("fr-FR")} - {ev.registrations.length} inscrit(s)</div>
                      </div>
                      <Button variant={isRegistered ? "outline" : "default"} onClick={() => toggleRegister(ev.id, isRegistered)}>
                        {isRegistered ? "Se désinscrire" : "S'inscrire"}
                      </Button>
                    </div>
                  )
                })}
              </CardContent>
            </Card>
          </>
        )}
      </main>
    </div>
  )
}
