import { type NextRequest } from "next/server"
import { requireAdmin } from "@/lib/admin-auth"
import { prisma } from "@/database/db"
import { successResponse, errorResponse } from "@/lib/api-response"
import { logger } from "@/lib/logger"
import { createPostSchema } from "@/lib/orientation/schemas"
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

export async function GET(req: NextRequest) {
  try {
    await requireAdmin()
    const status = req.nextUrl.searchParams.get("status") ?? undefined
    const category = req.nextUrl.searchParams.get("category") ?? undefined
    const posts = await prisma.orientationPost.findMany({
      where: {
        ...(status ? { status } : {}),
        ...(category ? { category } : {}),
      },
      include: postInclude,
      orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
    })
    return successResponse(posts.map(formatOrientationPost))
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Erreur"
    const isAuth =
      msg.includes("authentif") ||
      msg.includes("Non authentifié") ||
      msg.includes("Administrateur") ||
      msg.includes("désactivé")
    if (isAuth) {
      return errorResponse(msg, 401)
    }
    logger.error("[admin/orientation] GET", { error: e })
    return errorResponse("Erreur chargement publications", 500)
  }
}

export async function POST(req: NextRequest) {
  try {
    const admin = await requireAdmin()
    const body = await req.json()
    const parsed = createPostSchema.safeParse(body)
    if (!parsed.success) {
      return errorResponse(parsed.error.errors.map((x) => x.message).join("; "), 400)
    }
    const d = parsed.data
    const publishedAt =
      d.status === "PUBLISHED"
        ? d.publishedAt
          ? new Date(d.publishedAt)
          : new Date()
        : d.publishedAt
          ? new Date(d.publishedAt)
          : null

    const post = await prisma.orientationPost.create({
      data: {
        title: d.title.trim(),
        description: d.description.trim(),
        category: d.category,
        targetNiveau: d.targetNiveau ?? null,
        targetAnnees: d.targetAnnees?.length ? d.targetAnnees : null,
        publishedAt,
        deadlineAt: d.deadlineAt ? new Date(d.deadlineAt) : null,
        status: d.status ?? "DRAFT",
        externalLink: d.externalLink?.trim() || null,
        visibilityStudents: d.visibilityStudents ?? true,
        visibilityParents: d.visibilityParents ?? true,
        visibilityTeachers: d.visibilityTeachers ?? false,
        comprehensionQuestion: d.comprehensionQuestion?.trim() || null,
        authorId: admin.adminId,
        attachments: {
          create: (d.attachments ?? []).map((a) => ({
            fileName: a.fileName,
            fileUrl: a.fileUrl,
            mimeType: a.mimeType ?? null,
          })),
        },
      },
      include: postInclude,
    })

    if (post.status === "PUBLISHED") {
      await notifyNewOrientationPost(post.id)
    }

    return successResponse(formatOrientationPost(post), 201)
  } catch (e) {
    logger.error("[admin/orientation] POST", { error: e })
    return errorResponse("Erreur création publication", 500)
  }
}
