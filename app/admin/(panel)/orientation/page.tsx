"use client"

import { useEffect, useState } from "react"
import { Compass, Loader2, Plus, MessageSquare, CalendarClock } from "lucide-react"
import { PageHeader, AdminFilterPanel, AdminFilterField } from "@/frontend/components/admin-ui"
import { OrientationPostCard } from "@/frontend/components/orientation/OrientationPostCard"
import { ORIENTATION_CATEGORIES } from "@/lib/orientation/constants"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/frontend/components/ui/select"

export default function AdminOrientationPage() {
  const [posts, setPosts] = useState<Array<Parameters<typeof OrientationPostCard>[0]["post"]>>([])
  const [loading, setLoading] = useState(true)
  const [category, setCategory] = useState<string>("__all__")
  const [status, setStatus] = useState<string>("__all__")

  const load = () => {
    setLoading(true)
    const params = new URLSearchParams()
    if (category !== "__all__") params.set("category", category)
    if (status !== "__all__") params.set("status", status)
    fetch(`/api/admin/orientation?${params}`, { credentials: "include" })
      .then((r) => r.json())
      .then((d) => setPosts(d.success ? d.data : []))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
  }, [category, status])

  return (
    <div className="space-y-6">
      <PageHeader
        title="Orientation & Concours"
        subtitle="Publiez concours, annonces, documents et réunions d'information pour les élèves et parents."
        actionCards={[
          {
            title: "Réunions d'information",
            description: "Planifier et gérer les demandes",
            icon: CalendarClock,
            href: "/admin/orientation/reunions",
          },
          {
            title: "Questions des élèves",
            description: "Répondre aux questions reçues",
            icon: MessageSquare,
            href: "/admin/orientation/questions",
          },
          {
            title: "Nouvelle publication",
            description: "Concours, orientation ou document",
            icon: Plus,
            variant: "primary",
            href: "/admin/orientation/new",
          },
        ]}
      />

      <AdminFilterPanel>
        <AdminFilterField label="Catégorie">
          <Select value={category} onValueChange={setCategory}>
            <SelectTrigger className="admin-filter-select">
              <div className="flex items-center gap-2">
                <Compass className="h-4 w-4 text-blue-600" />
                <SelectValue placeholder="Catégorie" />
              </div>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="__all__">Toutes catégories</SelectItem>
              {ORIENTATION_CATEGORIES.map((c) => (
                <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </AdminFilterField>
        <AdminFilterField label="Statut">
          <Select value={status} onValueChange={setStatus}>
            <SelectTrigger className="admin-filter-select">
              <SelectValue placeholder="Statut" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="__all__">Tous statuts</SelectItem>
              <SelectItem value="DRAFT">Brouillon</SelectItem>
              <SelectItem value="PUBLISHED">Publié</SelectItem>
              <SelectItem value="ARCHIVED">Archivé</SelectItem>
            </SelectContent>
          </Select>
        </AdminFilterField>
      </AdminFilterPanel>

      {loading ? (
        <p className="flex items-center gap-2 text-slate-500"><Loader2 className="w-4 h-4 animate-spin" />Chargement…</p>
      ) : posts.length === 0 ? (
        <div className="rounded-xl border border-dashed p-8 text-center text-slate-500">
          <Compass className="w-10 h-10 mx-auto mb-3 opacity-40" />
          Aucune publication. Créez votre première annonce.
        </div>
      ) : (
        <div className="portal-mobile-grid animate-portal-fade-up">
          {posts.map((post) => (
            <OrientationPostCard
              key={post.id}
              post={post}
              href={`/admin/orientation/${post.id}`}
              showStatus
            />
          ))}
        </div>
      )}
    </div>
  )
}
