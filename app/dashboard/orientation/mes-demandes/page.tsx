"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { ArrowLeft, Loader2 } from "lucide-react"
import { ProtectedRoute } from "@/frontend/components/ProtectedRoute"
import { Button } from "@/frontend/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/frontend/components/ui/card"
import { Badge } from "@/frontend/components/ui/badge"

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
      <div className="min-h-screen bg-slate-50">
        <div className="max-w-3xl mx-auto p-4 md:p-6 space-y-6">
          <Button asChild variant="ghost" size="sm" className="gap-2 -ml-2">
            <Link href="/dashboard/orientation"><ArrowLeft className="w-4 h-4" />Retour</Link>
          </Button>
          <h1 className="text-2xl font-bold">Mes demandes</h1>

          {loading ? (
            <p className="flex items-center gap-2 text-slate-500"><Loader2 className="w-4 h-4 animate-spin" />Chargement…</p>
          ) : !data ? (
            <p className="text-slate-500">Erreur chargement.</p>
          ) : (
            <>
              <Card>
                <CardHeader><CardTitle className="text-base">Demandes d&apos;aide</CardTitle></CardHeader>
                <CardContent className="space-y-3 text-sm">
                  {data.helpRequests.length === 0 && <p className="text-slate-500">Aucune.</p>}
                  {data.helpRequests.map((h, i) => (
                    <div key={i} className="border-b pb-2">
                      <div className="flex gap-2 items-center"><strong>{h.postTitle}</strong><Badge variant="outline">{h.status}</Badge></div>
                      {h.message && <p className="text-slate-600 mt-1">{h.message}</p>}
                    </div>
                  ))}
                </CardContent>
              </Card>
              <Card>
                <CardHeader><CardTitle className="text-base">Questions</CardTitle></CardHeader>
                <CardContent className="space-y-3 text-sm">
                  {data.questions.length === 0 && <p className="text-slate-500">Aucune.</p>}
                  {data.questions.map((q) => (
                    <div key={q.id} className="border-b pb-2">
                      <p className="font-medium">{q.postTitle}</p>
                      <p>{q.question}</p>
                      {q.answer && <p className="text-emerald-700 mt-1">Réponse : {q.answer}</p>}
                    </div>
                  ))}
                </CardContent>
              </Card>
              <Card>
                <CardHeader><CardTitle className="text-base">Réunions</CardTitle></CardHeader>
                <CardContent className="space-y-3 text-sm">
                  {data.meetings.length === 0 && <p className="text-slate-500">Aucune.</p>}
                  {data.meetings.map((m) => (
                    <div key={m.id} className="border-b pb-2">
                      <div className="flex gap-2 items-center"><strong>{m.subject}</strong><Badge>{m.status}</Badge></div>
                      {m.adminResponse && <p className="text-slate-600 mt-1">{m.adminResponse}</p>}
                    </div>
                  ))}
                </CardContent>
              </Card>
            </>
          )}
        </div>
      </div>
    </ProtectedRoute>
  )
}
