"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { ArrowLeft, Loader2 } from "lucide-react"
import { PageHeader } from "@/frontend/components/admin-ui/PageHeader"
import { Button } from "@/frontend/components/ui/button"
import { Card, CardContent } from "@/frontend/components/ui/card"
import { Label } from "@/frontend/components/ui/label"
import { Textarea } from "@/frontend/components/ui/textarea"
import { Badge } from "@/frontend/components/ui/badge"

type Question = {
  id: number
  studentName: string
  postTitle: string
  question: string
  answer: string | null
  status: string
}

export default function AdminOrientationQuestionsPage() {
  const [rows, setRows] = useState<Question[]>([])
  const [loading, setLoading] = useState(true)
  const [answers, setAnswers] = useState<Record<number, string>>({})
  const [savingId, setSavingId] = useState<number | null>(null)

  const load = () => {
    setLoading(true)
    fetch("/api/admin/orientation/questions", { credentials: "include" })
      .then((r) => r.json())
      .then((d) => setRows(d.success ? d.data : []))
      .finally(() => setLoading(false))
  }

  useEffect(() => { load() }, [])

  const save = async (id: number) => {
    const answer = answers[id]?.trim()
    if (!answer) return
    setSavingId(id)
    try {
      const res = await fetch("/api/admin/orientation/questions", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ id, answer }),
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
      <PageHeader title="Questions des élèves" subtitle="Répondre aux questions sur les annonces d'orientation." />

      {loading ? (
        <p className="flex items-center gap-2 text-slate-500"><Loader2 className="w-4 h-4 animate-spin" />Chargement…</p>
      ) : rows.length === 0 ? (
        <p className="text-slate-500">Aucune question.</p>
      ) : (
        <div className="space-y-4">
          {rows.map((q) => (
            <Card key={q.id}>
              <CardContent className="p-4 space-y-3">
                <div className="flex flex-wrap gap-2 items-center">
                  <strong>{q.studentName}</strong>
                  <Badge variant="outline">{q.status}</Badge>
                  <span className="text-sm text-slate-500">{q.postTitle}</span>
                </div>
                <p className="text-sm whitespace-pre-wrap">{q.question}</p>
                {q.answer && <p className="text-sm bg-slate-50 p-3 rounded-md"><strong>Réponse :</strong> {q.answer}</p>}
                {q.status === "OPEN" && (
                  <>
                    <div className="space-y-1">
                      <Label>Réponse pédagogique</Label>
                      <Textarea
                        rows={3}
                        value={answers[q.id] ?? ""}
                        onChange={(e) => setAnswers({ ...answers, [q.id]: e.target.value })}
                      />
                    </div>
                    <Button size="sm" disabled={savingId === q.id} onClick={() => save(q.id)}>
                      {savingId === q.id ? <Loader2 className="w-4 h-4 animate-spin" /> : "Publier la réponse"}
                    </Button>
                  </>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
