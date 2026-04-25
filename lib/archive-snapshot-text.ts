/**
 * Texte lisible pour affichage détail archive et export Excel (sans colonnes JSON brutes).
 */

export function str(v: unknown): string {
  if (v === null || v === undefined) return ""
  if (typeof v === "object") return JSON.stringify(v)
  return String(v)
}

export function slotLabel(slot: unknown): string {
  if (!slot || typeof slot !== "object") return ""
  const s = slot as Record<string, unknown>
  const days = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi"]
  const d = typeof s.dayOfWeek === "number" ? days[s.dayOfWeek] ?? String(s.dayOfWeek) : str(s.dayOfWeek)
  return `${d} ${str(s.startTime)}–${str(s.endTime)} · ${str(s.subject)}${s.room ? ` · salle ${str(s.room)}` : ""}`
}

export function formatNotesBlock(grades: unknown[] | undefined): string {
  if (!grades?.length) return ""
  return grades
    .map((g) => {
      const row = g as Record<string, unknown>
      const p = row.professor as Record<string, unknown> | undefined
      const prof = p ? `${str(p.firstName)} ${str(p.lastName)} (${str(p.email)})`.trim() : "—"
      return `Semestre ${str(row.semester)} · ${str(row.moduleName)} · contrôle n°${str(row.gradeIndex)} : ${str(row.value)}/20 · prof : ${prof} · validée le : ${str(row.validatedAt)}`
    })
    .join("\n---\n")
}

export function formatAbsencesBlock(rows: unknown[] | undefined): string {
  if (!rows?.length) return ""
  return rows
    .map((a) => {
      const row = a as Record<string, unknown>
      const j = row.justified === true ? "justifiée" : row.justified === false ? "non justifiée" : "non renseigné"
      return `${str(row.date)} · ${j} · créneau : ${slotLabel(row.slot)}`
    })
    .join("\n---\n")
}

export function formatTransportBlock(parsed: Record<string, unknown>): string {
  const parts: string[] = []
  const choices = (parsed.transportChoices as unknown[] | undefined) ?? []
  for (const t of choices) {
    const row = t as Record<string, unknown>
    const plan = row.plan as Record<string, unknown> | null | undefined
    const nom = plan ? str(plan.name) : `plan #${str(row.planId)}`
    const detail = plan ? `${str(plan.description)} · ${str(plan.price)} · ${str(plan.zone)}` : ""
    parts.push(`Choix transport (${str(row.schoolYear)}) : ${nom}${detail ? ` — ${detail}` : ""}`)
  }
  const hebs = (parsed.transportHebergementChoices as unknown[] | undefined) ?? []
  for (const h of hebs) {
    const row = h as Record<string, unknown>
    parts.push(
      `Transport/hébergement année ${str(row.schoolYear)} : transport demandé=${str(row.wantsTransport)}, hébergement=${str(row.wantsHebergement)}, adresse=${str(row.address)}, accepté admin=${str(row.transportAccepted)}, groupe=${str(row.transportGroup)}`,
    )
  }
  return parts.join("\n---\n")
}

export function formatDecisionsBlock(rows: unknown[] | undefined): string {
  if (!rows?.length) return ""
  return rows
    .map((d) => {
      const row = d as Record<string, unknown>
      return `Année ${str(row.schoolYear)} : décision=${str(row.decision)}, moyenne=${str(row.average)}, classe cible=${str(row.targetAnnee)}, choix orientation en attente=${str(row.pendingOrientationChoice)}`
    })
    .join("\n---\n")
}

export function formatCantineSubs(rows: unknown[] | undefined): string {
  if (!rows?.length) return ""
  return rows
    .map((c) => `Mois ${str((c as Record<string, unknown>).month)} (inscrit le ${str((c as Record<string, unknown>).createdAt)})`)
    .join(" | ")
}

export function formatCantineResa(rows: unknown[] | undefined): string {
  if (!rows?.length) return ""
  return rows.map((c) => str((c as Record<string, unknown>).mealDate)).join(" | ")
}

export function formatAttestationsBlock(rows: unknown[] | undefined): string {
  if (!rows?.length) return ""
  return rows
    .map((att) => {
      const row = att as Record<string, unknown>
      return `#${str(row.id)} statut=${str(row.status)} créée=${str(row.createdAt)} maj=${str(row.updatedAt)}`
    })
    .join("\n---\n")
}

/** Préféreges / options : texte structuré, pas de JSON. */
export function formatPreferencesText(prefs: unknown): string {
  if (prefs == null) return "—"
  if (typeof prefs === "string" || typeof prefs === "number" || typeof prefs === "boolean") {
    return String(prefs)
  }
  if (Array.isArray(prefs)) {
    if (!prefs.length) return "—"
    return prefs.map((x, i) => `${i + 1}. ${formatLeaf(x)}`).join("\n")
  }
  if (typeof prefs === "object") {
    const o = prefs as Record<string, unknown>
    const keys = Object.keys(o)
    if (!keys.length) return "—"
    return keys
      .map((k) => {
        const v = o[k]
        if (v != null && typeof v === "object" && !Array.isArray(v)) {
          const inner = Object.entries(v as Record<string, unknown>)
            .map(([ik, iv]) => `    ${ik} : ${formatLeaf(iv)}`)
            .join("\n")
          return `${k} :\n${inner}`
        }
        return `${k} : ${formatLeaf(v)}`
      })
      .join("\n")
  }
  return "—"
}

function formatLeaf(v: unknown): string {
  if (v == null) return "—"
  if (typeof v === "object") {
    if (Array.isArray(v)) return v.map(formatLeaf).join(", ")
    return Object.entries(v as Record<string, unknown>)
      .map(([k, x]) => `${k}=${formatLeaf(x)}`)
      .join(" ; ")
  }
  return String(v)
}

/** Contexte classe (EDT + modules) depuis la chaîne JSON stockée. */
export function formatClassContextText(classContextJson: string | null): string {
  if (!classContextJson?.trim()) return "—"
  let o: unknown
  try {
    o = JSON.parse(classContextJson)
  } catch {
    return "Contexte classe : données illisibles (format invalide)."
  }
  if (!o || typeof o !== "object") return "—"
  const rec = o as Record<string, unknown>
  const lines: string[] = []
  const slots = (rec.scheduleSlots as unknown[] | undefined) ?? []
  if (slots.length) {
    lines.push("Emploi du temps (créneaux)")
    for (const s of slots) {
      const line = slotLabel(s)
      if (line) lines.push(`• ${line}`)
    }
  }
  const mods = (rec.moduleGradeConfigs as unknown[] | undefined) ?? []
  if (mods.length) {
    if (lines.length) lines.push("")
    lines.push("Modules — barème des contrôles")
    for (const m of mods) {
      const row = m as Record<string, unknown>
      lines.push(
        `• ${str(row.moduleName)} : ${str(row.numGrades)} note(s) — prof. id ${str(row.professorId)} — enregistré le ${str(row.createdAt)}`,
      )
    }
  }
  return lines.length ? lines.join("\n") : "—"
}

/** Même logique quand le contexte est déjà un objet (API / UI). */
export function formatClassContextValue(ctx: unknown): string {
  if (ctx == null) return "—"
  if (typeof ctx === "string") return formatClassContextText(ctx)
  try {
    return formatClassContextText(JSON.stringify(ctx))
  } catch {
    return "—"
  }
}
