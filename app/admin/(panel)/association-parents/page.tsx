"use client"

import { useEffect, useState } from "react"
import { Users, CalendarDays, Megaphone, PartyPopper } from "lucide-react"
import { Button } from "@/frontend/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/frontend/components/ui/card"
import { Input } from "@/frontend/components/ui/input"
import { PageHeader } from "@/frontend/components/admin-ui"

type ParentItem = { id: number; firstName: string | null; lastName: string | null; email: string }
type Member = { id: number; role: string; parent: ParentItem }
type Meeting = { id: number; titre: string; date: string; description: string | null }
type EventItem = { id: number; nom: string; date: string; description: string | null; registrations?: Array<{ id: number }> }
type Association = {
  id: number
  nomAssociation: string
  description: string | null
  presidentId: number
  members: Member[]
}

export default function AdminParentAssociationPage() {
  const [association, setAssociation] = useState<Association | null>(null)
  const [parents, setParents] = useState<ParentItem[]>([])
  const [meetings, setMeetings] = useState<Meeting[]>([])
  const [events, setEvents] = useState<EventItem[]>([])

  const [createForm, setCreateForm] = useState({ nomAssociation: "", description: "", presidentId: "" })
  const [memberForm, setMemberForm] = useState({ parentId: "", role: "MEMBRE" })
  const [meetingForm, setMeetingForm] = useState({ titre: "", date: "", description: "" })
  const [eventForm, setEventForm] = useState({ nom: "", date: "", description: "" })
  const [messageForm, setMessageForm] = useState({ title: "", message: "" })
  const [status, setStatus] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  const loadData = async () => {
    setIsLoading(true)
    const res = await fetch("/api/admin/parent-association", { credentials: "include" })
    const data = await res.json().catch(() => null)
    if (!res.ok || !data?.success) {
      setStatus(data?.error || "Impossible de charger l'association des parents.")
      setAssociation(null)
      setParents([])
      setIsLoading(false)
      return
    }
    setAssociation(data.data?.association ?? null)
    setParents(Array.isArray(data.data?.parents) ? data.data.parents : [])

    const assocId = data.data?.association?.id
    if (!assocId) {
      setIsLoading(false)
      return
    }
    const [mRes, eRes] = await Promise.all([
      fetch(`/api/admin/parent-association/meetings?associationId=${assocId}`, { credentials: "include" }),
      fetch(`/api/admin/parent-association/events?associationId=${assocId}`, { credentials: "include" }),
    ])
    const [mData, eData] = await Promise.all([mRes.json(), eRes.json()])
    if (mData?.success) setMeetings(mData.data.meetings ?? [])
    if (eData?.success) setEvents(eData.data.events ?? [])
    setIsLoading(false)
  }

  useEffect(() => {
    loadData()
  }, [])

  const submitCreateAssociation = async (e: React.FormEvent) => {
    e.preventDefault()
    setStatus(null)
    const res = await fetch("/api/admin/parent-association", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        nomAssociation: createForm.nomAssociation,
        description: createForm.description || null,
        presidentId: Number(createForm.presidentId),
      }),
    })
    const data = await res.json()
    setStatus(data?.error || "Association créée")
    await loadData()
  }

  const submitMember = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!association) return
    const res = await fetch("/api/admin/parent-association/members", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        associationId: association.id,
        parentId: Number(memberForm.parentId),
        role: memberForm.role,
      }),
    })
    const data = await res.json()
    setStatus(data?.error || "Membre ajouté")
    await loadData()
  }

  const submitMeeting = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!association) return
    const res = await fetch("/api/admin/parent-association/meetings", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        associationId: association.id,
        titre: meetingForm.titre,
        date: meetingForm.date,
        description: meetingForm.description || null,
      }),
    })
    const data = await res.json()
    setStatus(data?.error || "Réunion créée")
    setMeetingForm({ titre: "", date: "", description: "" })
    await loadData()
  }

  const submitEvent = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!association) return
    const res = await fetch("/api/admin/parent-association/events", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        associationId: association.id,
        nom: eventForm.nom,
        date: eventForm.date,
        description: eventForm.description || null,
      }),
    })
    const data = await res.json()
    setStatus(data?.error || "Événement créé")
    setEventForm({ nom: "", date: "", description: "" })
    await loadData()
  }

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!association) return
    const res = await fetch("/api/admin/parent-association/messages", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ associationId: association.id, ...messageForm }),
    })
    const data = await res.json()
    setStatus(data?.error || "Annonce envoyée")
    setMessageForm({ title: "", message: "" })
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Association des parents d'élèves"
        subtitle="Gestion des membres, réunions, événements et communication."
      />

      {status && <div className="text-sm rounded border border-slate-200 bg-slate-50 px-3 py-2">{status}</div>}

      {!association ? (
        <Card>
          <CardHeader><CardTitle>Créer l'association</CardTitle></CardHeader>
          <CardContent>
            {isLoading ? (
              <p className="text-sm text-slate-500">Chargement des parents...</p>
            ) : parents.length === 0 ? (
              <div className="rounded border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800 mb-3">
                Aucun compte parent trouvé. Créez d'abord des comptes parents, puis revenez sélectionner le président.
              </div>
            ) : null}
            <form className="grid gap-3 max-w-xl" onSubmit={submitCreateAssociation}>
              <Input placeholder="Nom de l'association" value={createForm.nomAssociation} onChange={(e) => setCreateForm((s) => ({ ...s, nomAssociation: e.target.value }))} />
              <Input placeholder="Description" value={createForm.description} onChange={(e) => setCreateForm((s) => ({ ...s, description: e.target.value }))} />
              <select className="h-10 rounded-md border border-slate-200 px-3 text-sm" value={createForm.presidentId} onChange={(e) => setCreateForm((s) => ({ ...s, presidentId: e.target.value }))} required disabled={parents.length === 0}>
                <option value="">Choisir le président (parent)</option>
                {parents.map((p) => <option key={p.id} value={p.id}>{`${p.firstName ?? ""} ${p.lastName ?? ""}`.trim() || p.email}</option>)}
              </select>
              <Button type="submit" disabled={parents.length === 0}>Créer</Button>
            </form>
          </CardContent>
        </Card>
      ) : (
        <>
          <Card>
            <CardHeader><CardTitle className="flex items-center gap-2"><Users className="w-5 h-5" />Membres</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div className="portal-association-identity">
                <p className="portal-association-name">
                  {association.nomAssociation?.trim() || "Association des parents"}
                </p>
                {association.description?.trim() && association.description.trim() !== "." ? (
                  <p className="portal-association-desc">{association.description}</p>
                ) : (
                  <p className="portal-association-desc text-slate-500">
                    Association officielle des parents d&apos;élèves de l&apos;établissement.
                  </p>
                )}
              </div>
              <ul className="space-y-2">
                {association.members.map((m) => (
                  <li key={m.id} className="flex items-center justify-between rounded-xl border border-slate-200/90 bg-white/80 px-3 py-2.5 text-sm">
                    <span className="font-medium text-slate-800">
                      {`${m.parent.firstName ?? ""} ${m.parent.lastName ?? ""}`.trim() || m.parent.email}
                    </span>
                    <span className="portal-association-role">{m.role}</span>
                  </li>
                ))}
              </ul>
              <form className="grid gap-2 sm:grid-cols-3" onSubmit={submitMember}>
                <select className="h-10 rounded-md border border-slate-200 px-3 text-sm" value={memberForm.parentId} onChange={(e) => setMemberForm((s) => ({ ...s, parentId: e.target.value }))} required>
                  <option value="">Parent à ajouter</option>
                  {parents.map((p) => <option key={p.id} value={p.id}>{`${p.firstName ?? ""} ${p.lastName ?? ""}`.trim() || p.email}</option>)}
                </select>
                <Input placeholder="Rôle (MEMBRE, SECRETAIRE...)" value={memberForm.role} onChange={(e) => setMemberForm((s) => ({ ...s, role: e.target.value.toUpperCase() }))} />
                <Button type="submit">Ajouter membre</Button>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="flex items-center gap-2"><CalendarDays className="w-5 h-5" />Réunions</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              <form className="grid gap-2 sm:grid-cols-4" onSubmit={submitMeeting}>
                <Input placeholder="Titre" value={meetingForm.titre} onChange={(e) => setMeetingForm((s) => ({ ...s, titre: e.target.value }))} />
                <Input type="datetime-local" value={meetingForm.date} onChange={(e) => setMeetingForm((s) => ({ ...s, date: e.target.value }))} />
                <Input placeholder="Description" value={meetingForm.description} onChange={(e) => setMeetingForm((s) => ({ ...s, description: e.target.value }))} />
                <Button type="submit">Créer réunion</Button>
              </form>
              {meetings.map((m) => (
                <div key={m.id} className="rounded border border-slate-200 px-3 py-2 text-sm">
                  <div className="font-medium">{m.titre}</div>
                  <div className="text-slate-500">{new Date(m.date).toLocaleString("fr-FR")}</div>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="flex items-center gap-2"><PartyPopper className="w-5 h-5" />Événements</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              <form className="grid gap-2 sm:grid-cols-4" onSubmit={submitEvent}>
                <Input placeholder="Nom" value={eventForm.nom} onChange={(e) => setEventForm((s) => ({ ...s, nom: e.target.value }))} />
                <Input type="datetime-local" value={eventForm.date} onChange={(e) => setEventForm((s) => ({ ...s, date: e.target.value }))} />
                <Input placeholder="Description" value={eventForm.description} onChange={(e) => setEventForm((s) => ({ ...s, description: e.target.value }))} />
                <Button type="submit">Créer événement</Button>
              </form>
              {events.map((ev) => (
                <div key={ev.id} className="rounded border border-slate-200 px-3 py-2 text-sm">
                  <div className="font-medium">{ev.nom}</div>
                  <div className="text-slate-500">{new Date(ev.date).toLocaleString("fr-FR")} - {(ev.registrations ?? []).length} inscrits</div>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="flex items-center gap-2"><Megaphone className="w-5 h-5" />Communication</CardTitle></CardHeader>
            <CardContent>
              <form className="grid gap-2 sm:grid-cols-3" onSubmit={sendMessage}>
                <Input placeholder="Titre annonce" value={messageForm.title} onChange={(e) => setMessageForm((s) => ({ ...s, title: e.target.value }))} />
                <Input placeholder="Message" value={messageForm.message} onChange={(e) => setMessageForm((s) => ({ ...s, message: e.target.value }))} />
                <Button type="submit">Envoyer aux membres</Button>
              </form>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  )
}
