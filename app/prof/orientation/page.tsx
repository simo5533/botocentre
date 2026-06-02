"use client"

import { useEffect, useState } from "react"
import { Compass, Loader2 } from "lucide-react"
import { PortalPageContent } from "@/frontend/components/portal/PortalPageContent"
import { Card, CardContent, CardHeader, CardTitle } from "@/frontend/components/ui/card"
import { OrientationPostCard } from "@/frontend/components/orientation/OrientationPostCard"

export default function ProfOrientationPage() {
  const [posts, setPosts] = useState<Array<Parameters<typeof OrientationPostCard>[0]["post"]>>([])
  const [questions, setQuestions] = useState<
    Array<{ id: number; studentName: string; postTitle: string; question: string }>
  >([])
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
    <PortalPageContent
      title="Orientation & Concours"
      subtitle="Annonces visibles et questions des élèves."
      backHref="/prof/dashboard"
      leading={<Compass className="h-7 w-7 shrink-0 text-blue-600" aria-hidden />}
    >
      {loading ? (
        <p className="flex items-center gap-2 text-slate-500">
          <Loader2 className="h-4 w-4 animate-spin" />
          Chargement…
        </p>
      ) : (
        <>
          <section className="space-y-3">
            <h2 className="portal-widget-heading">Annonces visibles</h2>
            <div className="portal-mobile-grid">
              {posts.map((p) => (
                <OrientationPostCard key={p.id} post={p} href={`#post-${p.id}`} />
              ))}
            </div>
          </section>
          <section className="space-y-3">
            <h2 className="portal-widget-heading">Questions ouvertes des élèves</h2>
            {questions.length === 0 ? (
              <p className="rounded-xl border border-dashed border-slate-200 bg-white p-6 text-center text-slate-500">
                Aucune question ouverte.
              </p>
            ) : (
              questions.map((q) => (
                <Card key={q.id} className="rounded-xl border-slate-200/80 shadow-sm">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-semibold">
                      {q.studentName} — {q.postTitle}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="text-sm text-slate-700">{q.question}</CardContent>
                </Card>
              ))
            )}
          </section>
        </>
      )}
    </PortalPageContent>
  )
}
