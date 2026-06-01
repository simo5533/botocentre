"use client"

import { useEffect, useState } from "react"
import { useParams, useSearchParams } from "next/navigation"
import Link from "next/link"
import { ArrowLeft, Loader2, Download, ExternalLink } from "lucide-react"
import { Button } from "@/frontend/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/frontend/components/ui/card"
import { OrientationCategoryBadge } from "@/frontend/components/orientation/OrientationCategoryBadge"
import { Badge } from "@/frontend/components/ui/badge"

export default function ParentOrientationDetailPage() {
  const params = useParams()
  const searchParams = useSearchParams()
  const id = params.id as string
  const childId = searchParams.get("childId") ?? ""
  const [post, setPost] = useState<Record<string, unknown> | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch(`/api/parent/orientation/${id}?childId=${childId}`, { credentials: "include" })
      .then((r) => r.json())
      .then((d) => setPost(d.success ? d.data : null))
      .finally(() => setLoading(false))
  }, [id, childId])

  if (loading) return <p className="p-6 flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" />Chargement…</p>
  if (!post) return <p className="p-6">Annonce introuvable.</p>

  const attachments = (post.attachments as { fileName: string; fileUrl: string }[]) ?? []

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="max-w-3xl mx-auto p-4 md:p-6 space-y-6">
        <Button asChild variant="ghost" size="sm" className="gap-2 -ml-2">
          <Link href="/parent/orientation"><ArrowLeft className="w-4 h-4" />Retour</Link>
        </Button>
        <Card>
          <CardHeader className="space-y-3">
            <OrientationCategoryBadge category={String(post.category)} label={String(post.categoryLabel)} />
            <CardTitle>{String(post.title)}</CardTitle>
            {post.childUnderstanding && post.childUnderstanding !== "UNDERSTOOD" && (
              <Badge variant="destructive">Votre enfant a demandé de l&apos;aide</Badge>
            )}
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="whitespace-pre-wrap text-slate-700">{String(post.description)}</p>
            {post.externalLink && (
              <a href={String(post.externalLink)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-blue-600 text-sm">
                <ExternalLink className="w-4 h-4" /> Lien externe
              </a>
            )}
            {attachments.map((a, i) => (
              <a key={i} href={a.fileUrl} download={a.fileName} className="flex items-center gap-2 text-sm text-blue-600">
                <Download className="w-4 h-4" /> {a.fileName}
              </a>
            ))}
          </CardContent>
        </Card>
        <Button asChild>
          <Link href={`/parent/orientation/reunions`}>Demander / suivre une réunion</Link>
        </Button>
      </div>
    </div>
  )
}
