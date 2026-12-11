import type { PersonalScheduleSlot } from "@/lib/subjects/groups"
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
    throw new Error("Groupe introuvable")
  }
  const slots = await loadScheduleExportSlots(classId)
  if (slots.length === 0) {
    throw new Error("Aucun créneau dans l'emploi du temps de ce groupe")
  }
  const pdfBytes = await buildSchedulePdfBytes(classe.name, slots)
  return {
    pdfBytes,
    filename: schedulePdfFilename(classe.name),
    className: classe.name,
  }
}

export async function buildPersonalSchedulePdf(slots: PersonalScheduleSlot[]): Promise<Uint8Array> {
  const { jsPDF } = await import("jspdf")
  const autoTable = (await import("jspdf-autotable")).default
  const days = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi"]
  const doc = new jsPDF({ orientation: "landscape" })
  const { readFile } = await import("node:fs/promises")
  const { join } = await import("node:path")
  const font = await readFile(join(process.cwd(), "public/fonts/DejaVuSans.ttf"))
  doc.addFileToVFS("DejaVuSans.ttf", font.toString("base64"))
  doc.addFont("DejaVuSans.ttf", "DejaVuSans", "normal")
  doc.setFont("DejaVuSans", "normal")
  doc.text("Mon emploi du temps", 14, 18)
  autoTable(doc, {
    startY: 25,
    styles: { font: "DejaVuSans", fontStyle: "normal" },
    headStyles: { fontStyle: "normal" },
    head: [["Jour", "Horaire", "Matière", "Groupe", "Salle", "Professeur"]],
    body: slots.map(slot => [days[slot.dayOfWeek], slot.startTime + " - " + slot.endTime,
      slot.subject, slot.className, slot.room ?? "À préciser",
      [slot.professor?.firstName, slot.professor?.lastName].filter(Boolean).join(" ") || "À préciser"]),
  })
  return new Uint8Array(doc.output("arraybuffer"))
}
