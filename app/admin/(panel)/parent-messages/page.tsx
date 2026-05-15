/**
 * Réclamations parents et rapports professeur (e-mail + historique).
 */

"use client"

import { useEffect, useState } from "react"
import { Loader2, Mail, MessageSquare, UserCircle, Send } from "lucide-react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/frontend/components/ui/card"
import { Button } from "@/frontend/components/ui/button"
import { Input } from "@/frontend/components/ui/input"
import { Label } from "@/frontend/components/ui/label"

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
    <div className="space-y-6">
      <div>
        <h1 className="portal-title flex items-center gap-2">
          <Mail className="w-7 h-7 text-slate-700" />
          Parents : réclamations & rapports prof.
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          E-mails : <strong>Gmail</strong> (SMTP, variables GMAIL_USER + GMAIL_APP_PASSWORD) en priorité sur le serveur,
          sinon <strong>Resend</strong>. Les dépôts parents et rapports prof. utilisent le même transport.
        </p>
      </div>

      <Card className="border-blue-200/80 bg-blue-50/30">
        <CardHeader>
          <CardTitle className="text-base">Réclamation / message au parent (e-mail)</CardTitle>
          <CardDescription>
            Envoi à l&apos;e-mail du compte parent lié à l&apos;élève. L&apos;élève doit avoir un parent associé dans
            « Étudiants ».
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 max-w-xl pb-2 sm:pb-4">
          {admFormMsg && (
            <div
              className={`text-sm rounded-lg border px-3 py-2 ${
                admFormMsg.ok ? "bg-green-50 border-green-200 text-green-800" : "bg-red-50 border-red-200 text-red-700"
              }`}
            >
              {admFormMsg.text}
            </div>
          )}
          <div>
            <Label htmlFor="adm-sid">Immatriculation élève</Label>
            <Input
              id="adm-sid"
              value={admRegistrationNumber}
              onChange={(e) => setAdmRegistrationNumber(e.target.value)}
              placeholder="ex. 24A1234"
              className="mt-1 w-full sm:max-w-xs"
            />
          </div>
          <div>
            <Label htmlFor="adm-subj">Objet</Label>
            <Input id="adm-subj" value={admSubject} onChange={(e) => setAdmSubject(e.target.value)} className="mt-1" maxLength={300} />
          </div>
          <div>
            <Label htmlFor="adm-msg">Message</Label>
            <textarea
              id="adm-msg"
              value={admMessage}
              onChange={(e) => setAdmMessage(e.target.value)}
              rows={5}
              className="mt-1 w-full rounded-md border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <Button type="button" className="w-full sm:w-auto" onClick={() => void sendAdminParentEmail()} disabled={admSending}>
            {admSending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            <span className="ml-2">Envoyer au parent</span>
          </Button>
        </CardContent>
      </Card>

      {error && (
        <div className="p-3 rounded-lg border border-red-200 bg-red-50 text-red-800 text-sm">{error}</div>
      )}

      {loading ? (
        <div className="flex items-center gap-2 text-slate-500 py-12">
          <Loader2 className="w-5 h-5 animate-spin" />
          Chargement…
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <MessageSquare className="w-5 h-5" />
                Réclamations parents
              </CardTitle>
              <CardDescription>Dernières demandes reçues.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 max-h-[70vh] overflow-y-auto">
              {complaints.length === 0 ? (
                <p className="text-sm text-slate-500">Aucune réclamation.</p>
              ) : (
                complaints.map((c) => (
                  <div key={c.id} className="border border-slate-200 rounded-lg p-3 text-sm space-y-1">
                    <p className="font-medium text-slate-900">{c.subject}</p>
                    <p className="text-xs text-slate-500">
                      {new Date(c.createdAt).toLocaleString("fr-FR")} · #{c.id} · {c.status}
                    </p>
                    <p className="text-xs text-slate-600">
                      Parent : {c.parent.email} · Élève : {c.student.firstName} {c.student.lastName}
                    </p>
                    <p className="text-slate-700 whitespace-pre-wrap mt-2">{c.message}</p>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <UserCircle className="w-5 h-5" />
                Rapports professeur
              </CardTitle>
              <CardDescription>Comptes rendus transmis à l&apos;administration et aux familles.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 max-h-[70vh] overflow-y-auto">
              {reports.length === 0 ? (
                <p className="text-sm text-slate-500">Aucun rapport.</p>
              ) : (
                reports.map((r) => (
                  <div key={r.id} className="border border-slate-200 rounded-lg p-3 text-sm space-y-1">
                    <p className="font-medium text-slate-900">{r.summaryLine}</p>
                    <p className="text-xs text-slate-500">
                      {new Date(r.createdAt).toLocaleString("fr-FR")} · #{r.id}
                      {r.classe ? ` · ${r.classe.name}` : ""}
                    </p>
                    <p className="text-xs text-slate-600">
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
                    <p className="text-slate-700 whitespace-pre-wrap mt-2">{r.body}</p>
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
