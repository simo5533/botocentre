/**
 * Génère un classeur Excel (.xlsx) à partir d'une archive d'effectif (Prisma + JSON snapshots).
 */
import * as XLSX from "xlsx"

export function sanitizeExcelFilename(name: string): string {
  return name.replace(/[/\\?%*:|"<>]/g, "-").replace(/\s+/g, "_").slice(0, 80) || "archive"
}

type ArchiveHeader = {
  id: number
  schoolYear: string
  classId: number
  className: string
  classFiliere: string | null
  classAnnee: string | null
  classCapacity: number
  archivedAt: Date
  classContextJson: string | null
}

type SnapshotRow = {
  studentId: number
  identityEmail: string
  snapshotJson: string
}

function parseSnapshot(json: string): Record<string, unknown> | null {
  try {
    return JSON.parse(json) as Record<string, unknown>
  } catch {
    return null
  }
}

export function buildArchiveExcelBuffer(archive: ArchiveHeader, snapshots: SnapshotRow[]): Buffer {
  const wb = XLSX.utils.book_new()

  const infos = [
    ["Archive — effectif classe"],
    [],
    ["Année scolaire", archive.schoolYear],
    ["Nom de la classe", archive.className],
    ["Filière (archive)", archive.classFiliere ?? ""],
    ["Année / niveau (archive)", archive.classAnnee ?? ""],
    ["Capacité", String(archive.classCapacity)],
    ["ID classe (historique)", String(archive.classId)],
    ["Archivé le", archive.archivedAt.toISOString()],
    ["Nombre d'élèves", String(snapshots.length)],
  ]
  const wsInfos = XLSX.utils.aoa_to_sheet(infos)
  XLSX.utils.book_append_sheet(wb, wsInfos, "Infos")

  const eleveRows: Record<string, string | number>[] = []
  const noteRows: { email: string; module: string; valeur: string; semestre: string; prof_email: string }[] = []

  for (const snap of snapshots) {
    const root = parseSnapshot(snap.snapshotJson)
    if (!root) {
      eleveRows.push({
        id_etudiant: snap.studentId,
        email: snap.identityEmail,
        erreur: "JSON snapshot illisible",
      })
      continue
    }
    const st = (root.student as Record<string, unknown>) || {}
    const par = root.parent as Record<string, unknown> | null | undefined
    const grades = root.grades as Array<Record<string, unknown>> | undefined
    const abs = root.classAbsences as unknown[] | undefined
    const gradesStr = Array.isArray(grades)
      ? grades.map((g) => `${String(g.moduleName ?? "")}: ${String(g.value ?? "")}/20 (S${String(g.semester ?? "")})`).join(" ; ")
      : ""

    const email = String(st.email ?? snap.identityEmail)
    eleveRows.push({
      id_etudiant: Number(st.id ?? snap.studentId),
      email,
      prenom: String(st.firstName ?? ""),
      nom: String(st.lastName ?? ""),
      filiere: String(st.filiere ?? ""),
      annee: String(st.annee ?? ""),
      statut_financier: String(st.financialStatus ?? ""),
      blocage_connexion: String(st.isLoginBlocked ?? ""),
      parent_email: par && typeof par.email === "string" ? par.email : "",
      parent_nom:
        par && (par.firstName != null || par.lastName != null)
          ? `${String(par.firstName ?? "")} ${String(par.lastName ?? "")}`.trim()
          : "",
      notes_resume: gradesStr,
      nb_absences: Array.isArray(abs) ? abs.length : 0,
    })

    if (Array.isArray(grades)) {
      for (const g of grades) {
        const prof = g.professor as Record<string, unknown> | null | undefined
        noteRows.push({
          email,
          module: String(g.moduleName ?? ""),
          valeur: String(g.value ?? ""),
          semestre: String(g.semester ?? ""),
          prof_email: prof && typeof prof.email === "string" ? prof.email : "",
        })
      }
    }
  }

  const wsEleves = XLSX.utils.json_to_sheet(eleveRows.length ? eleveRows : [{ message: "Aucun élève" }])
  XLSX.utils.book_append_sheet(wb, wsEleves, "Élèves")

  if (noteRows.length > 0) {
    const wsNotes = XLSX.utils.json_to_sheet(noteRows)
    XLSX.utils.book_append_sheet(wb, wsNotes, "Notes")
  }

  if (archive.classContextJson) {
    try {
      const ctx = JSON.parse(archive.classContextJson) as {
        scheduleSlots?: Array<Record<string, unknown>>
        moduleGradeConfigs?: Array<Record<string, unknown>>
      }
      const slots = ctx.scheduleSlots
      if (Array.isArray(slots) && slots.length > 0) {
        const flat = slots.map((s) => ({
          jour_index: String(s.dayOfWeek ?? ""),
          debut: String(s.startTime ?? ""),
          fin: String(s.endTime ?? ""),
          matiere: String(s.subject ?? ""),
          salle: String(s.room ?? ""),
        }))
        XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(flat), "EDT")
      }
      const mgc = ctx.moduleGradeConfigs
      if (Array.isArray(mgc) && mgc.length > 0) {
        const cfg = mgc.map((m) => ({
          prof_id: String(m.professorId ?? ""),
          module: String(m.moduleName ?? ""),
          nb_notes: String(m.numGrades ?? ""),
        }))
        XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(cfg), "Config_notes")
      }
    } catch {
      // ignore invalid class context JSON
    }
  }

  return XLSX.write(wb, { type: "buffer", bookType: "xlsx" }) as Buffer
}
