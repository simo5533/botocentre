"use client"

import { useCallback, useEffect, useState } from "react"
import {
  UserPlus,
  Loader2,
  CheckCircle2,
  XCircle,
  Eye,
} from "lucide-react"
import { Button } from "@/frontend/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/frontend/components/ui/card"
import { Input } from "@/frontend/components/ui/input"
import { Label } from "@/frontend/components/ui/label"
import { Badge } from "@/frontend/components/ui/badge"
import { PageHeader } from "@/frontend/components/admin-ui"
import {
  RegistrationTypeSelector,
  type RegistrationType,
} from "@/frontend/components/inscription/RegistrationTypeSelector"
import {
  ENROLLMENT_STATUS,
  ENROLLMENT_STATUS_LABEL,
  type EnrollmentStatus,
} from "@/lib/enrollment/constants"

type EnrollmentRow = {
  id: number
  status: string
  registrationType: RegistrationType | string
  firstName: string
  lastName: string
  email: string
  phone: string | null
  fatherName: string | null
  motherName: string | null
  dateOfBirth: string | null
  placeOfBirth: string | null
  cin: string | null
  address: string | null
  postalCode: string | null
  city: string | null
  codeMassar: string | null
  filiere: string
  annee: string
  tutorFullName: string | null
  tutorPhone: string | null
  tutorRelation: string | null
  parentEmail: string | null
  applicantMessage: string | null
  documentUrl: string | null
  documentFileName: string | null
  rejectionReason: string | null
  createdStudentId: number | null
  createdAt: string
}

type ClasseOption = { id: number; name: string; filiere: string; annee: string }

export default function AdminInscriptionsPage() {
  const [items, setItems] = useState<EnrollmentRow[]>([])
  const [counts, setCounts] = useState({ PENDING: 0, APPROVED: 0, REJECTED: 0 })
  const [filter, setFilter] = useState<string>("PENDING")
  const [registrationType, setRegistrationType] = useState<RegistrationType>("school")
  const [loading, setLoading] = useState(true)
  const [selected, setSelected] = useState<EnrollmentRow | null>(null)
  const [approvePassword, setApprovePassword] = useState("")
  const [classId, setClassId] = useState("")
  const [classes, setClasses] = useState<ClasseOption[]>([])
  const [rejectReason, setRejectReason] = useState("")
  const [processing, setProcessing] = useState(false)
  const [message, setMessage] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (filter && filter !== "all") params.set("status", filter)
      params.set("registrationType", registrationType)
      const res = await fetch(`/api/admin/enrollment-requests?${params}`, { credentials: "include" })
      const data = await res.json()
      if (res.ok && data.success) {
        setItems(data.data.items ?? [])
        setCounts(data.data.counts ?? { PENDING: 0, APPROVED: 0, REJECTED: 0 })
      }
    } finally {
      setLoading(false)
    }
  }, [filter, registrationType])

  useEffect(() => {
    load()
  }, [load])

  useEffect(() => {
    setSelected(null)
  }, [registrationType])

  useEffect(() => {
    fetch("/api/admin/classes", { credentials: "include" })
      .then((r) => r.json())
      .then((d) => {
        if (d.success && Array.isArray(d.data)) {
          setClasses(
            (d.data as { id: number; name: string; filiere: string; annee: string }[]).map((c) => ({
              id: c.id,
              name: c.name,
              filiere: c.filiere,
              annee: c.annee,
            }))
          )
        }
      })
      .catch(() => {})
  }, [])

  const handleApprove = async () => {
    if (!selected) return
    if (approvePassword.length < 6) {
      setMessage("Mot de passe initial : minimum 6 caractères.")
      return
    }
    setProcessing(true)
    setMessage(null)
    try {
      const res = await fetch(`/api/admin/enrollment-requests/${selected.id}`, {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "approve",
          password: approvePassword,
          classId: classId ? Number(classId) : null,
        }),
      })
      const data = await res.json()
      if (!res.ok) {
        setMessage(data?.error ?? "Approbation impossible")
        return
      }
      setMessage(`Compte créé pour ${selected.email}. Communiquez le mot de passe à l'élève.`)
      setSelected(null)
      setApprovePassword("")
      setClassId("")
      await load()
    } finally {
      setProcessing(false)
    }
  }

  const handleReject = async () => {
    if (!selected || !rejectReason.trim()) {
      setMessage("Indiquez un motif de refus.")
      return
    }
    setProcessing(true)
    setMessage(null)
    try {
      const res = await fetch(`/api/admin/enrollment-requests/${selected.id}`, {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "reject", rejectionReason: rejectReason.trim() }),
      })
      const data = await res.json()
      if (!res.ok) {
        setMessage(data?.error ?? "Refus impossible")
        return
      }
      setMessage("Demande refusée.")
      setSelected(null)
      setRejectReason("")
      await load()
    } finally {
      setProcessing(false)
    }
  }

  const filteredClasses = selected
    ? classes.filter((c) => c.filiere === selected.filiere && c.annee === selected.annee)
    : []

  return (
    <div className="space-y-6">
      <PageHeader
        title="Demandes d'inscription"
        subtitle="Vérifiez les demandes envoyées depuis la page publique d'inscription, puis acceptez ou refusez."
      />

      <RegistrationTypeSelector
        value={registrationType}
        onChange={setRegistrationType}
      />

      {message && (
        <div className="rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-900">{message}</div>
      )}

      <div className="grid gap-3 sm:grid-cols-3">
        <Card>
          <CardContent className="pt-4">
            <p className="text-xs text-slate-500">En attente</p>
            <p className="text-2xl font-bold text-amber-700">{counts.PENDING}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="text-xs text-slate-500">Acceptées</p>
            <p className="text-2xl font-bold text-emerald-700">{counts.APPROVED}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="text-xs text-slate-500">Refusées</p>
            <p className="text-2xl font-bold text-red-700">{counts.REJECTED}</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
          <CardTitle>Liste des demandes</CardTitle>
          <select
            className="h-9 rounded-md border border-slate-200 bg-white px-3 text-sm"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          >
            <option value="PENDING">En attente</option>
            <option value="APPROVED">Acceptées</option>
            <option value="REJECTED">Refusées</option>
            <option value="all">Toutes</option>
          </select>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-slate-400" />
            </div>
          ) : items.length === 0 ? (
            <p className="text-sm text-slate-500 py-8 text-center">Aucune demande pour ce filtre.</p>
          ) : (
            <ul className="divide-y border rounded-lg">
              {items.map((r) => (
                <li
                  key={r.id}
                  className="p-3 flex flex-wrap items-center justify-between gap-2 hover:bg-slate-50"
                >
                  <div>
                    <p className="font-medium">
                      {r.firstName} {r.lastName}
                    </p>
                    <p className="text-xs text-slate-500">
                      {r.email} · {r.annee} ({r.filiere})
                      {" · "}
                      {r.registrationType === "application"
                        ? "Application"
                        : "École"}
                    </p>
                    <p className="text-xs text-slate-400">
                      {new Date(r.createdAt).toLocaleString("fr-FR")}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge status={r.status as EnrollmentStatus} />
                    <Button type="button" size="sm" variant="outline" onClick={() => setSelected(r)}>
                      <Eye className="h-4 w-4 mr-1" />
                      Vérifier
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      {selected && (
        <Card className="border-[#2563EB]/30 ring-1 ring-[#2563EB]/10">
          <CardHeader>
            <CardTitle>
              Vérification — {selected.firstName} {selected.lastName}
            </CardTitle>
            <CardDescription>Contrôlez les informations avant validation.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <dl className="grid gap-2 sm:grid-cols-2 text-sm">
              <Info
                label="Type d’inscription"
                value={
                  selected.registrationType === "application"
                    ? "Inscription dans l’application"
                    : "Inscription à l’école"
                }
              />
              <Info label="Email" value={selected.email} />
              <Info label="Téléphone" value={selected.phone} />
              <Info label="Niveau" value={selected.filiere} />
              <Info label="Classe" value={selected.annee} />
              {selected.registrationType === "application" ? (
                <>
                  <Info label="Code Massar" value={selected.codeMassar} />
                  <Info label="CIN" value={selected.cin} />
                  <Info label="Nom du père" value={selected.fatherName} />
                  <Info label="Téléphone du père" value={selected.tutorPhone} />
                </>
              ) : (
                <>
                  <Info label="Date naissance" value={selected.dateOfBirth} />
                  <Info label="Lieu de naissance" value={selected.placeOfBirth} />
                  <Info label="CIN" value={selected.cin} />
                  <Info label="Code Massar" value={selected.codeMassar} />
                  <Info label="Nom du père" value={selected.fatherName} />
                  <Info label="Nom de la mère" value={selected.motherName} />
                  <Info label="Adresse" value={selected.address} />
                  <Info label="Ville" value={[selected.postalCode, selected.city].filter(Boolean).join(" ")} />
                  <Info label="Lien responsable" value={selected.tutorRelation} />
                  <Info label="Responsable" value={selected.tutorFullName} />
                  <Info label="Tél. responsable" value={selected.tutorPhone} />
                  <Info label="Email parent" value={selected.parentEmail} />
                </>
              )}
              <div className="sm:col-span-2">
                <dt className="text-slate-500 text-xs">
                  {selected.registrationType === "application" ? "Pièce scolaire" : "Document joint"}
                </dt>
                <dd className="text-slate-900">
                  {selected.documentUrl ? (
                    <a
                      href={selected.documentUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-medium text-[#2563EB] hover:underline"
                    >
                      {selected.documentFileName || "Ouvrir le document"}
                    </a>
                  ) : (
                    "—"
                  )}
                </dd>
              </div>
            </dl>
            {selected.registrationType !== "application" && selected.applicantMessage && (
              <p className="text-sm text-slate-600 bg-slate-50 rounded-lg p-3">{selected.applicantMessage}</p>
            )}

            {selected.status === ENROLLMENT_STATUS.PENDING && (
              <div className="border-t pt-4 space-y-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <Label>Mot de passe initial du compte *</Label>
                    <Input
                      type="password"
                      className="mt-1"
                      value={approvePassword}
                      onChange={(e) => setApprovePassword(e.target.value)}
                      placeholder="Min. 6 caractères"
                    />
                  </div>
                  <div>
                    <Label>Groupe classe (optionnel)</Label>
                    <select
                      className="mt-1 flex h-10 w-full rounded-md border border-slate-200 bg-white px-3 text-sm"
                      value={classId}
                      onChange={(e) => setClassId(e.target.value)}
                    >
                      <option value="">Attribution automatique</option>
                      {filteredClasses.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    className="bg-emerald-600 hover:bg-emerald-700"
                    onClick={handleApprove}
                    disabled={processing}
                  >
                    {processing ? (
                      <Loader2 className="h-4 w-4 animate-spin mr-2" />
                    ) : (
                      <CheckCircle2 className="h-4 w-4 mr-2" />
                    )}
                    Accepter et créer le compte
                  </Button>
                  <Button type="button" variant="outline" onClick={() => setSelected(null)}>
                    Fermer
                  </Button>
                </div>
                <div className="space-y-2">
                  <Label>Motif de refus</Label>
                  <textarea
                    className="w-full min-h-[70px] rounded-md border border-slate-200 px-3 py-2 text-sm"
                    value={rejectReason}
                    onChange={(e) => setRejectReason(e.target.value)}
                  />
                  <Button
                    type="button"
                    variant="destructive"
                    onClick={handleReject}
                    disabled={processing}
                  >
                    <XCircle className="h-4 w-4 mr-2" />
                    Refuser la demande
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  )
}

function Info({ label, value }: { label: string; value: string | null | undefined }) {
  return (
    <div>
      <dt className="text-slate-500 text-xs">{label}</dt>
      <dd className="text-slate-900">{value?.trim() ? value : "—"}</dd>
    </div>
  )
}

function StatusBadge({ status }: { status: EnrollmentStatus }) {
  const label = ENROLLMENT_STATUS_LABEL[status] ?? status
  if (status === ENROLLMENT_STATUS.APPROVED) {
    return <Badge className="bg-emerald-100 text-emerald-800">{label}</Badge>
  }
  if (status === ENROLLMENT_STATUS.REJECTED) {
    return <Badge className="bg-red-100 text-red-800">{label}</Badge>
  }
  return <Badge className="bg-amber-100 text-amber-800">{label}</Badge>
}
