"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { Compass, Loader2, Inbox } from "lucide-react"
import { ProtectedRoute } from "@/frontend/components/ProtectedRoute"
import { PortalSubpage } from "@/frontend/components/portal/PortalSubpage"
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
      <PortalSubpage
        title="Orientation & Concours"
        subtitle="Concours, inscriptions, réunions et documents publiés par l&apos;école."
        backHref="/dashboard"
        backLabel="Tableau de bord"
        leading={<Compass className="h-7 w-7 shrink-0 text-blue-600" aria-hidden />}
        actions={
          <Button asChild variant="outline" className="gap-2">
            <Link href="/dashboard/orientation/mes-demandes">
              <Inbox className="h-4 w-4" />
              Mes demandes
            </Link>
          </Button>
        }
      >
        <Select value={category} onValueChange={setCategory}>
          <SelectTrigger className="w-full sm:w-56">
            <SelectValue placeholder="Catégorie" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="__all__">Toutes catégories</SelectItem>
            {ORIENTATION_CATEGORIES.map((c) => (
              <SelectItem key={c.value} value={c.value}>
                {c.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {loading ? (
          <p className="flex items-center gap-2 text-slate-500">
            <Loader2 className="h-4 w-4 animate-spin" />
            Chargement…
          </p>
        ) : posts.length === 0 ? (
          <p className="rounded-2xl border border-blue-100/60 bg-white/90 p-8 text-center text-slate-500 shadow-sm">
            Aucune annonce pour le moment.
          </p>
        ) : (
          <div className="portal-mobile-grid">
            {posts.map((post) => (
              <OrientationPostCard key={post.id} post={post} href={`/dashboard/orientation/${post.id}`} />
            ))}
          </div>
        )}
      </PortalSubpage>
    </ProtectedRoute>
  )
}
