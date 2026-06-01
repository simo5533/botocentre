"use client"

import { useEffect, useState } from "react"
import { ProtectedRoute } from "@/frontend/components/ProtectedRoute"
import { PortalSubpage } from "@/frontend/components/portal/PortalSubpage"
import { Card, CardContent, CardHeader, CardTitle } from "@/frontend/components/ui/card"
import { Badge } from "@/frontend/components/ui/badge"
import { Loader2 } from "lucide-react"

export default function StudentOrientationRequestsPage() {
  const [data, setData] = useState<{
    questions: Array<{ id: number; postTitle: string; question: string; answer: string | null; status: string }>
    meetings: Array<{ id: number; postTitle: string | null; subject: string; status: string; adminResponse: string | null }>
    helpRequests: Array<{ postTitle: string; status: string; message: string | null }>
  } | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch("/api/student/orientation/mes-demandes", { credentials: "include" })
      .then((r) => r.json())
      .then((d) => setData(d.success ? d.data : null))
      .finally(() => setLoading(false))
  }, [])

  return (
    <ProtectedRoute>
      <PortalSubpage
        title="Mes demandes"
        subtitle="Suivi de vos questions, réunions et demandes d'aide."
        backHref="/dashboard/orientation"
        maxWidth="4xl"
      >
        {loading ? (
          <p className="flex items-center gap-2 text-slate-500">
            <Loader2 className="h-4 w-4 animate-spin" />
            Chargement…
          </p>
        ) : !data ? (
          <p className="text-slate-500">Erreur chargement.</p>
        ) : (
          <>
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Demandes d&apos;aide</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                {data.helpRequests.length === 0 && <p className="text-slate-500">Aucune.</p>}
                {data.helpRequests.map((h, i) => (
                  <div key={i} className="border-b border-slate-100 pb-2 last:border-0">
                    <div className="flex items-center gap-2">
                      <strong>{h.postTitle}</strong>
                      <Badge variant="outline">{h.status}</Badge>
                    </div>
                    {h.message && <p className="mt-1 text-slate-600">{h.message}</p>}
                  </div>
                ))}
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Questions</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                {data.questions.length === 0 && <p className="text-slate-500">Aucune.</p>}
                {data.questions.map((q) => (
                  <div key={q.id} className="border-b border-slate-100 pb-2 last:border-0">
                    <p className="font-medium">{q.postTitle}</p>
                    <p>{q.question}</p>
                    {q.answer && <p className="mt-1 text-emerald-700">Réponse : {q.answer}</p>}
                  </div>
                ))}
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Réunions</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                {data.meetings.length === 0 && <p className="text-slate-500">Aucune.</p>}
                {data.meetings.map((m) => (
                  <div key={m.id} className="border-b border-slate-100 pb-2 last:border-0">
                    <div className="flex items-center gap-2">
                      <strong>{m.subject}</strong>
                      <Badge>{m.status}</Badge>
                    </div>
                    {m.adminResponse && <p className="mt-1 text-slate-600">{m.adminResponse}</p>}
                  </div>
                ))}
              </CardContent>
            </Card>
          </>
        )}
      </PortalSubpage>
    </ProtectedRoute>
  )
}
