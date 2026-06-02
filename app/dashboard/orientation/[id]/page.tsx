"use client"

import { useEffect, useState } from "react"
import { useParams } from "next/navigation"
import Link from "next/link"
import { ArrowLeft, CheckCircle, HelpCircle, CalendarPlus, Loader2, Download, ExternalLink } from "lucide-react"
import { ProtectedRoute } from "@/frontend/components/ProtectedRoute"
import { Button } from "@/frontend/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/frontend/components/ui/card"
import { Textarea } from "@/frontend/components/ui/textarea"
import { Label } from "@/frontend/components/ui/label"
import { OrientationCategoryBadge } from "@/frontend/components/orientation/OrientationCategoryBadge"
import { NotUnderstoodDialog } from "@/frontend/components/orientation/NotUnderstoodDialog"
import { COMPREHENSION_ANSWERS, MEETING_WITH_OPTIONS } from "@/lib/orientation/constants"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/frontend/components/ui/select"

export default function StudentOrientationDetailPage() {
  const params = useParams()
  const id = params.id as string
  const [post, setPost] = useState<Record<string, unknown> | null>(null)
  const [loading, setLoading] = useState(true)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [question, setQuestion] = useState("")
  const [meetingOpen, setMeetingOpen] = useState(false)
  const [meeting, setMeeting] = useState({ requestedWith: "CONSEILLER", subject: "", message: "", proposedAvailability: "" })
  const [actionLoading, setActionLoading] = useState(false)
  const [message, setMessage] = useState<{ type: "ok" | "err"; text: string } | null>(null)

  const load = () => {
    fetch(`/api/student/orientation/${id}`, { credentials: "include" })
      .then((r) => r.json())
      .then((d) => setPost(d.success ? d.data : null))
      .finally(() => setLoading(false))
  }

  useEffect(() => { load() }, [id])

  const postAction = async (body: Record<string, unknown>) => {
    setActionLoading(true)
    setMessage(null)
    try {
      const res = await fetch(`/api/student/orientation/${id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(body),
      })
      const d = await res.json()
      if (!d.success) throw new Error(d.error)
      setMessage({ type: "ok", text: "Demande enregistrée." })
      load()
    } catch (e) {
      setMessage({ type: "err", text: e instanceof Error ? e.message : "Erreur" })
    } finally {
      setActionLoading(false)
    }
  }

  if (loading) {
    return (
      <ProtectedRoute>
        <p className="p-6 flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" />Chargement…</p>
      </ProtectedRoute>
    )
  }

  if (!post) {
    return (
      <ProtectedRoute>
        <p className="p-6">Annonce introuvable.</p>
      </ProtectedRoute>
    )
  }

  const attachments = (post.attachments as { fileName: string; fileUrl: string }[]) ?? []

  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-slate-50">
        <div className="max-w-3xl mx-auto p-4 md:p-6 space-y-6">
          <Button asChild variant="ghost" size="sm" className="gap-2 -ml-2">
            <Link href="/dashboard/orientation"><ArrowLeft className="w-4 h-4" />Retour</Link>
          </Button>

          <Card>
            <CardHeader className="space-y-3">
              <OrientationCategoryBadge category={String(post.category)} label={String(post.categoryLabel)} />
              <CardTitle className="text-xl">{String(post.title)}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="prose prose-sm max-w-none whitespace-pre-wrap text-slate-700">{String(post.description)}</div>
              {post.deadlineAt && (
                <p className="text-sm text-amber-700 font-medium">
                  Date limite : {new Date(String(post.deadlineAt)).toLocaleString("fr-FR")}
                </p>
              )}
              {post.externalLink && (
                <a href={String(post.externalLink)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-blue-600 text-sm">
                  <ExternalLink className="w-4 h-4" /> Lien externe
                </a>
              )}
              {attachments.length > 0 && (
                <div className="space-y-2">
                  <p className="text-sm font-medium">Fichiers</p>
                  {attachments.map((a, i) => (
                    <a key={i} href={a.fileUrl} download={a.fileName} className="flex items-center gap-2 text-sm text-blue-600">
                      <Download className="w-4 h-4" /> {a.fileName}
                    </a>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {post.comprehensionQuestion && (
            <Card>
              <CardHeader><CardTitle className="text-base">{String(post.comprehensionQuestion)}</CardTitle></CardHeader>
              <CardContent className="flex flex-wrap gap-2">
                {COMPREHENSION_ANSWERS.map((a) => (
                  <Button
                    key={a.value}
                    variant="outline"
                    size="sm"
                    disabled={actionLoading}
                    onClick={() => postAction({ action: "comprehension", answer: a.value })}
                  >
                    {a.label}
                  </Button>
                ))}
              </CardContent>
            </Card>
          )}

          <div className="flex flex-col sm:flex-row flex-wrap gap-2">
            <Button
              className="gap-2 bg-emerald-600 hover:bg-emerald-700 w-full sm:w-auto"
              disabled={actionLoading}
              onClick={() => postAction({ action: "understand", status: "UNDERSTOOD" })}
            >
              <CheckCircle className="w-4 h-4" /> J&apos;ai compris
            </Button>
            <Button
              variant="outline"
              className="gap-2 border-amber-300 text-amber-800 w-full sm:w-auto"
              onClick={() => setDialogOpen(true)}
            >
              <HelpCircle className="w-4 h-4" /> Je n&apos;ai pas compris
            </Button>
            <Button variant="secondary" className="gap-2 w-full sm:w-auto" onClick={() => setMeetingOpen((v) => !v)}>
              <CalendarPlus className="w-4 h-4" /> Demander une réunion
            </Button>
          </div>

          {meetingOpen && (
            <Card>
              <CardHeader><CardTitle className="text-base">Demande de réunion</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                <div className="space-y-1">
                  <Label>Avec qui ?</Label>
                  <Select value={meeting.requestedWith} onValueChange={(v) => setMeeting({ ...meeting, requestedWith: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {MEETING_WITH_OPTIONS.map((o) => (
                        <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label>Sujet</Label>
                  <input className="w-full border rounded-md h-9 px-2 text-sm" value={meeting.subject} onChange={(e) => setMeeting({ ...meeting, subject: e.target.value })} />
                </div>
                <div className="space-y-1">
                  <Label>Message</Label>
                  <Textarea rows={3} value={meeting.message} onChange={(e) => setMeeting({ ...meeting, message: e.target.value })} />
                </div>
                <div className="space-y-1">
                  <Label>Disponibilités</Label>
                  <Textarea rows={2} value={meeting.proposedAvailability} onChange={(e) => setMeeting({ ...meeting, proposedAvailability: e.target.value })} />
                </div>
                <Button disabled={actionLoading} onClick={() => postAction({ action: "meeting", ...meeting })}>Envoyer</Button>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader><CardTitle className="text-base">Poser une question</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              <Textarea rows={3} value={question} onChange={(e) => setQuestion(e.target.value)} placeholder="Votre question…" />
              <Button disabled={actionLoading || !question.trim()} onClick={() => postAction({ action: "question", question })}>Envoyer</Button>
            </CardContent>
          </Card>

          {message && (
            <p className={`text-sm ${message.type === "ok" ? "text-emerald-700" : "text-red-600"}`}>{message.text}</p>
          )}

          <NotUnderstoodDialog
            open={dialogOpen}
            onOpenChange={setDialogOpen}
            onSubmit={async ({ helpType, message: msg }) => {
              await postAction({ action: "understand", status: "NOT_UNDERSTOOD", helpType, message: msg })
            }}
          />
        </div>
      </div>
    </ProtectedRoute>
  )
}
