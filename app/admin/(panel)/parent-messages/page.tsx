/**
 * Réclamations parents et rapports professeur (e-mail + historique).
 */

"use client"

import { useEffect, useState } from "react"
import { Loader2, MessageSquare, UserCircle, Send } from "lucide-react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/frontend/components/ui/card"
import { Button } from "@/frontend/components/ui/button"
import { Input } from "@/frontend/components/ui/input"
import { Label } from "@/frontend/components/ui/label"
import { PageHeader } from "@/frontend/components/admin-ui/PageHeader"

type Complaint = {
  id: number
  subject: string
  message: string
  status: string
  createdAt: string
  parent: { id: number; email: string; firstName: string | null; lastName: string | null }
  student: { id: number; firstName: string; lastName: string; email: string }
}

type Report = {
  id: number
  isClassWide?: boolean
  summaryLine: string
  body: string
  createdAt: string
  professor: { id: number; email: string; firstName: string | null; lastName: string | null }
  student: { id: number; firstName: string; lastName: string; email: string } | null
  classe: { id: number; name: string } | null
}

export default function AdminParentMessagesPage() {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [complaints, setComplaints] = useState<Complaint[]>([])
  const [reports, setReports] = useState<Report[]>([])

  const [admRegistrationNumber, setAdmRegistrationNumber] = useState("")
  const [admSubject, setAdmSubject] = useState("")
  const [admMessage, setAdmMessage] = useState("")
  const [admSending, setAdmSending] = useState(false)
  const [admFormMsg, setAdmFormMsg] = useState<{ ok: boolean; text: string } | null>(null)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    fetch("/api/admin/parent-messages", { credentials: "include" })
      .then(async (r) => {
        const d = await r.json().catch(() => ({}))
        if (!r.ok) throw new Error(d?.error || "Chargement impossible")
        if (!d.success) throw new Error(d?.error || "Erreur")
        if (!cancelled) {
          setComplaints(d.data?.complaints ?? [])
          setReports(d.data?.reports ?? [])
          setError(null)
        }
      })
      .catch((e) => {
        if (!cancelled) setError(e instanceof Error ? e.message : "Erreur")
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  const sendAdminParentEmail = async () => {
    setAdmFormMsg(null)
    const reg = admRegistrationNumber.trim()
    if (!reg) {
      setAdmFormMsg({ ok: false, text: "Indiquez l’immatriculation de l’élève." })
      return
    }
    const sub = admSubject.trim()
    const msg = admMessage.trim()
    if (!sub || !msg) {
      setAdmFormMsg({ ok: false, text: "Objet et message sont requis." })
      return
    }
    setAdmSending(true)
    try {
      const res = await fetch("/api/admin/parent-reclamation-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ registrationNumber: reg, subject: sub, message: msg }),
      })
      const d = await res.json().catch(() => ({}))
      if (!res.ok) {
        setAdmFormMsg({ ok: false, text: d?.error || "Envoi impossible." })
        return
      }
      setAdmFormMsg({ ok: true, text: `E-mail envoyé (${d?.data?.email ?? "ok"}).` })
      setAdmSubject("")
      setAdmMessage("")
    } catch {
      setAdmFormMsg({ ok: false, text: "Erreur réseau." })
    } finally {
      setAdmSending(false)
    }
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      <PageHeader
        title="Réclamations & rapports"
        subtitle="Consultez les messages des parents et les comptes rendus des professeurs. Envoyez un e-mail au parent d'un élève depuis le formulaire ci-dessous."
      />

      <p className="hidden sm:block text-xs text-slate-500 rounded-lg border border-slate-100 bg-slate-50/80 px-3 py-2">
        Configuration e-mail serveur : Gmail (SMTP) en priorité, sinon Resend. Les dépôts parents et rapports professeur
        utilisent le même service d&apos;envoi.
      </p>

      <Card className="border-blue-200/80 bg-blue-50/30 shadow-sm">
        <CardHeader className="px-4 pt-4 pb-3 sm:px-6">
          <CardTitle className="text-base sm:text-lg">Message au parent</CardTitle>
          <CardDescription className="text-xs sm:text-sm">
            Envoi à l&apos;e-mail du compte parent lié à l&apos;élève. L&apos;élève doit avoir un parent associé dans
            « Étudiants ».
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 px-4 pb-4 sm:px-6 sm:pb-6">
          {admFormMsg && (
            <div
              className={`text-sm rounded-lg border px-3 py-2 ${
                admFormMsg.ok ? "bg-green-50 border-green-200 text-green-800" : "bg-red-50 border-red-200 text-red-700"
              }`}
            >
              {admFormMsg.text}
            </div>
          )}
          <div className="space-y-2">
            <Label htmlFor="adm-sid">Immatriculation élève</Label>
            <Input
              id="adm-sid"
              value={admRegistrationNumber}
              onChange={(e) => setAdmRegistrationNumber(e.target.value)}
              placeholder="ex. 24A1234"
              className="w-full bg-white"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="adm-subj">Objet</Label>
            <Input
              id="adm-subj"
              value={admSubject}
              onChange={(e) => setAdmSubject(e.target.value)}
              className="w-full bg-white"
              maxLength={300}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="adm-msg">Message</Label>
            <textarea
              id="adm-msg"
              value={admMessage}
              onChange={(e) => setAdmMessage(e.target.value)}
              rows={5}
              className="w-full min-h-[120px] rounded-md border border-slate-200 bg-white px-3 py-2 text-sm"
            />
          </div>
          <Button
            type="button"
            className="w-full sm:w-auto"
            onClick={() => void sendAdminParentEmail()}
            disabled={admSending}
          >
            {admSending ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Send className="w-4 h-4 mr-2" />}
            Envoyer au parent
          </Button>
        </CardContent>
      </Card>

      {error && (
        <div className="p-3 rounded-lg border border-red-200 bg-red-50 text-red-800 text-sm">{error}</div>
      )}

      {loading ? (
        <div className="flex items-center justify-center gap-2 text-slate-500 py-12">
          <Loader2 className="w-5 h-5 animate-spin" />
          Chargement…
        </div>
      ) : (
        <div className="grid gap-4 sm:gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader className="px-4 pt-4 pb-3 sm:px-6">
              <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
                <MessageSquare className="w-5 h-5 shrink-0 text-slate-600" />
                Réclamations parents
              </CardTitle>
              <CardDescription className="text-xs sm:text-sm">Dernières demandes reçues.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 px-4 pb-4 sm:px-6 sm:pb-6 max-h-[70vh] overflow-y-auto">
              {complaints.length === 0 ? (
                <p className="text-sm text-slate-500 rounded-lg border border-dashed border-slate-200 p-4 text-center">
                  Aucune réclamation.
                </p>
              ) : (
                complaints.map((c) => (
                  <div key={c.id} className="border border-slate-200 rounded-lg p-3 sm:p-4 text-sm space-y-2 bg-white">
                    <p className="font-semibold text-slate-900 leading-snug">{c.subject}</p>
                    <p className="text-xs text-slate-500">
                      {new Date(c.createdAt).toLocaleString("fr-FR")} · #{c.id} · {c.status}
                    </p>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      <span className="block sm:inline">Parent : {c.parent.email}</span>
                      <span className="hidden sm:inline"> · </span>
                      <span className="block sm:inline">
                        Élève : {c.student.firstName} {c.student.lastName}
                      </span>
                    </p>
                    <p className="text-slate-700 whitespace-pre-wrap text-sm leading-relaxed pt-1 border-t border-slate-100">
                      {c.message}
                    </p>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="px-4 pt-4 pb-3 sm:px-6">
              <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
                <UserCircle className="w-5 h-5 shrink-0 text-slate-600" />
                Rapports professeur
              </CardTitle>
              <CardDescription className="text-xs sm:text-sm">
                Comptes rendus transmis à l&apos;administration et aux familles.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 px-4 pb-4 sm:px-6 sm:pb-6 max-h-[70vh] overflow-y-auto">
              {reports.length === 0 ? (
                <p className="text-sm text-slate-500 rounded-lg border border-dashed border-slate-200 p-4 text-center">
                  Aucun rapport.
                </p>
              ) : (
                reports.map((r) => (
                  <div key={r.id} className="border border-slate-200 rounded-lg p-3 sm:p-4 text-sm space-y-2 bg-white">
                    <p className="font-semibold text-slate-900 leading-snug">{r.summaryLine}</p>
                    <p className="text-xs text-slate-500">
                      {new Date(r.createdAt).toLocaleString("fr-FR")} · #{r.id}
                      {r.classe ? ` · ${r.classe.name}` : ""}
                    </p>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      Prof. : {[r.professor.firstName, r.professor.lastName].filter(Boolean).join(" ") || r.professor.email}
                      {r.isClassWide ? (
                        <>
                          {" "}
                          · <span className="font-medium text-slate-800">Toute la classe</span>
                          {r.classe ? ` (${r.classe.name})` : ""}
                        </>
                      ) : r.student ? (
                        <>
                          {" "}
                          · Élève : {r.student.firstName} {r.student.lastName}
                        </>
                      ) : null}
                    </p>
                    <p className="text-slate-700 whitespace-pre-wrap text-sm leading-relaxed pt-1 border-t border-slate-100">
                      {r.body}
                    </p>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}
