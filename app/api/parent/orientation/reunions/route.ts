import { type NextRequest } from "next/server"
import { requireParent } from "@/lib/parent-auth"
import { prisma } from "@/database/db"
import { successResponse, errorResponse } from "@/lib/api-response"
import { logger } from "@/lib/logger"

export async function GET(req: NextRequest) {
  try {
    const parent = await requireParent(req)
    const children = await prisma.student.findMany({
      where: { parentId: parent.parentId },
      select: { id: true },
    })
    const childIds = children.map((c) => c.id)
    if (childIds.length === 0) return successResponse([])

    const rows = await prisma.orientationMeetingRequest.findMany({
      where: { OR: [{ parentId: parent.parentId }, { studentId: { in: childIds } }] },
      include: {
        student: { select: { firstName: true, lastName: true } },
        post: { select: { title: true } },
      },
      orderBy: { createdAt: "desc" },
    })

    return successResponse(
      rows.map((r) => ({
        id: r.id,
        studentName: `${r.student.firstName} ${r.student.lastName}`,
        postTitle: r.post?.title ?? null,
        subject: r.subject,
        status: r.status,
        confirmedAt: r.confirmedAt?.toISOString() ?? null,
        meetingLink: r.meetingLink,
        meetingLocation: r.meetingLocation,
        adminResponse: r.adminResponse,
        createdAt: r.createdAt.toISOString(),
      })),
    )
  } catch (e) {
    logger.error("[parent/orientation/reunions] GET", { error: e })
    return errorResponse("Erreur chargement réunions", 500)
  }
}
