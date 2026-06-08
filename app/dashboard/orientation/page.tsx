"use client"

import { useEffect, useState } from "react"
import { Compass, Loader2, Inbox } from "lucide-react"
import { ProtectedRoute } from "@/frontend/components/ProtectedRoute"
import { PortalSubpage } from "@/frontend/components/portal/PortalSubpage"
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
        subtitle="Concours, inscriptions, réunions et documents publiés par l'école."
        backHref="/dashboard"
        backLabel="Retour au tableau de bord"
        leading={
          <span className="portal-section-leading-icon shrink-0" aria-hidden>
            <Compass className="h-7 w-7 text-blue-600" strokeWidth={2} />
          </span>
        }
        actionCards={[
          {
            title: "Mes demandes",
            description: "Suivre vos candidatures et dossiers",
            icon: Inbox,
            href: "/dashboard/orientation/mes-demandes",
            variant: "primary",
          },
        ]}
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
          <p className="rounded-xl border bg-white p-8 text-center text-slate-500">
            Aucune annonce pour le moment.
          </p>
        ) : (
          <div className="portal-mobile-grid animate-portal-fade-up">
            {posts.map((post) => (
              <OrientationPostCard key={post.id} post={post} href={`/dashboard/orientation/${post.id}`} />
            ))}
          </div>
        )}
      </PortalSubpage>
    </ProtectedRoute>
  )
}
