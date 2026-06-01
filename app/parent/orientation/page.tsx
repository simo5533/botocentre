"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { Compass, Loader2 } from "lucide-react"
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
    <div className="min-h-screen bg-slate-50">
      <div className="max-w-5xl mx-auto p-4 md:p-6 space-y-6">
        <div className="flex flex-col sm:flex-row justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <Compass className="w-7 h-7 text-blue-600" />
              Orientation & Concours
            </h1>
            <p className="text-sm text-slate-600 mt-1">Annonces et concours concernant votre enfant.</p>
          </div>
          <Button asChild variant="outline" className="w-full sm:w-auto">
            <Link href="/parent/orientation/reunions">Suivi des réunions</Link>
          </Button>
        </div>

        {children.length > 1 && childId && (
          <Select value={String(childId)} onValueChange={(v) => load(Number(v))}>
            <SelectTrigger className="w-full sm:w-64"><SelectValue /></SelectTrigger>
            <SelectContent>
              {children.map((c) => (
                <SelectItem key={c.id} value={String(c.id)}>{c.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}

        {loading ? (
          <p className="flex items-center gap-2 text-slate-500"><Loader2 className="w-4 h-4 animate-spin" />Chargement…</p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {posts.map((post) => (
              <OrientationPostCard
                key={post.id}
                post={post}
                href={`/parent/orientation/${post.id}?childId=${childId}`}
              />
            ))}
          </div>
        )}

        <Button asChild variant="ghost" size="sm">
          <Link href="/parent/dashboard">← Retour</Link>
        </Button>
      </div>
    </div>
  )
}
