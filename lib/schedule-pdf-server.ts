import { prisma } from "@/database/db"
import {
  buildSchedulePdfBytes,
  schedulePdfFilename,
  type ScheduleExportSlot,
} from "@/lib/schedule-export"

export async function loadScheduleExportSlots(classId: number): Promise<ScheduleExportSlot[]> {
  const slots = await prisma.classScheduleSlot.findMany({
    where: { classId },
    orderBy: [{ dayOfWeek: "asc" }, { startTime: "asc" }],
    include: {
      professor: {
        select: { firstName: true, lastName: true, email: true },
      },
    },
  })
  return slots.map((s) => ({
    dayOfWeek: s.dayOfWeek,
    startTime: s.startTime,
    endTime: s.endTime,
    subject: s.subject,
    room: s.room,
    professor: s.professor,
    professorDisplayName: s.professor
      ? [s.professor.firstName, s.professor.lastName].filter(Boolean).join(" ").trim() ||
        s.professor.email ||
        "Professeur"
      : "Non assigné",
  }))
}

export async function generateClassSchedulePdf(classId: number): Promise<{
  pdfBytes: Uint8Array
  filename: string
  className: string
}> {
  const classe = await prisma.classe.findUnique({
    where: { id: classId },
    select: { id: true, name: true },
  })
  if (!classe) {
    throw new Error("Classe introuvable")
  }
  const slots = await loadScheduleExportSlots(classId)
  if (slots.length === 0) {
    throw new Error("Aucun créneau dans l'emploi du temps de cette classe")
  }
  const pdfBytes = await buildSchedulePdfBytes(classe.name, slots)
  return {
    pdfBytes,
    filename: schedulePdfFilename(classe.name),
    className: classe.name,
  }
}
