import { type NextRequest } from "next/server"
import { requireParent } from "@/lib/parent-auth"
import { prisma } from "@/database/db"
import { successResponse, errorResponse } from "@/lib/api-response"
import { logger } from "@/lib/logger"
import { isPostVisibleToParent } from "@/lib/orientation/access"
import { formatOrientationPost } from "@/lib/orientation/format"
import { meetingRequestSchema } from "@/lib/orientation/schemas"
import { notifyAdminsOrientationHelp } from "@/lib/orientation/notifications"

type Ctx = { params: Promise<{ id: string }> }

export async function GET(req: NextRequest, ctx: Ctx) {
  try {
    const parent = await requireParent(req)
    const postId = Number((await ctx.params).id)
    const childId = Number(req.nextUrl.searchParams.get("childId") ?? "0")

    const child = await prisma.student.findFirst({
      where: { id: childId, parentId: parent.parentId },
      select: { id: true, filiere: true, annee: true, firstName: true, lastName: true },
    })
    if (!child) return errorResponse("Enfant introuvable", 404)

    const post = await prisma.orientationPost.findUnique({
      where: { id: postId },
      include: { attachments: true },
    })
    if (!post || !isPostVisibleToParent(post, child)) {
      return errorResponse("Publication introuvable", 404)
    }

    const understanding = await prisma.orientationUnderstandingStatus.findUnique({
      where: { postId_studentId: { postId, studentId: child.id } },
    })

    return successResponse({
      ...formatOrientationPost(post),
      childId: child.id,
      childName: `${child.firstName} ${child.lastName}`,
      childUnderstanding: understanding?.status ?? null,
    })
  } catch (e) {
    logger.error("[parent/orientation/[id]] GET", { error: e })
    return errorResponse("Erreur chargement annonce", 500)
  }
}

export async function POST(req: NextRequest, ctx: Ctx) {
  try {
    const parent = await requireParent(req)
    const postId = Number((await ctx.params).id)
    const body = await req.json()
    const childId = Number(body.childId)
    if (!Number.isFinite(childId)) return errorResponse("Enfant requis", 400)

    const child = await prisma.student.findFirst({
      where: { id: childId, parentId: parent.parentId },
      select: { id: true, firstName: true, lastName: true },
    })
    if (!child) return errorResponse("Enfant introuvable", 404)

    const parsed = meetingRequestSchema.safeParse({ ...body, postId })
    if (!parsed.success) return errorResponse(parsed.error.errors.map((x) => x.message).join("; "), 400)

    const post = await prisma.orientationPost.findUnique({ where: { id: postId }, select: { title: true } })

    const m = await prisma.orientationMeetingRequest.create({
      data: {
        postId,
        studentId: child.id,
        parentId: parent.parentId,
        requestedWith: parsed.data.requestedWith,
        subject: parsed.data.subject.trim(),
        message: parsed.data.message.trim(),
        proposedAvailability: parsed.data.proposedAvailability?.trim() || null,
      },
    })

    await notifyAdminsOrientationHelp({
      postId,
      postTitle: post?.title ?? "Orientation",
      studentName: `${child.firstName} ${child.lastName}`,
      kind: "MEETING",
    })

    return successResponse({ id: m.id }, 201)
  } catch (e) {
    logger.error("[parent/orientation/[id]] POST", { error: e })
    return errorResponse("Erreur demande réunion", 500)
  }
}
