"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { Compass, Loader2 } from "lucide-react"
import { Button } from "@/frontend/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/frontend/components/ui/card"
import { OrientationPostCard } from "@/frontend/components/orientation/OrientationPostCard"

export default function ProfOrientationPage() {
  const [posts, setPosts] = useState<Array<Parameters<typeof OrientationPostCard>[0]["post"]>>([])
  const [questions, setQuestions] = useState<Array<{ id: number; studentName: string; postTitle: string; question: string }>>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch("/api/prof/orientation", { credentials: "include" })
      .then((r) => r.json())
      .then((d) => {
        if (d.success) {
          setPosts(d.data.posts)
          setQuestions(d.data.openQuestions)
        }
      })
      .finally(() => setLoading(false))
  }, [])

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-6 max-w-5xl mx-auto space-y-6">
      <h1 className="text-2xl font-bold flex items-center gap-2">
        <Compass className="w-7 h-7" /> Orientation & Concours
      </h1>
      {loading ? (
        <p className="flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" />Chargement…</p>
      ) : (
        <>
          <section>
            <h2 className="font-semibold mb-3">Annonces visibles</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              {posts.map((p) => (
                <OrientationPostCard key={p.id} post={p} href={`#post-${p.id}`} />
              ))}
            </div>
          </section>
          <section>
            <h2 className="font-semibold mb-3">Questions ouvertes des élèves</h2>
            {questions.length === 0 ? (
              <p className="text-slate-500">Aucune question ouverte.</p>
            ) : (
              questions.map((q) => (
                <Card key={q.id} className="mb-3">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm">{q.studentName} — {q.postTitle}</CardTitle>
                  </CardHeader>
                  <CardContent className="text-sm">{q.question}</CardContent>
                </Card>
              ))
            )}
          </section>
        </>
      )}
      <Button asChild variant="ghost" size="sm">
        <Link href="/prof/dashboard">← Retour</Link>
      </Button>
    </div>
  )
}
