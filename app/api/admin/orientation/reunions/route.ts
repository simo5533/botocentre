import { type NextRequest } from "next/server"
import { requireAdmin } from "@/lib/admin-auth"
import { prisma } from "@/database/db"
import { successResponse, errorResponse } from "@/lib/api-response"
import { logger } from "@/lib/logger"
import { meetingUpdateSchema } from "@/lib/orientation/schemas"
import { notifyParentMeetingUpdate, notifyStudentMeetingUpdate } from "@/lib/orientation/notifications"

export async function GET(req: NextRequest) {
  try {
    await requireAdmin()
    const status = req.nextUrl.searchParams.get("status") ?? undefined
    const rows = await prisma.orientationMeetingRequest.findMany({
      where: status ? { status } : {},
      include: {
        student: { select: { id: true, firstName: true, lastName: true, annee: true, filiere: true } },
        parent: { select: { id: true, firstName: true, lastName: true, email: true } },
        post: { select: { id: true, title: true } },
        handledBy: { select: { id: true, firstName: true, lastName: true } },
      },
      orderBy: { createdAt: "desc" },
    })
    return successResponse(
      rows.map((r) => ({
        id: r.id,
        postId: r.postId,
        postTitle: r.post?.title ?? null,
        studentId: r.studentId,
        studentName: `${r.student.firstName} ${r.student.lastName}`,
        studentAnnee: r.student.annee,
        parentId: r.parentId,
        parentName: r.parent ? [r.parent.firstName, r.parent.lastName].filter(Boolean).join(" ") || r.parent.email : null,
        requestedWith: r.requestedWith,
        subject: r.subject,
        message: r.message,
        proposedAvailability: r.proposedAvailability,
        status: r.status,
        confirmedAt: r.confirmedAt?.toISOString() ?? null,
        meetingLink: r.meetingLink,
        meetingLocation: r.meetingLocation,
        adminResponse: r.adminResponse,
        handledByName: r.handledBy
          ? [r.handledBy.firstName, r.handledBy.lastName].filter(Boolean).join(" ")
          : null,
        createdAt: r.createdAt.toISOString(),
      })),
    )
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
    logger.error("[admin/orientation/reunions] GET", { error: e })
    return errorResponse("Erreur chargement réunions", 500)
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const admin = await requireAdmin()
    const body = await req.json()
    const id = Number(body.id)
    if (!Number.isFinite(id)) return errorResponse("ID requis", 400)

    const parsed = meetingUpdateSchema.safeParse(body)
    if (!parsed.success) {
      return errorResponse(parsed.error.errors.map((x) => x.message).join("; "), 400)
    }
    const d = parsed.data

    const updated = await prisma.orientationMeetingRequest.update({
      where: { id },
      data: {
        status: d.status,
        confirmedAt: d.confirmedAt ? new Date(d.confirmedAt) : undefined,
        meetingLink: d.meetingLink?.trim() || null,
        meetingLocation: d.meetingLocation?.trim() || null,
        adminResponse: d.adminResponse?.trim() || null,
        handledByAdminId: admin.adminId,
      },
      include: {
        student: { select: { id: true, firstName: true, lastName: true } },
        parent: { select: { id: true } },
      },
    })

    const title =
      d.status === "ACCEPTED"
        ? "Réunion confirmée"
        : d.status === "REJECTED"
          ? "Demande de réunion refusée"
          : d.status === "COMPLETED"
            ? "Réunion terminée"
            : "Mise à jour demande de réunion"

    await notifyStudentMeetingUpdate(updated.studentId, title, updated.adminResponse ?? title)
    if (updated.parentId) {
      await notifyParentMeetingUpdate(updated.parentId, title, updated.adminResponse ?? title)
    }

    return successResponse({ id: updated.id, status: updated.status })
  } catch (e) {
    logger.error("[admin/orientation/reunions] PATCH", { error: e })
    return errorResponse("Erreur mise à jour réunion", 500)
  }
}
