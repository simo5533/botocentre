import { type NextRequest } from "next/server"
import { requireAdmin } from "@/lib/admin-auth"
import { prisma } from "@/database/db"
import { successResponse, errorResponse } from "@/lib/api-response"
import { logger } from "@/lib/logger"
import { updatePostSchema } from "@/lib/orientation/schemas"
import { formatOrientationPost } from "@/lib/orientation/format"
import { notifyNewOrientationPost } from "@/lib/orientation/notifications"

const postInclude = {
  author: { select: { id: true, firstName: true, lastName: true, email: true } },
  attachments: true,
  _count: {
    select: {
      readStatuses: true,
      understandingStatuses: true,
      questions: true,
      meetingRequests: true,
    },
  },
} as const

type Ctx = { params: Promise<{ id: string }> }

export async function GET(_req: NextRequest, ctx: Ctx) {
  try {
    await requireAdmin()
    const id = Number((await ctx.params).id)
    if (!Number.isFinite(id)) return errorResponse("ID invalide", 400)

    const post = await prisma.orientationPost.findUnique({
      where: { id },
      include: {
        ...postInclude,
        readStatuses: {
          include: { student: { select: { id: true, firstName: true, lastName: true, annee: true } } },
        },
        understandingStatuses: {
          include: { student: { select: { id: true, firstName: true, lastName: true, annee: true } } },
        },
      },
    })
    if (!post) return errorResponse("Publication introuvable", 404)

    return successResponse({
      ...formatOrientationPost(post),
      readers: post.readStatuses.map((r) => ({
        studentId: r.studentId,
        studentName: `${r.student.firstName} ${r.student.lastName}`,
        annee: r.student.annee,
        readAt: r.readAt.toISOString(),
      })),
      notUnderstood: post.understandingStatuses
        .filter((u) => u.status !== "UNDERSTOOD")
        .map((u) => ({
          studentId: u.studentId,
          studentName: `${u.student.firstName} ${u.student.lastName}`,
          status: u.status,
          helpType: u.helpType,
          message: u.message,
          updatedAt: u.updatedAt.toISOString(),
        })),
    })
  } catch (e) {
    logger.error("[admin/orientation/[id]] GET", { error: e })
    return errorResponse("Erreur chargement publication", 500)
  }
}

export async function PATCH(req: NextRequest, ctx: Ctx) {
  try {
    await requireAdmin()
    const id = Number((await ctx.params).id)
    if (!Number.isFinite(id)) return errorResponse("ID invalide", 400)

    const existing = await prisma.orientationPost.findUnique({ where: { id } })
    if (!existing) return errorResponse("Publication introuvable", 404)

    const body = await req.json()
    const parsed = updatePostSchema.safeParse(body)
    if (!parsed.success) {
      return errorResponse(parsed.error.errors.map((x) => x.message).join("; "), 400)
    }
    const d = parsed.data
    const wasPublished = existing.status === "PUBLISHED"

    const post = await prisma.orientationPost.update({
      where: { id },
      data: {
        ...(d.title !== undefined ? { title: d.title.trim() } : {}),
        ...(d.description !== undefined ? { description: d.description.trim() } : {}),
        ...(d.category !== undefined ? { category: d.category } : {}),
        ...(d.targetNiveau !== undefined ? { targetNiveau: d.targetNiveau } : {}),
        ...(d.targetAnnees !== undefined ? { targetAnnees: d.targetAnnees?.length ? d.targetAnnees : null } : {}),
        ...(d.deadlineAt !== undefined ? { deadlineAt: d.deadlineAt ? new Date(d.deadlineAt) : null } : {}),
        ...(d.externalLink !== undefined ? { externalLink: d.externalLink?.trim() || null } : {}),
        ...(d.visibilityStudents !== undefined ? { visibilityStudents: d.visibilityStudents } : {}),
        ...(d.visibilityParents !== undefined ? { visibilityParents: d.visibilityParents } : {}),
        ...(d.visibilityTeachers !== undefined ? { visibilityTeachers: d.visibilityTeachers } : {}),
        ...(d.comprehensionQuestion !== undefined ? { comprehensionQuestion: d.comprehensionQuestion?.trim() || null } : {}),
        ...(d.status !== undefined
          ? {
              status: d.status,
              publishedAt:
                d.status === "PUBLISHED"
                  ? d.publishedAt
                    ? new Date(d.publishedAt)
                    : existing.publishedAt ?? new Date()
                  : d.publishedAt
                    ? new Date(d.publishedAt)
                    : existing.publishedAt,
            }
          : {}),
        ...(d.attachments !== undefined
          ? {
              attachments: {
                deleteMany: {},
                create: d.attachments.map((a) => ({
                  fileName: a.fileName,
                  fileUrl: a.fileUrl,
                  mimeType: a.mimeType ?? null,
                })),
              },
            }
          : {}),
      },
      include: postInclude,
    })

    if (post.status === "PUBLISHED" && !wasPublished) {
      await notifyNewOrientationPost(post.id)
    }

    return successResponse(formatOrientationPost(post))
  } catch (e) {
    logger.error("[admin/orientation/[id]] PATCH", { error: e })
    return errorResponse("Erreur mise à jour publication", 500)
  }
}

export async function DELETE(_req: NextRequest, ctx: Ctx) {
  try {
    await requireAdmin()
    const id = Number((await ctx.params).id)
    if (!Number.isFinite(id)) return errorResponse("ID invalide", 400)
    await prisma.orientationPost.delete({ where: { id } })
    return successResponse({ deleted: true })
  } catch (e) {
    logger.error("[admin/orientation/[id]] DELETE", { error: e })
    return errorResponse("Erreur suppression publication", 500)
  }
}
