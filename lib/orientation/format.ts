import type { OrientationPost, OrientationAttachment, Admin } from "@prisma/client"
import { categoryLabel, statusLabel } from "./constants"

type PostWithRelations = OrientationPost & {
  author?: Pick<Admin, "id" | "firstName" | "lastName" | "email"> | null
  attachments?: OrientationAttachment[]
  _count?: { readStatuses?: number; understandingStatuses?: number; questions?: number; meetingRequests?: number }
}

export function formatOrientationPost(post: PostWithRelations) {
  const authorName = post.author
    ? [post.author.firstName, post.author.lastName].filter(Boolean).join(" ") || post.author.email
    : null

  return {
    id: post.id,
    title: post.title,
    description: post.description,
    category: post.category,
    categoryLabel: categoryLabel(post.category),
    targetNiveau: post.targetNiveau,
    targetAnnees: Array.isArray(post.targetAnnees) ? post.targetAnnees : [],
    publishedAt: post.publishedAt?.toISOString() ?? null,
    deadlineAt: post.deadlineAt?.toISOString() ?? null,
    status: post.status,
    statusLabel: statusLabel(post.status),
    externalLink: post.externalLink,
    visibilityStudents: post.visibilityStudents,
    visibilityParents: post.visibilityParents,
    visibilityTeachers: post.visibilityTeachers,
    comprehensionQuestion: post.comprehensionQuestion,
    authorId: post.authorId,
    authorName,
    attachments: (post.attachments ?? []).map((a) => ({
      id: a.id,
      fileName: a.fileName,
      fileUrl: a.fileUrl,
      mimeType: a.mimeType,
    })),
    stats: post._count
      ? {
          reads: post._count.readStatuses ?? 0,
          understanding: post._count.understandingStatuses ?? 0,
          questions: post._count.questions ?? 0,
          meetings: post._count.meetingRequests ?? 0,
        }
      : undefined,
    createdAt: post.createdAt.toISOString(),
    updatedAt: post.updatedAt.toISOString(),
  }
}
