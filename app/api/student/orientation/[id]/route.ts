import { type NextRequest } from "next/server"
import { requireAuth } from "@/lib/auth"
import { prisma } from "@/database/db"
import { successResponse, errorResponse } from "@/lib/api-response"
import { logger } from "@/lib/logger"
import { isPostVisibleToStudent } from "@/lib/orientation/access"
import { formatOrientationPost } from "@/lib/orientation/format"
import {
  understandingSchema,
  comprehensionSchema,
  questionSchema,
  meetingRequestSchema,
} from "@/lib/orientation/schemas"
import { notifyAdminsOrientationHelp } from "@/lib/orientation/notifications"

type Ctx = { params: Promise<{ id: string }> }

export async function GET(_req: NextRequest, ctx: Ctx) {
  try {
    const payload = await requireAuth()
    const postId = Number((await ctx.params).id)
    if (!Number.isFinite(postId)) return errorResponse("ID invalide", 400)

    const student = await prisma.student.findUnique({
      where: { id: payload.studentId },
      select: { id: true, filiere: true, annee: true, firstName: true, lastName: true, parentId: true },
    })
    if (!student) return errorResponse("Étudiant introuvable", 404)

    const post = await prisma.orientationPost.findUnique({
      where: { id: postId },
      include: { attachments: true },
    })
    if (!post || !isPostVisibleToStudent(post, student)) {
      return errorResponse("Publication introuvable", 404)
    }

    await prisma.orientationReadStatus.upsert({
      where: { postId_studentId: { postId, studentId: student.id } },
      create: { postId, studentId: student.id },
      update: { readAt: new Date() },
    })

    const understanding = await prisma.orientationUnderstandingStatus.findUnique({
      where: { postId_studentId: { postId, studentId: student.id } },
    })

    return successResponse({
      ...formatOrientationPost(post),
      myUnderstanding: understanding?.status ?? null,
      myHelpType: understanding?.helpType ?? null,
      myMessage: understanding?.message ?? null,
      myComprehensionAnswer: understanding?.comprehensionAnswer ?? null,
    })
  } catch (e) {
    logger.error("[student/orientation/[id]] GET", { error: e })
    return errorResponse("Erreur chargement annonce", 500)
  }
}

export async function POST(req: NextRequest, ctx: Ctx) {
  try {
    const payload = await requireAuth()
    const postId = Number((await ctx.params).id)
    if (!Number.isFinite(postId)) return errorResponse("ID invalide", 400)

    const student = await prisma.student.findUnique({
      where: { id: payload.studentId },
      select: { id: true, filiere: true, annee: true, firstName: true, lastName: true, parentId: true },
    })
    if (!student) return errorResponse("Étudiant introuvable", 404)

    const post = await prisma.orientationPost.findUnique({ where: { id: postId } })
    if (!post || !isPostVisibleToStudent(post, student)) {
      return errorResponse("Publication introuvable", 404)
    }

    const body = await req.json()
    const action = String(body.action ?? "")

    const studentName = `${student.firstName} ${student.lastName}`.trim()

    if (action === "understand") {
      const parsed = understandingSchema.safeParse(body)
      if (!parsed.success) return errorResponse(parsed.error.errors.map((x) => x.message).join("; "), 400)

      const row = await prisma.orientationUnderstandingStatus.upsert({
        where: { postId_studentId: { postId, studentId: student.id } },
        create: {
          postId,
          studentId: student.id,
          status: parsed.data.status,
          helpType: parsed.data.helpType ?? null,
          message: parsed.data.message?.trim() || null,
        },
        update: {
          status: parsed.data.status,
          helpType: parsed.data.helpType ?? null,
          message: parsed.data.message?.trim() || null,
        },
      })

      if (parsed.data.status === "NOT_UNDERSTOOD") {
        await notifyAdminsOrientationHelp({
          postId,
          postTitle: post.title,
          studentName,
          kind: "NOT_UNDERSTOOD",
        })
        if (parsed.data.helpType === "INFORM_PARENTS" && student.parentId) {
          await prisma.parentNotification.create({
            data: {
              parentId: student.parentId,
              type: "orientation",
              title: `${studentName} n'a pas compris : ${post.title}`,
              message: parsed.data.message ?? "Votre enfant a demandé votre attention sur cette annonce.",
            },
          })
        }
        if (parsed.data.helpType === "MEETING") {
          await prisma.orientationMeetingRequest.create({
            data: {
              postId,
              studentId: student.id,
              parentId: student.parentId,
              requestedWith: "CONSEILLER",
              subject: `Suite à « ${post.title} »`,
              message: parsed.data.message ?? "Demande de réunion après « Je n'ai pas compris »",
              status: "PENDING",
            },
          })
          await notifyAdminsOrientationHelp({ postId, postTitle: post.title, studentName, kind: "MEETING" })
        }
      }

      return successResponse({ status: row.status, helpType: row.helpType })
    }

    if (action === "comprehension") {
      const parsed = comprehensionSchema.safeParse(body)
      if (!parsed.success) return errorResponse(parsed.error.errors.map((x) => x.message).join("; "), 400)

      const needsHelp = parsed.data.answer === "NON" || parsed.data.answer === "BESOIN_AIDE"
      const row = await prisma.orientationUnderstandingStatus.upsert({
        where: { postId_studentId: { postId, studentId: student.id } },
        create: {
          postId,
          studentId: student.id,
          status: needsHelp ? "NEEDS_HELP" : "UNDERSTOOD",
          comprehensionAnswer: parsed.data.answer,
          message: parsed.data.message?.trim() || null,
          helpType: needsHelp ? "MEETING" : null,
        },
        update: {
          status: needsHelp ? "NEEDS_HELP" : "UNDERSTOOD",
          comprehensionAnswer: parsed.data.answer,
          message: parsed.data.message?.trim() || null,
          helpType: needsHelp ? "MEETING" : null,
        },
      })

      if (needsHelp) {
        await notifyAdminsOrientationHelp({ postId, postTitle: post.title, studentName, kind: "NOT_UNDERSTOOD" })
        await prisma.orientationMeetingRequest.create({
          data: {
            postId,
            studentId: student.id,
            parentId: student.parentId,
            requestedWith: "CONSEILLER",
            subject: `Aide compréhension — ${post.title}`,
            message: parsed.data.message ?? "L'élève a répondu qu'il avait besoin d'aide.",
            status: "PENDING",
          },
        })
      }

      return successResponse({ status: row.status, comprehensionAnswer: row.comprehensionAnswer })
    }

    if (action === "question") {
      const parsed = questionSchema.safeParse(body)
      if (!parsed.success) return errorResponse(parsed.error.errors.map((x) => x.message).join("; "), 400)

      const q = await prisma.orientationQuestion.create({
        data: {
          postId,
          studentId: student.id,
          parentId: student.parentId,
          question: parsed.data.question.trim(),
        },
      })
      await notifyAdminsOrientationHelp({ postId, postTitle: post.title, studentName, kind: "QUESTION" })
      return successResponse({ id: q.id }, 201)
    }

    if (action === "meeting") {
      const parsed = meetingRequestSchema.safeParse({ ...body, postId })
      if (!parsed.success) return errorResponse(parsed.error.errors.map((x) => x.message).join("; "), 400)

      const m = await prisma.orientationMeetingRequest.create({
        data: {
          postId,
          studentId: student.id,
          parentId: student.parentId,
          requestedWith: parsed.data.requestedWith,
          subject: parsed.data.subject.trim(),
          message: parsed.data.message.trim(),
          proposedAvailability: parsed.data.proposedAvailability?.trim() || null,
        },
      })
      await notifyAdminsOrientationHelp({ postId, postTitle: post.title, studentName, kind: "MEETING" })
      return successResponse({ id: m.id }, 201)
    }

    return errorResponse("Action invalide", 400)
  } catch (e) {
    logger.error("[student/orientation/[id]] POST", { error: e })
    return errorResponse("Erreur traitement demande", 500)
  }
}
