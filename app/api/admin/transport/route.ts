/**
 * Admin Transport – liste des demandes et répartition en groupes par adresse
 * GET: liste des étudiants ayant choisi transport (année en cours)
 * POST: accepter et grouper par adresse (même adresse = même groupe de transport)
 */

import { type NextRequest } from "next/server"
import { requireAdmin } from "@/lib/admin-auth"
import { prisma } from "@/database/db"
import { successResponse, errorResponse } from "@/lib/api-response"
import { logger } from "@/lib/logger"
import { notifyStudents, notifyParentsOfStudents } from "@/lib/notifications/student-parent-notifications"
import { getCurrentSchoolYear } from "@/lib/school-year"
import {
  assignAcceptedToRoute,
  getLiveRouteByStudentIds,
} from "@/lib/transport/sync-accepted-to-live"

export async function GET(_req: NextRequest) {
  try {
    await requireAdmin()
    const schoolYear = await getCurrentSchoolYear(prisma)

    const choices = await prisma.studentTransportHebergementChoice.findMany({
      where: { schoolYear, wantsTransport: true },
      orderBy: [{ transportAccepted: "asc" }, { transportGroup: "asc" }, { createdAt: "asc" }, { id: "asc" }],
      include: {
        student: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            filiere: true,
            annee: true,
            address: true,
          },
        },
      },
    })

    const studentIds = choices.map((c) => c.studentId)
    const liveByStudent = await getLiveRouteByStudentIds(studentIds)

    const list = choices.map((c) => {
      const choiceAddr = (c.address ?? "").trim()
      const dossierAddr = (c.student.address ?? "").trim()
      const effective = choiceAddr || dossierAddr
      const acceptedAddress = c.transportAccepted ? effective : ""
      const live = liveByStudent.get(c.studentId) ?? null
      return {
        id: c.id,
        studentId: c.studentId,
        firstName: c.student.firstName,
        lastName: c.student.lastName,
        email: c.student.email,
        filiere: c.student.filiere,
        annee: c.student.annee,
        addressChoice: choiceAddr,
        addressDossier: dossierAddr,
        address: effective,
        acceptedAddress,
        transportAccepted: c.transportAccepted,
        transportGroup: c.transportGroup,
        liveRouteId: live?.routeId ?? null,
        liveRouteName: live?.routeName ?? null,
        createdAt: c.createdAt,
      }
    })

    return successResponse({
      schoolYear,
      list,
      total: list.length,
      acceptedCount: list.filter((x) => x.transportAccepted).length,
    })
  } catch (e) {
    logger.error("[admin/transport] GET Error", { error: e })
    return errorResponse("Erreur lors du chargement", 500)
  }
}

/** Normalise l'adresse pour regrouper (trim + minuscules). */
function normalizeAddress(addr: string | null): string {
  const s = (addr ?? "").trim()
  return s.toLowerCase()
}

export async function POST(req: NextRequest) {
  try {
    await requireAdmin()
    const body = await req.json().catch(() => ({}))
    const action = body?.action as string | undefined

    if (action === "assignToLiveRoute") {
      const routeId = Number(body.routeId)
      const transportGroup =
        body.transportGroup != null && body.transportGroup !== ""
          ? Number(body.transportGroup)
          : undefined
      if (!Number.isFinite(routeId) || routeId < 1) {
        return errorResponse("Ligne transport live invalide", 400)
      }
      const result = await assignAcceptedToRoute({
        routeId,
        transportGroup: transportGroup != null && Number.isFinite(transportGroup) ? transportGroup : undefined,
      })
      return successResponse(result)
    }

    const schoolYear = await getCurrentSchoolYear(prisma)

    const choices = await prisma.studentTransportHebergementChoice.findMany({
      where: { schoolYear, wantsTransport: true },
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
      select: {
        id: true,
        address: true,
        student: { select: { address: true } },
      },
    })

    // Adresses distinctes (normalisées), ordre stable : sans adresse en dernier
    const normalizedToDisplay = new Map<string, string>()
    const normalizedOrder: string[] = []
    for (const c of choices) {
      const raw = (c.address ?? "").trim() || (c.student.address ?? "").trim()
      const norm = raw ? normalizeAddress(raw) : ""
      const display = raw || "Sans secteur"
      if (!normalizedToDisplay.has(norm || "\0")) {
        normalizedToDisplay.set(norm || "\0", display)
        normalizedOrder.push(norm || "\0")
      }
    }
    // Trier : adresses remplies par ordre alphabétique, "Sans adresse" à la fin
    normalizedOrder.sort((a, b) => {
      if (a === "\0") return 1
      if (b === "\0") return -1
      return a.localeCompare(b)
    })

    const normalizedToGroup = new Map<string, number>()
    let groupNum = 1
    for (const key of normalizedOrder) {
      normalizedToGroup.set(key, groupNum++)
    }

    for (const c of choices) {
      const raw = (c.address ?? "").trim() || (c.student.address ?? "").trim()
      const key = raw ? normalizeAddress(raw) : "\0"
      const group = normalizedToGroup.get(key) ?? 1
      const fillFromDossier = !(c.address ?? "").trim() && (c.student.address ?? "").trim()
      await prisma.studentTransportHebergementChoice.update({
        where: { id: c.id },
        data: {
          transportAccepted: true,
          transportGroup: group,
          ...(fillFromDossier
            ? { address: (c.student.address ?? "").trim().slice(0, 500) }
            : {}),
        },
      })
    }

    const updated = await prisma.studentTransportHebergementChoice.findMany({
      where: { schoolYear, wantsTransport: true, transportAccepted: true },
      orderBy: [{ transportGroup: "asc" }, { id: "asc" }],
      include: {
        student: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
          },
        },
      },
    })

    type ChoiceWithStudent = (typeof updated)[number]
    const byGroup = updated.reduce<Record<number, ChoiceWithStudent[]>>((acc, c) => {
      const g = c.transportGroup ?? 0
      if (!acc[g]) acc[g] = []
      acc[g].push(c)
      return acc
    }, {})

    const studentIds = updated.map((c) => c.studentId)
    if (studentIds.length > 0) {
      await notifyStudents(studentIds, {
        type: "autre",
        title: "Transport accepté",
        message: "Votre demande de transport a été acceptée. Vous avez été affecté à un groupe.",
        linkUrl: "/dashboard/transport",
        entityType: "StudentTransportHebergementChoice",
        entityId: null,
      }).catch((err) => logger.error("[admin/transport] notifyStudents", { error: err }))
      await notifyParentsOfStudents(studentIds, {
        type: "transport",
        title: "Transport accepté",
        message: "La demande de transport de votre enfant a été acceptée.",
      }).catch((err) => logger.error("[admin/transport] notifyParents", { error: err }))
    }

    const groupKeys = Object.keys(byGroup).map(Number).sort((a, b) => a - b)
    const byGroupList = groupKeys.map((g) => {
      const rows = byGroup[g]
      const firstAddress = rows[0]?.address?.trim() || "Sans secteur"
      return {
        group: g,
        address: firstAddress,
        count: rows.length,
        students: rows.map((x) => ({
          id: x.studentId,
          firstName: x.student.firstName,
          lastName: x.student.lastName,
          email: x.student.email,
          address: x.address ?? "",
        })),
      }
    })

    return successResponse({
      schoolYear,
      totalAccepted: updated.length,
      groupCount: byGroupList.length,
      byGroup: byGroupList,
    })
  } catch (e) {
    logger.error("[admin/transport] POST Error", { error: e })
    return errorResponse("Erreur lors de la répartition", 500)
  }
}
