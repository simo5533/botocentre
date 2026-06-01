"use client"

import Link from "next/link"
import { motion } from "framer-motion"
import { Calendar, Clock, ExternalLink, ChevronRight } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/frontend/components/ui/card"
import { Badge } from "@/frontend/components/ui/badge"
import { OrientationCategoryBadge } from "./OrientationCategoryBadge"

export interface OrientationPostListItem {
  id: number
  title: string
  description: string
  category: string
  categoryLabel: string
  publishedAt: string | null
  deadlineAt: string | null
  externalLink?: string | null
  readAt?: string | null
  myUnderstanding?: string | null
  childNotUnderstood?: boolean
  statusLabel?: string
}

interface Props {
  post: OrientationPostListItem
  href: string
  showStatus?: boolean
}

export function OrientationPostCard({ post, href, showStatus }: Props) {
  const excerpt = post.description.replace(/\s+/g, " ").slice(0, 160)
  return (
    <Link href={href} className="block group">
      <motion.div whileHover={{ y: -4 }} whileTap={{ scale: 0.98 }} transition={{ duration: 0.2 }}>
      <Card className="h-full border-slate-200/80">
        <CardHeader className="pb-2 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <OrientationCategoryBadge category={post.category} label={post.categoryLabel} />
            {showStatus && post.statusLabel && (
              <Badge variant="outline">{post.statusLabel}</Badge>
            )}
            {post.myUnderstanding === "NOT_UNDERSTOOD" || post.myUnderstanding === "NEEDS_HELP" ? (
              <Badge variant="destructive">Aide demandée</Badge>
            ) : post.childNotUnderstood ? (
              <Badge variant="destructive">Enfant en difficulté</Badge>
            ) : post.readAt ? (
              <Badge variant="secondary">Lu</Badge>
            ) : null}
          </div>
          <CardTitle className="text-base leading-snug group-hover:text-blue-700">{post.title}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm text-slate-600">
          <p>{excerpt}{post.description.length > 160 ? "…" : ""}</p>
          <div className="flex flex-wrap gap-3 text-xs text-slate-500">
            {post.publishedAt && (
              <span className="inline-flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5" />
                {new Date(post.publishedAt).toLocaleDateString("fr-FR")}
              </span>
            )}
            {post.deadlineAt && (
              <span className="inline-flex items-center gap-1 text-amber-700">
                <Clock className="w-3.5 h-3.5" />
                Limite {new Date(post.deadlineAt).toLocaleDateString("fr-FR")}
              </span>
            )}
            {post.externalLink && (
              <span className="inline-flex items-center gap-1">
                <ExternalLink className="w-3.5 h-3.5" />
                Lien externe
              </span>
            )}
          </div>
          <span className="inline-flex items-center gap-1 text-blue-600 font-medium text-sm">
            Voir le détail
            <ChevronRight className="w-4 h-4" />
          </span>
        </CardContent>
      </Card>
      </motion.div>
    </Link>
  )
}
