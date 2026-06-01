"use client"

import { useEffect, useState } from "react"
import { useParams, useSearchParams } from "next/navigation"
import Link from "next/link"
import { Loader2, Download, ExternalLink } from "lucide-react"
import { PortalSubpage } from "@/frontend/components/portal/PortalSubpage"
import { Button } from "@/frontend/components/ui/button"
import { Card, CardContent, CardHeader } from "@/frontend/components/ui/card"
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

  if (loading) {
    return (
      <p className="portal-subpage flex items-center gap-2 text-slate-500">
        <Loader2 className="h-4 w-4 animate-spin" />
        Chargement…
      </p>
    )
  }
  if (!post) {
    return <p className="portal-subpage text-slate-500">Annonce introuvable.</p>
  }

  const attachments = (post.attachments as { fileName: string; fileUrl: string }[]) ?? []

  return (
    <PortalSubpage title={String(post.title)} backHref="/parent/orientation" maxWidth="4xl">
      <Card>
        <CardHeader className="space-y-3">
          <OrientationCategoryBadge category={String(post.category)} label={String(post.categoryLabel)} />
          {post.childUnderstanding && post.childUnderstanding !== "UNDERSTOOD" && (
            <Badge variant="destructive">Votre enfant a demandé de l&apos;aide</Badge>
          )}
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="whitespace-pre-wrap text-slate-700">{String(post.description)}</p>
          {post.externalLink && (
            <a
              href={String(post.externalLink)}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-sm text-blue-600 hover:underline"
            >
              <ExternalLink className="h-4 w-4" />
              Lien externe
            </a>
          )}
          {attachments.map((a, i) => (
            <a
              key={i}
              href={a.fileUrl}
              download={a.fileName}
              className="flex items-center gap-2 text-sm text-blue-600 hover:underline"
            >
              <Download className="h-4 w-4" />
              {a.fileName}
            </a>
          ))}
        </CardContent>
      </Card>
      <Button asChild>
        <Link href="/parent/orientation/reunions">Demander / suivre une réunion</Link>
      </Button>
    </PortalSubpage>
  )
}
