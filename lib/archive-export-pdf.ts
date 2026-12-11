import { PDFDocument, type PDFFont, type PDFPage, rgb, StandardFonts } from "pdf-lib"

type PageResume = { page: PDFPage; y: number }

const PAGE_W = 595.28
const PAGE_H = 841.89
const MARGIN = 48
const CONTENT_W = PAGE_W - MARGIN * 2
/** Réserve le bas de page (pied de page institutionnel). */
const FOOTER_H = 44
const Y_START = 778
const Y_MIN = FOOTER_H + 52

/** Typographie « rapport » (A4, Helvetica). */
const PDF_TYPO = {
  coverTitle: 26,
  coverLead: 13,
  coverMeta: 11.5,
  coverFootnote: 10.5,
  studentDocLabel: 13,
  studentName: 21,
  studentSub: 12,
  sectionTitle: 13,
  body: 11,
  continuation: 11.5,
  errorTitle: 17,
} as const

const BODY_COLOR = rgb(0.12, 0.12, 0.12)
const MUTED_COLOR = rgb(0.38, 0.38, 0.42)
const BANNER_BG = rgb(0.93, 0.95, 0.98)
const FOOTER_BAND = rgb(0.97, 0.98, 0.995)
const FOOTER_RULE = rgb(0.82, 0.86, 0.92)

type ArchiveTextBlock = {
  bold?: boolean
  size?: number
  text: string
  /** Bandeau de section (barre latérale + fond léger). */
  section?: boolean
}

function lineHeightFor(size: number): number {
  return Math.max(15, Math.round(size * 1.42))
}

type ArchiveHeader = {
  id: number
  schoolYear: string
  classId: number
  className: string
  classFiliere: string | null
  classAnnee: string | null
  classCapacity: number
  archivedAt: string
  classContextJson: string | null
}

export type ArchiveSnapshotRow = {
  studentId: number
  identityEmail: string
  snapshotJson: string
}

function str(v: unknown): string {
  if (v === null || v === undefined) return ""
  if (typeof v === "object") return ""
  return String(v)
}

/** Nombres / booléens issus du JSON (évite champs vides si valeur non-string). */
function scalarStr(v: unknown): string {
  if (v == null) return ""
  if (typeof v === "number" && Number.isFinite(v)) return String(v)
  if (typeof v === "boolean") return v ? "oui" : "non"
  if (typeof v === "string") return v
  if (typeof v === "object") {
    const o = v as { toString?: () => string }
    if (typeof o.toString === "function") {
      const t = o.toString()
      if (t && t !== "[object Object]") return t
    }
  }
  return ""
}

/**
 * Texte compatible WinAnsi / Helvetica (pdf-lib) : tirets « typographiques », puces, etc.
 * remplacés — sinon drawText lève une erreur.
 */
function pdfSafeText(input: string): string {
  let s = input
    .replace(/\r\n/g, "\n")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "")
    .replace(/\u2019/g, "'")
    .replace(/\u2018/g, "'")
    .replace(/\u201C/g, '"')
    .replace(/\u201D/g, '"')
    .replace(/\u2022/g, "*") // puce
    .replace(/\u2014/g, "-") // tiret cadratin
    .replace(/\u2013/g, "-") // tiret demi-cadratin
    .replace(/\u2212/g, "-") // moins unicode
    .replace(/\u0153/g, "oe")
    .replace(/\u0152/g, "OE")
  // derniers caractères hors Latin-1 (PDF standard)
  s = s.replace(/[^\n\t\x20-\x7E\xA0-\xFF]/g, "?")
  return s
}

function boolFr(v: unknown): string {
  if (v === true) return "Oui"
  if (v === false) return "Non"
  return "-" // ASCII, pas tiret cadratin (illisible dans Helvetica)
}

function formatDateFr(iso: string): string {
  const d = new Date(iso)
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleString("fr-FR", { dateStyle: "long", timeStyle: "short" })
}

function summarizeClassContext(json: string | null): string {
  if (!json?.trim()) return "Aucun contexte de groupe (emploi du temps / modules) enregistré dans cette archive."
  try {
    const o = JSON.parse(json) as { scheduleSlots?: unknown[]; moduleGradeConfigs?: unknown[] }
    const n = Array.isArray(o.scheduleSlots) ? o.scheduleSlots.length : 0
    const m = Array.isArray(o.moduleGradeConfigs) ? o.moduleGradeConfigs.length : 0
    return `Emploi du temps : ${n} créneau(x). Configurations de contrôles par module : ${m}.`
  } catch {
    return "Contexte de groupe présent mais non interprétable."
  }
}

function slotLabel(slot: unknown): string {
  if (!slot || typeof slot !== "object") return ""
  const s = slot as Record<string, unknown>
  const days = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi"]
  const d = typeof s.dayOfWeek === "number" ? days[s.dayOfWeek] ?? String(s.dayOfWeek) : str(s.dayOfWeek)
  return `${d} ${str(s.startTime)}-${str(s.endTime)} - ${str(s.subject)}${s.room ? ` - salle ${str(s.room)}` : ""}`
}

function formatNotesText(grades: unknown[] | undefined): string {
  if (!grades?.length) return "Aucune note dans l'archive."
  return grades
    .map((g) => {
      const row = g as Record<string, unknown>
      const p = row.professor as Record<string, unknown> | undefined
      const prof = p ? `${str(p.firstName)} ${str(p.lastName)} (${str(p.email)})`.trim() : "non renseigné"
      return `* Semestre ${str(row.semester)}, module "${str(row.moduleName)}", contrôle no ${str(row.gradeIndex)} : ${scalarStr(row.value)}/20. Professeur : ${prof}. Validée le : ${scalarStr(row.validatedAt) || "-"}.`
    })
    .join("\n")
}

function formatAbsencesText(rows: unknown[] | undefined): string {
  if (!rows?.length) return "Aucune absence dans l'archive."
  return rows
    .map((a) => {
      const row = a as Record<string, unknown>
      const j = row.justified === true ? "justifiée" : row.justified === false ? "non justifiée" : "non renseigné"
      return `* Le ${str(row.date)} : absence ${j}. Créneau : ${slotLabel(row.slot) || "-"}.`
    })
    .join("\n")
}

function formatTransportText(parsed: Record<string, unknown>): string {
  const parts: string[] = []
  const choices = (parsed.transportChoices as unknown[] | undefined) ?? []
  for (const t of choices) {
    const row = t as Record<string, unknown>
    const plan = row.plan as Record<string, unknown> | null | undefined
    const nom = plan ? str(plan.name) : `plan no ${str(row.planId)}`
    const detail = plan ? `Description : ${str(plan.description)}. Tarif : ${str(plan.price)}. Zone : ${str(plan.zone)}.` : ""
    parts.push(`* Année ${str(row.schoolYear)} - choix transport : ${nom}. ${detail}`.trim())
  }
  const hebs = (parsed.transportHebergementChoices as unknown[] | undefined) ?? []
  for (const h of hebs) {
    const row = h as Record<string, unknown>
    parts.push(
      `* Année ${str(row.schoolYear)} - transport demandé : ${boolFr(row.wantsTransport)}, hébergement demandé : ${boolFr(row.wantsHebergement)}, adresse : ${str(row.address) || "-"}, acceptation administrative : ${boolFr(row.transportAccepted)}, groupe : ${str(row.transportGroup) || "-"}.`,
    )
  }
  if (parts.length === 0) return "Aucun choix transport / hébergement dans l'archive."
  return parts.join("\n")
}

function formatDecisionsText(rows: unknown[] | undefined): string {
  if (!rows?.length) return "Aucune décision de fin d'année dans l'archive."
  return rows
    .map((d) => {
      const row = d as Record<string, unknown>
      return `* Année ${str(row.schoolYear)} : décision ${str(row.decision)}. Moyenne : ${scalarStr(row.average)}. Année cible : ${str(row.targetAnnee) || "-"}. Choix d'orientation en attente : ${boolFr(row.pendingOrientationChoice)}.`
    })
    .join("\n")
}

function formatCantineText(subs: unknown[] | undefined, resa: unknown[] | undefined): string {
  const lines: string[] = []
  if (subs?.length) {
    lines.push(
      "Abonnements :",
      ...subs.map(
        (c) =>
          `  - Mois ${str((c as Record<string, unknown>).month)}, enregistré le ${formatDateFr(String((c as Record<string, unknown>).createdAt))}.`,
      ),
    )
  }
  if (resa?.length) {
    lines.push(
      "Réservations de repas (dates) :",
      ...resa.map((r) => `  - ${formatDateFr(String((r as Record<string, unknown>).mealDate))}.`),
    )
  }
  if (lines.length === 0) return "Aucune donnée cantine dans l'archive."
  return lines.join("\n")
}

function formatAttestationsText(rows: unknown[] | undefined): string {
  if (!rows?.length) return "Aucune attestation dans l'archive."
  return rows
    .map((att) => {
      const row = att as Record<string, unknown>
      return `* Demande no ${str(row.id)}, statut "${str(row.status)}", créée le ${formatDateFr(String(row.createdAt))}, mise à jour le ${formatDateFr(String(row.updatedAt))}.`
    })
    .join("\n")
}

function formatPreferencesText(pref: unknown): string {
  if (pref == null) return "Aucune préférence utilisateur enregistrée."
  if (typeof pref !== "object") return String(pref)
  const p = pref as Record<string, unknown>
  const lines: string[] = [
    `Thème d'affichage : ${str(p.theme)}`,
    `Niveau d'effets visuels : ${str(p.effectsLevel)}`,
    `Réduire les animations : ${boolFr(p.reduceMotion)}`,
    `Fond animé : ${boolFr(p.animatedBackground)}`,
    `Particules : ${boolFr(p.enableParticles)}`,
    `Effet 3D / inclinaison : ${boolFr(p.enable3DTilt)}`,
    `Brillance (shimmer) : ${boolFr(p.enableShimmer)}`,
    `Style glassmorphism : ${boolFr(p.enableGlassmorphism)}`,
  ]
  if (p.accentColor != null && String(p.accentColor).trim() !== "") {
    const ac = String(p.accentColor).trim()
    lines.push(
      ac.startsWith("{") ? "Couleur d'accent : personnalisation enregistrée dans le portail." : `Couleur d'accent : ${ac}`,
    )
  }
  return lines.join("\n")
}

function textWidth(font: PDFFont, text: string, fontSize: number): number {
  try {
    return font.widthOfTextAtSize(text, fontSize)
  } catch {
    return CONTENT_W + 1
  }
}

function wrapToLines(text: string, font: PDFFont, fontSize: number, maxWidth: number): string[] {
  const safe = pdfSafeText(text)
  const lines: string[] = []
  for (const para of safe.split("\n")) {
    if (!para) {
      lines.push("")
      continue
    }
    const words = para.split(/\s+/).filter(Boolean)
    let cur = ""
    const pushCur = () => {
      if (cur) lines.push(cur)
      cur = ""
    }
    for (const word of words) {
      const trial = cur ? `${cur} ${word}` : word
      if (textWidth(font, trial, fontSize) <= maxWidth) {
        cur = trial
        continue
      }
      pushCur()
      if (textWidth(font, word, fontSize) <= maxWidth) {
        cur = word
        continue
      }
      let chunk = ""
      for (const ch of word) {
        const next = chunk + ch
        if (textWidth(font, next, fontSize) <= maxWidth) chunk = next
        else {
          if (chunk) lines.push(chunk)
          chunk = ch
        }
      }
      cur = chunk
    }
    pushCur()
  }
  return lines
}

type DrawTextOpts = { x: number; y: number; size: number; font: PDFFont; color: ReturnType<typeof rgb> }

function safeDrawText(page: PDFPage, raw: string, opts: DrawTextOpts): void {
  const text = pdfSafeText(raw)
  try {
    page.drawText(text, opts)
  } catch {
    page.drawText(text.replace(/[^\x20-\x7E]/g, "?"), opts)
  }
}

function drawLines(
  page: PDFPage,
  font: PDFFont,
  fontBold: PDFFont,
  primary: ReturnType<typeof rgb>,
  lines: ArchiveTextBlock[],
  startY: number,
  minY: number,
  onNewPage: () => PageResume,
): number {
  let y = startY
  let currentPage = page
  const draw = (t: string, size: number, bold: boolean, sectionBanner: boolean) => {
    const f = bold ? fontBold : font
    const textX = sectionBanner ? MARGIN + 12 : MARGIN
    const maxW = sectionBanner ? CONTENT_W - 14 : CONTENT_W
    const wrapped = wrapToLines(t, f, size, maxW)
    const lh = lineHeightFor(size)
    for (let wi = 0; wi < wrapped.length; wi++) {
      const wline = wrapped[wi]!
      if (y < minY + lh + (sectionBanner && wi === 0 ? 8 : 0)) {
        const r = onNewPage()
        currentPage = r.page
        y = r.y
      }
      if (sectionBanner && bold && wi === 0) {
        const rectH = lh + 10
        const rectBottom = y - 5
        currentPage.drawRectangle({
          x: MARGIN,
          y: rectBottom,
          width: CONTENT_W,
          height: rectH,
          color: BANNER_BG,
        })
        currentPage.drawRectangle({
          x: MARGIN,
          y: rectBottom,
          width: 3.5,
          height: rectH,
          color: primary,
        })
      }
      safeDrawText(currentPage, wline || " ", {
        x: textX,
        y,
        size,
        font: f,
        color: bold ? rgb(0.06, 0.08, 0.12) : BODY_COLOR,
      })
      y -= lh
    }
  }
  for (const block of lines) {
    const sz = block.size ?? PDF_TYPO.body
    const section = Boolean(block.section && block.bold)
    draw(block.text, sz, Boolean(block.bold), section)
    y -= block.bold && sz >= PDF_TYPO.sectionTitle - 0.5 ? 12 : 7
  }
  return y
}

function drawArchivePageFooter(
  p: PDFPage,
  font: PDFFont,
  fontBold: PDFFont,
  primary: ReturnType<typeof rgb>,
  pageIndex1: number,
  pageTotal: number,
  referenceLine: string,
  generatedLabel: string,
): void {
  p.drawRectangle({
    x: 0,
    y: 0,
    width: PAGE_W,
    height: FOOTER_H,
    color: FOOTER_BAND,
  })
  p.drawLine({
    start: { x: 0, y: FOOTER_H },
    end: { x: PAGE_W, y: FOOTER_H },
    thickness: 0.75,
    color: FOOTER_RULE,
  })
  const brand = "BotoSchool"
  safeDrawText(p, brand, {
    x: MARGIN,
    y: 28,
    size: 9,
    font: fontBold,
    color: primary,
  })
  const pageLabel = `Page ${pageIndex1} / ${pageTotal}`
  const pw = font.widthOfTextAtSize(pageLabel, 9)
  safeDrawText(p, pageLabel, {
    x: PAGE_W - MARGIN - pw,
    y: 28,
    size: 9,
    font,
    color: MUTED_COLOR,
  })
  const combined = pdfSafeText(`${referenceLine} | ${generatedLabel}`)
  let meta = combined
  const maxW = PAGE_W - MARGIN * 2
  while (meta.length > 8 && font.widthOfTextAtSize(meta, 7.5) > maxW) {
    meta = `${meta.slice(0, -4)}...`
  }
  safeDrawText(p, meta, {
    x: MARGIN,
    y: 14,
    size: 7.5,
    font,
    color: MUTED_COLOR,
  })
}

/**
 * PDF lisible : page de garde (classe + année) puis **une fiche par élève** (nouvelle page ;
 * pages « suite » si le texte dépasse une page). Aucun bloc JSON brut.
 */
export async function buildClassArchivePdfBytes(params: {
  archive: ArchiveHeader
  snapshots: ArchiveSnapshotRow[]
}): Promise<Uint8Array> {
  const { archive, snapshots } = params
  const doc = await PDFDocument.create()
  const helvetica = await doc.embedFont(StandardFonts.Helvetica)
  const helveticaBold = await doc.embedFont(StandardFonts.HelveticaBold)
  const primary = rgb(0.06, 0.25, 0.45)

  let page = doc.addPage([PAGE_W, PAGE_H])
  let y = Y_START

  const drawTopAccent = (p: PDFPage) => {
    p.drawRectangle({
      x: 0,
      y: PAGE_H - 6,
      width: PAGE_W,
      height: 6,
      color: primary,
    })
    p.drawRectangle({
      x: 0,
      y: PAGE_H - 9,
      width: PAGE_W,
      height: 3,
      color: rgb(0.72, 0.82, 0.93),
    })
    safeDrawText(p, "BotoSchool - Archive d'effectif", {
      x: MARGIN,
      y: PAGE_H - 28,
      size: 8.5,
      font: helveticaBold,
      color: MUTED_COLOR,
    })
  }

  const newPage = (): PageResume => {
    const p = doc.addPage([PAGE_W, PAGE_H])
    page = p
    drawTopAccent(p)
    return { page: p, y: Y_START }
  }

  drawTopAccent(page)

  const flush = (blocks: ArchiveTextBlock[]) => {
    y = drawLines(page, helvetica, helveticaBold, primary, blocks, y, Y_MIN, newPage)
  }

  safeDrawText(page, "ARCHIVE D'EFFECTIF", {
    x: MARGIN,
    y,
    size: PDF_TYPO.coverTitle,
    font: helveticaBold,
    color: primary,
  })
  y -= lineHeightFor(PDF_TYPO.coverTitle) + 10
  safeDrawText(page, "Document administratif confidentiel", {
    x: MARGIN,
    y,
    size: 9,
    font: helveticaBold,
    color: rgb(0.45, 0.48, 0.52),
  })
  y -= lineHeightFor(9) + 14

  page.drawLine({
    start: { x: MARGIN, y: y + 8 },
    end: { x: PAGE_W - MARGIN, y: y + 8 },
    thickness: 1.2,
    color: rgb(0.82, 0.86, 0.9),
  })
  y -= 14

  flush([
    { text: `Groupe : ${archive.className}`, size: PDF_TYPO.coverLead, bold: true },
    {
      text: `Filière : ${archive.classFiliere ?? "—"} · Niveau (année) : ${archive.classAnnee ?? "—"} · Capacité : ${archive.classCapacity}`,
      size: PDF_TYPO.coverMeta,
    },
    { text: `Année scolaire archivée : ${archive.schoolYear}`, size: PDF_TYPO.coverMeta },
    { text: `Identifiant archive : ${archive.id} · Identifiant de groupe (à l'époque) : ${archive.classId}`, size: PDF_TYPO.coverMeta },
    { text: `Date d'archivage : ${formatDateFr(archive.archivedAt)}`, size: PDF_TYPO.coverMeta },
    { text: `Nombre d'élèves : ${snapshots.length}`, size: PDF_TYPO.coverMeta },
    { text: summarizeClassContext(archive.classContextJson), size: PDF_TYPO.coverMeta },
    {
      text: "Les pages suivantes reprennent, pour chaque élève, les informations figées au moment de l'archivage (identité, scolarité, notes, absences, etc.), sous forme de texte lisible.",
      size: PDF_TYPO.coverFootnote,
    },
  ])

  const sorted = [...snapshots].sort((a, b) => a.identityEmail.localeCompare(b.identityEmail, "fr"))

  for (const snap of sorted) {
    page = doc.addPage([PAGE_W, PAGE_H])
    drawTopAccent(page)
    y = Y_START

    let parsed: Record<string, unknown>
    try {
      parsed = JSON.parse(snap.snapshotJson) as Record<string, unknown>
    } catch {
      safeDrawText(page, "Fiche élève - erreur de lecture", {
        x: MARGIN,
        y,
        size: PDF_TYPO.errorTitle,
        font: helveticaBold,
        color: rgb(0.6, 0.1, 0.1),
      })
      y -= lineHeightFor(PDF_TYPO.errorTitle) + 12
      flush([
        { text: `Identifiant élève : ${snap.studentId}`, size: PDF_TYPO.coverMeta },
        { text: `Courriel (identité archivée) : ${snap.identityEmail}`, size: PDF_TYPO.coverMeta },
        { text: "Les données archivées n'ont pas pu être interprétées pour ce dossier.", size: PDF_TYPO.sectionTitle, bold: true },
      ])
      continue
    }

    const st = (parsed.student ?? {}) as Record<string, unknown>
    const par = parsed.parent as Record<string, unknown> | null | undefined
    const prenom = str(st.firstName)
    const nom = str(st.lastName)
    const titreEleve = `${prenom} ${nom}`.trim() || snap.identityEmail

    safeDrawText(page, "Fiche élève (archive)", {
      x: MARGIN,
      y,
      size: PDF_TYPO.studentDocLabel,
      font: helveticaBold,
      color: primary,
    })
    y -= lineHeightFor(PDF_TYPO.studentDocLabel) + 4
    safeDrawText(page, titreEleve, {
      x: MARGIN,
      y,
      size: PDF_TYPO.studentName,
      font: helveticaBold,
      color: rgb(0.06, 0.06, 0.08),
    })
    y -= lineHeightFor(PDF_TYPO.studentName) + 2
    safeDrawText(page, `${archive.className} — ${archive.schoolYear}`, {
      x: MARGIN,
      y,
      size: PDF_TYPO.studentSub,
      font: helvetica,
      color: MUTED_COLOR,
    })
    y -= lineHeightFor(PDF_TYPO.studentSub) + 10
    page.drawLine({
      start: { x: MARGIN, y: y + 4 },
      end: { x: PAGE_W - MARGIN, y: y + 4 },
      thickness: 0.85,
      color: rgb(0.78, 0.82, 0.88),
    })
    y -= 16

    const continuationHeader = `${archive.className} - ${titreEleve} - (suite)`

    const onStudentContinuation = (): PageResume => {
      const p = doc.addPage([PAGE_W, PAGE_H])
      page = p
      drawTopAccent(p)
      let yy = Y_START
      safeDrawText(p, continuationHeader, {
        x: MARGIN,
        y: yy,
        size: PDF_TYPO.continuation,
        font: helveticaBold,
        color: primary,
      })
      yy -= lineHeightFor(PDF_TYPO.continuation) + 14
      return { page: p, y: yy }
    }

    const flushStudent = (blocks: ArchiveTextBlock[]) => {
      y = drawLines(page, helvetica, helveticaBold, primary, blocks, y, Y_MIN, onStudentContinuation)
    }

    flushStudent([
      { text: "Identité et scolarité", size: PDF_TYPO.sectionTitle, bold: true, section: true },
      {
        text: [
          `Courriel : ${snap.identityEmail}`,
          `Identifiant élève : ${str(st.id)}`,
          `Filière : ${str(st.filiere) || "—"}`,
          `Niveau : ${str(st.annee) || "—"}`,
          `Année dans le snapshot : ${str(parsed.schoolYear)}`,
          `Compte créé le : ${formatDateFr(String(st.createdAt))}`,
          `Dernière mise à jour compte : ${formatDateFr(String(st.updatedAt))}`,
          `Double authentification (2FA) : ${boolFr(st.twoFactorEnabled)}`,
          `Statut financier : ${str(st.financialStatus) || "—"}`,
          `Connexion bloquée : ${boolFr(st.isLoginBlocked)}`,
          st.loginBlockedMessage ? `Message de blocage : ${str(st.loginBlockedMessage)}` : "",
        ]
          .filter(Boolean)
          .join("\n"),
      },
    ])

    flushStudent([
      { text: "Parent ou tuteur", size: PDF_TYPO.sectionTitle, bold: true, section: true },
      {
        text: par
          ? [
              `Courriel : ${str(par.email)}`,
              `Nom : ${str(par.firstName)} ${str(par.lastName)}`.trim(),
              `Identifiant : ${str(par.id)}`,
            ].join("\n")
          : "Aucun parent associé dans l'archive.",
      },
    ])

    flushStudent([
      { text: "Notes et contrôles", size: PDF_TYPO.sectionTitle, bold: true, section: true },
      { text: formatNotesText(parsed.grades as unknown[] | undefined) },
    ])

    flushStudent([
      { text: "Absences", size: PDF_TYPO.sectionTitle, bold: true, section: true },
      { text: formatAbsencesText(parsed.classAbsences as unknown[] | undefined) },
    ])

    flushStudent([
      { text: "Transport et hébergement", size: PDF_TYPO.sectionTitle, bold: true, section: true },
      { text: formatTransportText(parsed) },
    ])

    flushStudent([
      { text: "Décisions de fin d'année", size: PDF_TYPO.sectionTitle, bold: true, section: true },
      { text: formatDecisionsText(parsed.yearDecisions as unknown[] | undefined) },
    ])

    flushStudent([
      { text: "Cantine", size: PDF_TYPO.sectionTitle, bold: true, section: true },
      {
        text: formatCantineText(
          parsed.canteenSubscriptions as unknown[] | undefined,
          parsed.canteenReservations as unknown[] | undefined,
        ),
      },
    ])

    flushStudent([
      { text: "Attestations", size: PDF_TYPO.sectionTitle, bold: true, section: true },
      { text: formatAttestationsText(parsed.attestations as unknown[] | undefined) },
    ])

    flushStudent([
      { text: "Préférences du portail (affichage)", size: PDF_TYPO.sectionTitle, bold: true, section: true },
      { text: formatPreferencesText(parsed.preferences) },
    ])
  }

  const pages = doc.getPages()
  const refLine = `Archive d'effectif | ${archive.className} | ${archive.schoolYear} | Ref. ${archive.id}`
  const generatedLabel = `Généré le ${new Date().toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" })}`
  const total = pages.length
  for (let i = 0; i < total; i++) {
    drawArchivePageFooter(pages[i]!, helvetica, helveticaBold, primary, i + 1, total, refLine, generatedLabel)
  }

  return doc.save()
}

export function safeArchivePdfFilename(className: string, schoolYear: string): string {
  const base = `${className}_${schoolYear}`.replace(/[/\\:*?"<>|]/g, "-").replace(/\s+/g, "_")
  return `archive_${base}.pdf`
}
