"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { Compass, Loader2, Inbox } from "lucide-react"
import { ProtectedRoute } from "@/frontend/components/ProtectedRoute"
import { Button } from "@/frontend/components/ui/button"
import { OrientationPostCard } from "@/frontend/components/orientation/OrientationPostCard"
import { ORIENTATION_CATEGORIES } from "@/lib/orientation/constants"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/frontend/components/ui/select"

export default function StudentOrientationPage() {
  const [posts, setPosts] = useState<Array<Parameters<typeof OrientationPostCard>[0]["post"]>>([])
  const [loading, setLoading] = useState(true)
  const [category, setCategory] = useState("__all__")

  useEffect(() => {
    setLoading(true)
    const q = category !== "__all__" ? `?category=${category}` : ""
    fetch(`/api/student/orientation${q}`, { credentials: "include" })
      .then((r) => r.json())
      .then((d) => setPosts(d.success ? d.data : []))
      .finally(() => setLoading(false))
  }, [category])

  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-slate-50">
        <div className="max-w-5xl mx-auto p-4 md:p-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h1 className="text-2xl font-bold flex items-center gap-2">
                <Compass className="w-7 h-7 text-blue-600" />
                Orientation & Concours
              </h1>
              <p className="text-sm text-slate-600 mt-1">Concours, inscriptions, réunions et documents publiés par l&apos;école.</p>
            </div>
            <Button asChild variant="outline" className="gap-2 w-full sm:w-auto">
              <Link href="/dashboard/orientation/mes-demandes"><Inbox className="w-4 h-4" />Mes demandes</Link>
            </Button>
          </div>

          <Select value={category} onValueChange={setCategory}>
            <SelectTrigger className="w-full sm:w-56"><SelectValue placeholder="Catégorie" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="__all__">Toutes catégories</SelectItem>
              {ORIENTATION_CATEGORIES.map((c) => (
                <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          {loading ? (
            <p className="flex items-center gap-2 text-slate-500"><Loader2 className="w-4 h-4 animate-spin" />Chargement…</p>
          ) : posts.length === 0 ? (
            <p className="text-slate-500 rounded-xl border bg-white p-8 text-center">Aucune annonce pour le moment.</p>
          ) : (
            <div className="portal-mobile-grid animate-portal-fade-up">
              {posts.map((post) => (
                <OrientationPostCard key={post.id} post={post} href={`/dashboard/orientation/${post.id}`} />
              ))}
            </div>
          )}

          <Button asChild variant="ghost" size="sm">
            <Link href="/dashboard">← Retour au tableau de bord</Link>
          </Button>
        </div>
      </div>
    </ProtectedRoute>
  )
}
