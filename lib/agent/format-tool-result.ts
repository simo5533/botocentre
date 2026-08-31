/** Messages utilisateur après exécution d’un outil agent. */
import { formatDownloadLinksForUser, type DownloadLinkItem } from "./download-links"
import { downloadLinksIntro } from "./download-links-i18n"
import type { AgentLocale } from "./types"

function toAgentLocale(locale: string): AgentLocale {
  if (locale.startsWith("ar")) return "ar"
  if (locale === "darija") return "darija"
  if (locale.startsWith("en")) return "en"
  return "fr"
}

export function formatToolResultForUser(toolName: string, result: unknown, locale: string): string {
  const data = (result || {}) as Record<string, unknown>
  if (toolName === "getAdminStatsSummary" || toolName === "admin_get_dashboard_summary") {
    return locale.startsWith("ar") || locale === "darija"
      ? `ملخص: ${data.totalStudents} تلميذ، ${data.pendingEnrollments ?? data.pendingEnrollmentRequests} طلب تسجيل، ${data.pendingAttestations} شهادة قيد المعالجة.`
      : `Résumé : ${data.totalStudents} élève(s), ${data.pendingEnrollments ?? data.pendingEnrollmentRequests} inscription(s) en attente, ${data.pendingAttestations} attestation(s) en cours.`
  }
  if (toolName === "listUnpaidStudents" || toolName === "admin_get_unpaid_students") {
    const students = (data.students as Array<{ name: string; annee?: string; className?: string | null }>) || []
    const lines = students.slice(0, 12).map((s) => `• ${s.name}${s.className || s.annee ? ` — ${s.className || s.annee}` : ""}`)
    return `Élèves sans paiement (${data.yearMonth}) — ${data.count} :\n${lines.join("\n") || "Aucun."}`
  }
  if (toolName === "listPendingEnrollments" || toolName === "admin_list_registration_requests") {
    if (data.counts) {
      const counts = data.counts as Record<string, number>
      return `Demandes — En attente : ${counts.PENDING}, Acceptées : ${counts.APPROVED}, Refusées : ${counts.REJECTED}.`
    }
    const items = (data.items as Array<{ id: number; firstName: string; lastName: string }>) || []
    return `Demandes en attente (${items.length}) :\n${items.map((i) => `• #${i.id} ${i.firstName} ${i.lastName}`).join("\n") || "Aucune."}`
  }
  if (toolName === "listStudents" || toolName === "admin_list_students") {
    const items =
      (data.items as Array<{ firstName: string; lastName: string; email: string }>) ||
      (data.students as Array<{ name: string; email: string }>) ||
      []
    const lines = items.map((s) =>
      "name" in s && s.name
        ? `• ${s.name} <${s.email}>`
        : `• ${(s as { firstName: string }).firstName} ${(s as { lastName: string }).lastName} <${s.email}>`,
    )
    return `Élèves (${data.count ?? data.total ?? items.length}) :\n${lines.join("\n") || "Aucun résultat."}`
  }
  if (toolName === "createStudent") {
    const student = data.student as {
      id?: number
      firstName?: string
      lastName?: string
      email?: string
      annee?: string
    }
    const pwd = data.temporaryPassword as string | undefined
    return [
      `L’élève ${student?.firstName} ${student?.lastName} a été créé avec succès.`,
      `Identifiant : ${student?.id}`,
      `E-mail : ${student?.email}`,
      student?.annee ? `Classe scolaire : ${student.annee}` : null,
      pwd ? `Mot de passe temporaire : ${pwd}` : null,
    ]
      .filter(Boolean)
      .join("\n")
  }
  if (toolName === "createPersonnel") {
    const p = data.personnel as {
      id?: number
      firstName?: string
      lastName?: string
      email?: string
      role?: string
    }
    const pwd = data.temporaryPassword as string | undefined
    return [
      `Personnel créé : ${p?.firstName} ${p?.lastName}.`,
      `Identifiant : ${p?.id}`,
      `E-mail : ${p?.email}`,
      p?.role ? `Rôle : ${p.role}` : null,
      pwd ? `Mot de passe temporaire : ${pwd}` : null,
    ]
      .filter(Boolean)
      .join("\n")
  }
  if (toolName === "listClasses") {
    const items =
      (data.items as Array<{
        id?: number
        name?: string
        filiere?: string | null
        annee?: string | null
        studentCount?: number
        capacity?: number
      }>) || []
    const lines = items.slice(0, 40).map((c) => {
      const where = [c.filiere, c.annee].filter(Boolean).join(" · ")
      const fill =
        c.studentCount != null && c.capacity != null ? ` (${c.studentCount}/${c.capacity})` : ""
      return `• #${c.id} ${c.name ?? "—"}${where ? ` — ${where}` : ""}${fill}`
    })
    return `Classes (${items.length}) :\n${lines.join("\n") || "Aucune."}`
  }
  if (toolName === "createClass") {
    if (typeof data.message === "string" && data.message) return data.message
    const c = data.classe as { id?: number; name?: string; filiere?: string; annee?: string }
    return `Classe « ${c?.name} » créée (#${c?.id}) — ${c?.filiere ?? ""} ${c?.annee ?? ""}`.trim()
  }
  if (toolName === "createAbsence") {
    const who = typeof data.studentName === "string" ? data.studentName : "l’élève"
    if (typeof data.message === "string" && data.message) return data.message
    const abs = data.absence as { id?: number; date?: string } | undefined
    return `Absence enregistrée pour ${who}${abs?.date ? ` le ${abs.date}` : ""}. Référence : ${abs?.id ?? "—"}.`
  }
  if (toolName === "recordPayment") {
    const entry = data.entry as { id?: number; studentId?: number; yearMonth?: string; amount?: number }
    const who = typeof data.studentName === "string" ? data.studentName : `élève #${entry?.studentId}`
    return `Paiement enregistré : ${entry?.amount} MAD pour ${who} (${entry?.yearMonth}). Référence : ${entry?.id}.`
  }
  if (
    toolName === "getDownloadLinks" ||
    toolName === "professor_get_download_links" ||
    toolName === "student_get_download_links" ||
    toolName === "parent_get_download_links"
  ) {
    const links = data.links as DownloadLinkItem[] | undefined
    if (
      typeof data.message === "string" &&
      data.message &&
      (data.message.includes("](") || /https?:\/\//i.test(data.message))
    ) {
      return data.message
    }
    if (Array.isArray(links) && links.length > 0) {
      const loc = toAgentLocale(locale)
      const hasAvailable = links.some((l) => l.available)
      return formatDownloadLinksForUser(links, downloadLinksIntro(loc, hasAvailable), null, loc)
    }
    if (typeof data.message === "string" && data.message) return data.message
  }
  if (toolName === "professor_get_today_schedule") {
    const slots = (data.slots as Array<{ className: string; module: string; startTime: string; endTime: string }>) || []
    return `Emploi du temps aujourd’hui (${data.date}) :\n${slots.map((s) => `• ${s.startTime}–${s.endTime} — ${s.className} (${s.module})`).join("\n") || "Aucun cours aujourd’hui."}`
  }
  if (toolName === "professor_list_own_classes") {
    const classes = (data.classes as Array<{ name: string; modules: string[] }>) || []
    return `Vos classes (${data.count}) :\n${classes.map((c) => `• ${c.name} — ${c.modules.join(", ") || "modules n/d"}`).join("\n") || "Aucune classe."}`
  }
  if (toolName === "professor_get_own_class_students") {
    const students =
      (data.students as Array<{ name: string; email: string; className?: string | null }>) || []
    const lines = students.map((s) => `• ${s.name} <${s.email}>${s.className ? ` — ${s.className}` : ""}`)
    return `Élèves (${data.count ?? students.length}) :\n${lines.join("\n") || "Aucun."}`
  }
  if (toolName === "professor_list_own_class_absences") {
    const abs =
      (data.absences as Array<{ date: string; studentName: string; className?: string | null }>) || []
    const lines = abs.map((a) => `• ${a.date} — ${a.studentName}${a.className ? ` (${a.className})` : ""}`)
    return `Absences (${data.count ?? abs.length}) :\n${lines.join("\n") || "Aucune."}`
  }
  if (
    toolName === "professor_create_absence" ||
    toolName === "professor_record_grade" ||
    toolName === "professor_fill_random_grades" ||
    toolName === "fillRandomGrades"
  ) {
    if (typeof data.message === "string" && data.message) return data.message
  }
  if (toolName === "generateClassSchedule") {
    if (typeof data.message === "string" && data.message) return data.message
  }
  if (typeof data.message === "string" && data.message) return data.message
  return typeof result === "string" ? result : JSON.stringify(result, null, 2).slice(0, 1200)
}
