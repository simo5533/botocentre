/**
 * Fiche élève PDF — toutes les infos affichées dans la carte admin.
 */

import { Buffer } from "node:buffer"
import {
  PDFDocument,
  rgb,
  StandardFonts,
  type PDFImage,
  type PDFPage,
  type PDFFont,
} from "pdf-lib"

export type StudentCardPdfInput = {
  firstName: string
  lastName: string
  email: string
  fatherName?: string | null
  motherName?: string | null
  registrationNumber?: string | null
  cin?: string | null
  dateOfBirth?: string | Date | null
  placeOfBirth?: string | null
  phone?: string | null
  address?: string | null
  postalCode?: string | null
  city?: string | null
  tutorFullName?: string | null
  tutorPhone?: string | null
  tutorRelation?: string | null
  filiere: string
  annee: string
  classeName: string | null
  financialStatus: "PAID" | "UNPAID" | string
  isLoginBlocked?: boolean
  absenceCount: number
  absenceUnjustifiedCount?: number
  twoFactorEnabled?: boolean
  createdAt: string
  loginBlockedMessage?: string | null
  photoUrl?: string | null
  parentEmail?: string | null
  parentName?: string | null
}

const PAGE_W = 595
const PAGE_H = 842
const MARGIN = 40
const COL_GAP = 24
const PHOTO_SIZE = 72

function pdfSafeText(input: string): string {
  return input
    .replace(/\u2019/g, "'")
    .replace(/\u2018/g, "'")
    .replace(/\u201C/g, '"')
    .replace(/\u201D/g, '"')
    .replace(/\u2014/g, "-")
    .replace(/\u2013/g, "-")
    .replace(/[^\n\t\x20-\x7E\xA0-\xFF]/g, "?")
}

function dash(v: string | null | undefined): string {
  const t = v?.trim()
  return t ? pdfSafeText(t) : "—"
}

function formatDateFr(value: string | Date | null | undefined): string {
  if (!value) return "—"
  const d = value instanceof Date ? value : new Date(value)
  return Number.isNaN(d.getTime()) ? "—" : d.toLocaleDateString("fr-FR")
}

async function embedStudentPhoto(
  pdfDoc: PDFDocument,
  photoUrl: string | null | undefined
): Promise<PDFImage | null> {
  if (!photoUrl?.trim()) return null

  const url = photoUrl.trim()
  let bytes: Uint8Array
  let mime = ""

  if (url.startsWith("data:")) {
    const m = url.match(/^data:(image\/[\w+]+);base64,([\s\S]+)$/i)
    if (!m) return null
    mime = m[1].toLowerCase()
    bytes = new Uint8Array(Buffer.from(m[2].replace(/\s/g, ""), "base64"))
  } else if (url.startsWith("http://") || url.startsWith("https://")) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(8000) })
      if (!res.ok) return null
      mime = res.headers.get("content-type")?.toLowerCase() ?? ""
      bytes = new Uint8Array(await res.arrayBuffer())
    } catch {
      return null
    }
  } else {
    return null
  }

  try {
    if (mime.includes("png")) return await pdfDoc.embedPng(bytes)
    if (mime.includes("jpeg") || mime.includes("jpg")) return await pdfDoc.embedJpg(bytes)
    try {
      return await pdfDoc.embedPng(bytes)
    } catch {
      return await pdfDoc.embedJpg(bytes)
    }
  } catch {
    return null
  }
}

function wrapText(text: string, maxWidth: number, font: PDFFont, size: number): string[] {
  const words = text.split(/\s+/)
  const lines: string[] = []
  let line = ""
  for (const word of words) {
    const test = line ? `${line} ${word}` : word
    if (font.widthOfTextAtSize(test, size) <= maxWidth) {
      line = test
    } else {
      if (line) lines.push(line)
      line = word
    }
  }
  if (line) lines.push(line)
  return lines.length ? lines : [""]
}

function drawSectionTitle(
  page: PDFPage,
  y: number,
  title: string,
  fontBold: PDFFont
): number {
  page.drawText(pdfSafeText(title), {
    x: MARGIN,
    y,
    size: 11,
    font: fontBold,
    color: rgb(0.15, 0.35, 0.75),
  })
  page.drawLine({
    start: { x: MARGIN, y: y - 6 },
    end: { x: PAGE_W - MARGIN, y: y - 6 },
    thickness: 0.5,
    color: rgb(0.88, 0.9, 0.93),
  })
  return y - 22
}

function drawField(
  page: PDFPage,
  x: number,
  y: number,
  colW: number,
  label: string,
  value: string,
  font: PDFFont,
  fontBold: PDFFont
): number {
  const labelColor = rgb(0.45, 0.48, 0.55)
  const valueColor = rgb(0.12, 0.14, 0.18)
  page.drawText(pdfSafeText(label.toUpperCase()), {
    x,
    y,
    size: 7.5,
    font,
    color: labelColor,
  })
  const lines = wrapText(value, colW, fontBold, 10)
  let cy = y - 11
  for (const line of lines.slice(0, 4)) {
    page.drawText(line, { x, y: cy, size: 10, font: fontBold, color: valueColor })
    cy -= 13
  }
  return cy - 6
}

function drawFieldRow(
  page: PDFPage,
  y: number,
  colW: number,
  left: { label: string; value: string },
  right: { label: string; value: string } | null,
  font: PDFFont,
  fontBold: PDFFont
): number {
  const col1X = MARGIN
  const col2X = MARGIN + colW + COL_GAP
  const yLeft = drawField(page, col1X, y, colW, left.label, left.value, font, fontBold)
  const yRight = right
    ? drawField(page, col2X, y, colW, right.label, right.value, font, fontBold)
    : yLeft
  return Math.min(yLeft, yRight)
}

export async function buildStudentCardPdfBytes(data: StudentCardPdfInput): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create()
  const page = pdfDoc.addPage([PAGE_W, PAGE_H])
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica)
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold)

  const colW = (PAGE_W - MARGIN * 2 - COL_GAP) / 2
  const fullName = pdfSafeText(`${data.firstName} ${data.lastName}`.trim())
  const isPaid = (data.financialStatus ?? "PAID") === "PAID"
  let paymentLabel = isPaid ? "Payé" : "Impayé"
  if (data.isLoginBlocked) paymentLabel += " · accès bloqué"

  let absenceLabel = `${data.absenceCount ?? 0} au total`
  if ((data.absenceUnjustifiedCount ?? 0) > 0) {
    absenceLabel += ` (${data.absenceUnjustifiedCount} non justifiée(s))`
  }

  let y = PAGE_H - MARGIN

  page.drawText("BotoSchool — Fiche élève", {
    x: MARGIN,
    y,
    size: 9,
    font,
    color: rgb(0.45, 0.48, 0.55),
  })
  y -= 20

  const photo = await embedStudentPhoto(pdfDoc, data.photoUrl)
  const photoX = PAGE_W - MARGIN - PHOTO_SIZE
  const photoY = y - PHOTO_SIZE + 8
  if (photo) {
    page.drawRectangle({
      x: photoX - 2,
      y: photoY - 2,
      width: PHOTO_SIZE + 4,
      height: PHOTO_SIZE + 4,
      color: rgb(0.96, 0.97, 0.99),
      borderColor: rgb(0.85, 0.88, 0.92),
      borderWidth: 0.5,
    })
    const dims = photo.scale(1)
    const scale = Math.min(PHOTO_SIZE / dims.width, PHOTO_SIZE / dims.height)
    const w = dims.width * scale
    const h = dims.height * scale
    page.drawImage(photo, {
      x: photoX + (PHOTO_SIZE - w) / 2,
      y: photoY + (PHOTO_SIZE - h) / 2,
      width: w,
      height: h,
    })
  }

  page.drawText(fullName, {
    x: MARGIN,
    y,
    size: 16,
    font: fontBold,
    color: rgb(0.12, 0.14, 0.18),
  })
  y -= 18
  page.drawText(dash(data.email), {
    x: MARGIN,
    y,
    size: 10,
    font,
    color: rgb(0.45, 0.48, 0.55),
  })
  y -= photo ? PHOTO_SIZE + 8 : 16

  y = drawSectionTitle(page, y, "Informations personnelles", fontBold)

  y = drawFieldRow(
    page,
    y,
    colW,
    { label: "Identité", value: fullName },
    { label: "Email", value: dash(data.email) },
    font,
    fontBold
  )
  y = drawFieldRow(
    page,
    y,
    colW,
    { label: "Nom du père", value: dash(data.fatherName) },
    { label: "Nom de la mère", value: dash(data.motherName) },
    font,
    fontBold
  )
  y = drawFieldRow(
    page,
    y,
    colW,
    { label: "Immatriculation", value: dash(data.registrationNumber) },
    { label: "CIN", value: dash(data.cin) },
    font,
    fontBold
  )
  y = drawFieldRow(
    page,
    y,
    colW,
    { label: "Date de naissance", value: formatDateFr(data.dateOfBirth) },
    { label: "Lieu de naissance", value: dash(data.placeOfBirth) },
    font,
    fontBold
  )
  y = drawFieldRow(
    page,
    y,
    colW,
    { label: "Téléphone", value: dash(data.phone) },
    { label: "Code postal", value: dash(data.postalCode) },
    font,
    fontBold
  )

  y = drawField(page, MARGIN, y, PAGE_W - MARGIN * 2, "Adresse", dash(data.address), font, fontBold)

  y = drawFieldRow(
    page,
    y,
    colW,
    { label: "Ville", value: dash(data.city) },
    { label: "Tuteur (lien)", value: dash(data.tutorRelation) },
    font,
    fontBold
  )
  y = drawFieldRow(
    page,
    y,
    colW,
    { label: "Tuteur (nom)", value: dash(data.tutorFullName) },
    { label: "Tuteur (téléphone)", value: dash(data.tutorPhone) },
    font,
    fontBold
  )

  y = drawSectionTitle(page, y - 4, "Scolarité et suivi", fontBold)

  y = drawFieldRow(
    page,
    y,
    colW,
    {
      label: "Niveau / Année",
      value: `${pdfSafeText(data.filiere || "—")} · ${pdfSafeText(data.annee || "—")}`,
    },
    { label: "Groupe de cours", value: dash(data.classeName) },
    font,
    fontBold
  )
  y = drawFieldRow(
    page,
    y,
    colW,
    { label: "Paiement", value: paymentLabel },
    { label: "Absences", value: absenceLabel },
    font,
    fontBold
  )
  y = drawFieldRow(
    page,
    y,
    colW,
    {
      label: "2FA",
      value: data.twoFactorEnabled ? "Activée" : "Non activée",
    },
    { label: "Inscrit le", value: formatDateFr(data.createdAt) },
    font,
    fontBold
  )

  if (data.loginBlockedMessage?.trim()) {
    y -= 4
    y = drawField(
      page,
      MARGIN,
      y,
      PAGE_W - MARGIN * 2,
      "Message de blocage",
      dash(data.loginBlockedMessage),
      font,
      fontBold
    )
  }

  y = drawSectionTitle(page, y - 4, "Compte parent", fontBold)

  const parentLine = data.parentEmail
    ? `${dash(data.parentEmail)}${data.parentName?.trim() ? ` · ${dash(data.parentName)}` : ""}`
    : "Aucun parent lié"
  drawField(page, MARGIN, y, PAGE_W - MARGIN * 2, "Parent", parentLine, font, fontBold)

  page.drawText(`Généré le ${formatDateFr(new Date().toISOString())}`, {
    x: MARGIN,
    y: 28,
    size: 8,
    font,
    color: rgb(0.65, 0.68, 0.72),
  })

  return pdfDoc.save()
}

export function safeStudentCardPdfFilename(firstName: string, lastName: string): string {
  const base = `fiche-${firstName}-${lastName}`
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9._-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
  return `${base || "eleve"}.pdf`
}
