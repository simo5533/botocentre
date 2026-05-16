/**
 * Transport étudiant – choix oui/non
 * GET: année scolaire + mon choix (wantsTransport, address)
 * PUT: enregistrer mon choix (body: { wantsTransport? })
 */

import { type NextRequest } from "next/server"
import { requireAuth } from "@/lib/auth"
import { prisma } from "@/database/db"
import { successResponse, errorResponse } from "@/lib/api-response"
import { logger } from "@/lib/logger"
import { getCurrentSchoolYear } from "@/lib/school-year"

export async function GET(_req: NextRequest) {
  try {
    const payload = await requireAuth()
    const studentId = payload.studentId
    if (!studentId) return errorResponse("Étudiant non authentifié", 401)

    const schoolYear = await getCurrentSchoolYear(prisma)

    const [myChoice, studentRow, routeStudent] = await Promise.all([
      prisma.studentTransportHebergementChoice.findUnique({
        where: { studentId_schoolYear: { studentId, schoolYear } },
      }),
      prisma.student.findUnique({
        where: { id: studentId },
        select: { address: true },
      }),
      prisma.routeStudent.findFirst({
        where: { studentId },
        select: { route: { select: { id: true, name: true } } },
        orderBy: { id: 'desc' },
      }),
    ])

    const dossierAddress = (studentRow?.address ?? "").trim()
    const choiceAddr = (myChoice?.address ?? "").trim()
    const acceptedAddress =
      myChoice?.transportAccepted === true
        ? choiceAddr || dossierAddress
        : null

    return successResponse({
      schoolYear,
      /** Adresse du dossier (admin / inscription) — utilisée pour préremplir le transport si besoin */
      dossierAddress,
      myChoice: myChoice
        ? {
            wantsTransport: myChoice.wantsTransport,
            wantsHebergement: myChoice.wantsHebergement,
            address: myChoice.address ?? "",
            transportAccepted: myChoice.transportAccepted,
            transportGroup: myChoice.transportGroup,
            acceptedAddress,
            chosenAt: myChoice.updatedAt,
          }
        : null,
      liveRoute: routeStudent?.route
        ? { id: routeStudent.route.id, name: routeStudent.route.name }
        : null,
    })
  } catch (e) {
    logger.error("[student/transport] GET Error", { error: e })
    return errorResponse("Erreur lors du chargement", 500)
  }
}

export async function PUT(req: NextRequest) {
  try {
    const payload = await requireAuth()
    const studentId = payload.studentId
    if (!studentId) return errorResponse("Étudiant non authentifié", 401)

    const body = await req.json().catch(() => ({}))
    const wantsTransport = typeof body.wantsTransport === "boolean" ? body.wantsTransport : false
    const wantsHebergement = false
    const rawAddress = typeof body.address === "string" ? body.address.trim().slice(0, 500) : ""

    const schoolYear = await getCurrentSchoolYear(prisma)

    const studentRow = await prisma.student.findUnique({
      where: { id: studentId },
      select: { address: true },
    })
    const dossier = (studentRow?.address ?? "").trim().slice(0, 500)
    /** Si transport non demandé, on ne garde pas d'adresse transport. */
    let address: string | null = null
    if (wantsTransport) {
      address = rawAddress.length > 0 ? rawAddress : dossier.length > 0 ? dossier : null
      if (!address) {
        return errorResponse(
          "Adresse dossier manquante. Veuillez la compléter auprès de l'administration.",
          400,
        )
      }
    }

    const updated = await prisma.studentTransportHebergementChoice.upsert({
      where: { studentId_schoolYear: { studentId, schoolYear } },
      create: { studentId, schoolYear, wantsTransport, wantsHebergement, address },
      update: { wantsTransport, wantsHebergement, address },
    })

    return successResponse({
      myChoice: {
        wantsTransport: updated.wantsTransport,
        wantsHebergement: updated.wantsHebergement,
        address: updated.address ?? "",
        chosenAt: updated.updatedAt,
      },
    })
  } catch (e) {
    logger.error("[student/transport] PUT Error", { error: e })
    return errorResponse("Erreur lors de l'enregistrement", 500)
  }
}
