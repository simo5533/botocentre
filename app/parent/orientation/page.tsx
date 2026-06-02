"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { Compass, Loader2 } from "lucide-react"
import { PortalPageContent } from "@/frontend/components/portal/PortalPageContent"
import { Button } from "@/frontend/components/ui/button"
import { OrientationPostCard } from "@/frontend/components/orientation/OrientationPostCard"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/frontend/components/ui/select"

export default function ParentOrientationPage() {
  const [children, setChildren] = useState<Array<{ id: number; name: string }>>([])
  const [childId, setChildId] = useState<number | null>(null)
  const [posts, setPosts] = useState<Array<Parameters<typeof OrientationPostCard>[0]["post"]>>([])
  const [loading, setLoading] = useState(true)

  const load = (cid: number) => {
    setLoading(true)
    fetch(`/api/parent/orientation?childId=${cid}`, { credentials: "include" })
      .then((r) => r.json())
      .then((d) => {
        if (d.success) {
          setPosts(d.data.posts)
          setChildren(d.data.children)
          setChildId(d.data.selectedChildId)
        }
      })
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    fetch("/api/parent/orientation", { credentials: "include" })
      .then((r) => r.json())
      .then((d) => {
        if (d.success) {
          setPosts(d.data.posts)
          setChildren(d.data.children)
          setChildId(d.data.selectedChildId)
        }
      })
      .finally(() => setLoading(false))
  }, [])

  return (
    <PortalPageContent
      title="Orientation & Concours"
      subtitle="Annonces et concours concernant votre enfant."
      backHref="/parent/dashboard"
      leading={<Compass className="h-7 w-7 shrink-0 text-blue-600" aria-hidden />}
      actions={
        <Button asChild variant="outline">
          <Link href="/parent/orientation/reunions">Suivi des réunions</Link>
        </Button>
      }
    >
      {children.length > 1 && childId && (
        <Select value={String(childId)} onValueChange={(v) => load(Number(v))}>
          <SelectTrigger className="w-full sm:w-64">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {children.map((c) => (
              <SelectItem key={c.id} value={String(c.id)}>
                {c.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}

      {loading ? (
        <p className="flex items-center gap-2 text-slate-500">
          <Loader2 className="h-4 w-4 animate-spin" />
          Chargement…
        </p>
      ) : (
        <div className="portal-mobile-grid">
          {posts.map((post) => (
            <OrientationPostCard
              key={post.id}
              post={post}
              href={`/parent/orientation/${post.id}?childId=${childId}`}
            />
          ))}
        </div>
      )}
    </PortalPageContent>
  )
}
