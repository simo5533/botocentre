import { z } from "zod"
import { toAbsoluteAppUrl } from "@/lib/app-base-url"
import { classesForDownloadLinks, extractExplicitClassIdFromQuery } from "@/lib/agent/resolve-classes-for-query"
import { autoGenerateClassSchedule, isAutoGenerateScheduleFailure, type AutoGenerateScheduleSuccess } from "@/lib/schedule-auto-generate"
import { AGENT_PERMISSIONS } from "../permission-engine"
import { registerTool } from "../tool-registry"
import type { AgentContext, AgentToolDefinition } from "../types"

const DAYS = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi"] as const

const generateClassScheduleSchema = z
  .object({
    classId: z.coerce.number().int().positive().optional(),
    queryHint: z.string().max(500).optional(),
  })
  .strict()

export function formatGeneratedScheduleMessage(
  result: AutoGenerateScheduleSuccess,
  baseUrl?: string | null,
): string {
  const viewUrl = toAbsoluteAppUrl(`/admin/classes?classId=${result.classId}`, baseUrl)
  const pdfUrl = toAbsoluteAppUrl(`/api/admin/classes/${result.classId}/schedule/export-pdf`, baseUrl)
  const apiUrl = toAbsoluteAppUrl(`/api/admin/classes/${result.classId}/schedule`, baseUrl)

  const lines: string[] = [
    `Emploi du temps généré pour **${result.className}**${result.annee ? ` (${result.annee})` : ""}.`,
    `**${result.created}** créneau(x) créé(s).`,
    "",
    "**Voir les créneaux :**",
    viewUrl,
    "",
    "**PDF emploi du temps :**",
    pdfUrl,
    "",
    "**API (JSON des créneaux) :**",
    apiUrl,
  ]

  if (result.slots.length > 0) {
    lines.push("", "**Créneaux créés :**")
    for (const s of result.slots.slice(0, 20)) {
      const day = DAYS[s.dayOfWeek] ?? `J${s.dayOfWeek + 1}`
      lines.push(
        `• ${day} ${s.startTime}–${s.endTime} — ${s.subject}${s.room ? ` (${s.room})` : ""} — ${s.professorDisplayName}`,
      )
    }
    if (result.slots.length > 20) {
      lines.push(`… et ${result.slots.length - 20} autre(s) créneau(x).`)
    }
  } else {
    lines.push(
      "",
      "Aucun créneau n'a pu être placé. Vérifiez « Modules par année » et les professeurs disponibles.",
    )
  }

  return lines.join("\n")
}

export function registerGenerateScheduleTool(): void {
  const tool: AgentToolDefinition = {
    name: "generateClassSchedule",
    description:
      "Génère automatiquement l'emploi du temps d'une classe (remplace les créneaux existants). Retourne les liens pour voir la grille et télécharger le PDF.",
    allowedRoles: ["ADMIN"],
    requiredPermissions: [AGENT_PERMISSIONS.ADMIN_CLASSES_WRITE],
    riskLevel: 1,
    inputSchema: generateClassScheduleSchema,
    async execute(input, context) {
      const parsed = generateClassScheduleSchema.parse(input)
      const classId =
        parsed.classId ??
        (parsed.queryHint ? extractExplicitClassIdFromQuery(parsed.queryHint) : undefined)
      const classes = await classesForDownloadLinks(parsed.queryHint, classId)
      if (classes.length === 0) {
        if (classId) {
          return { ok: false, message: `Classe #${classId} introuvable.` }
        }
        return {
          ok: false,
          message: "Aucune classe trouvée. Précisez la classe ou l'année (ex. « génère emploi du temps 2ème année collège »).",
        }
      }
      if (classes.length > 1 && !classId) {
        const list = classes.map((c) => `• #${c.id} ${c.name}${c.annee ? ` (${c.annee})` : ""}`).join("\n")
        return {
          ok: false,
          message: `Plusieurs classes correspondent. Précisez laquelle :\n${list}\n\nEx. « génère emploi du temps classe #${classes[0]!.id} ».`,
          candidates: classes,
        }
      }

      const target = classes[0]!
      const result = await autoGenerateClassSchedule(target.id, { adminId: context.userId })
      if (isAutoGenerateScheduleFailure(result)) {
        return { ok: false, message: result.error }
      }

      return {
        ok: true,
        classId: result.classId,
        className: result.className,
        created: result.created,
        slots: result.slots,
        viewPath: `/admin/classes?classId=${result.classId}`,
        pdfPath: `/api/admin/classes/${result.classId}/schedule/export-pdf`,
        apiPath: `/api/admin/classes/${result.classId}/schedule`,
        message: formatGeneratedScheduleMessage(result, context.appOrigin),
      }
    },
  }

  registerTool(tool)
}
