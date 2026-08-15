import { prisma } from "@/database/db"
import {
  detectDownloadDocumentKind,
  formatDownloadLinksForUser,
  type DownloadDocumentKind,
  type DownloadLinkItem,
} from "@/lib/agent/download-links"

export async function buildStudentDownloadLinks(
  studentId: number,
  kind: DownloadDocumentKind = "all",
  baseUrl?: string | null,
): Promise<{ links: DownloadLinkItem[]; message: string }> {
  const links: DownloadLinkItem[] = []

  if (kind === "bulletin" || kind === "all") {
    const grades = await prisma.studentGrade.count({
      where: { studentId, validatedAt: { not: null } },
    })
    links.push({
      label: "Bulletin scolaire (PDF)",
      url: "/api/student/bulletin/pdf",
      available: grades > 0,
      directFile: true,
      note: grades > 0 ? undefined : "Aucune note validée pour le moment.",
    })
  }

  if (kind === "attestation" || kind === "all") {
    const attestations = await prisma.attestationRequest.findMany({
      where: { studentId },
      orderBy: { createdAt: "desc" },
      take: 5,
      select: { id: true, status: true, createdAt: true },
    })
    const ready = attestations.filter((a) => a.status === "TERMINEE")
    if (ready.length === 0) {
      const pending = attestations.some((a) => a.status === "EN_COURS")
      links.push({
        label: "Attestation de scolarité",
        url: "/dashboard",
        available: false,
        note: pending
          ? "Votre attestation est en cours de préparation."
          : "Demandez une attestation depuis « Mes documents ».",
      })
    } else {
      for (const a of ready) {
        const date = new Date(a.createdAt).toLocaleDateString("fr-FR")
        links.push({
          label: `Attestation du ${date}`,
          url: `/api/attestations/${a.id}/download`,
          available: true,
          directFile: true,
        })
      }
    }
  }

  if (kind === "emploi" || kind === "all") {
    const student = await prisma.student.findUnique({
      where: { id: studentId },
      select: { classId: true, classe: { select: { name: true } } },
    })
    if (!student?.classId) {
      links.push({
        label: "Emploi du temps (PDF)",
        url: "/dashboard",
        available: false,
        note: "Aucune classe assignée.",
      })
    } else {
      const slotCount = await prisma.classScheduleSlot.count({
        where: { classId: student.classId },
      })
      links.push({
        label: `Emploi du temps PDF — ${student.classe?.name ?? "ma classe"}`,
        url: "/api/student/schedule/export-pdf",
        available: slotCount > 0,
        directFile: true,
        note: slotCount > 0 ? undefined : "Emploi du temps non publié pour votre classe.",
      })
    }
  }

  const intro =
    links.some((l) => l.available)
      ? "Voici vos liens de téléchargement :"
      : "Voici ce qui est disponible :"
  return { links, message: formatDownloadLinksForUser(links, intro, baseUrl) }
}

export async function answerStudentDownloadQuestion(
  studentId: number,
  question: string,
  baseUrl?: string | null,
): Promise<string | null> {
  const kind = detectDownloadDocumentKind(question)
  if (!kind) return null
  const { message } = await buildStudentDownloadLinks(studentId, kind, baseUrl)
  return message
}
