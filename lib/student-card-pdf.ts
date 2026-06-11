/**
 * Fiche élève PDF — mise en page alignée sur la carte mobile admin (nom, photo, grille d'infos).
 */

import { Buffer } from "node:buffer"
import { PDFDocument, rgb, StandardFonts, type PDFImage } from "pdf-lib"

export type StudentCardPdfInput = {
  firstName: string
  lastName: string
  email: string
  filiere: string
  annee: string
  classeName: string | null
  financialStatus: "PAID" | "UNPAID" | string
  absenceCount: number
  createdAt: string
  photoUrl?: string | null
}

const PAGE_W = 420
const PAGE_H = 320
const CARD_PAD = 20
const PHOTO_SIZE = 56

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

function formatDateFr(iso: string): string {
  const d = new Date(iso)
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString("fr-FR")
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
    // WebP ou autre : tenter PNG puis JPEG
    try {
      return await pdfDoc.embedPng(bytes)
    } catch {
      return await pdfDoc.embedJpg(bytes)
    }
  } catch {
    return null
  }
}

export async function buildStudentCardPdfBytes(data: StudentCardPdfInput): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create()
  const page = pdfDoc.addPage([PAGE_W, PAGE_H])
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica)
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold)

  const borderColor = rgb(0.88, 0.9, 0.93)
  const labelColor = rgb(0.45, 0.48, 0.55)
  const valueColor = rgb(0.12, 0.14, 0.18)
  const blueText = rgb(0.15, 0.35, 0.75)
  const blueBg = rgb(0.93, 0.96, 1)
  const amberBg = rgb(1, 0.97, 0.93)
  const amberText = rgb(0.55, 0.35, 0.05)

  // Carte (fond blanc + bordure)
  page.drawRectangle({
    x: 8,
    y: 8,
    width: PAGE_W - 16,
    height: PAGE_H - 16,
    color: rgb(1, 1, 1),
    borderColor,
    borderWidth: 1,
  })

  const fullName = pdfSafeText(`${data.firstName} ${data.lastName}`.trim())
  const email = pdfSafeText(data.email)
  const isPaid = (data.financialStatus ?? "PAID") === "PAID"
  const paymentLabel = isPaid ? "Payé" : "Impayé"

  let y = PAGE_H - CARD_PAD - 14

  // Photo (coin supérieur droit)
  const photo = await embedStudentPhoto(pdfDoc, data.photoUrl)
  const photoX = PAGE_W - CARD_PAD - PHOTO_SIZE
  const photoY = y - PHOTO_SIZE + 4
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

  const textRight = photoX - 12

  // Nom
  page.drawText(fullName.length > 32 ? `${fullName.slice(0, 31)}…` : fullName, {
    x: CARD_PAD,
    y,
    size: 14,
    font: fontBold,
    color: valueColor,
  })
  y -= 18

  // Email
  const emailShort = email.length > 38 ? `${email.slice(0, 37)}…` : email
  page.drawText(emailShort, {
    x: CARD_PAD,
    y,
    size: 10,
    font,
    color: labelColor,
  })
  y -= 28

  const colW = (PAGE_W - CARD_PAD * 2) / 2 - 8
  const col1X = CARD_PAD
  const col2X = CARD_PAD + colW + 16

  const rows: { label: string; v1: string; v2: string; badge?: "paid" | "unpaid" }[] = [
    { label: "", v1: "Niveau", v2: "Année" },
    { label: "values", v1: pdfSafeText(data.filiere || "—"), v2: pdfSafeText(data.annee || "—") },
    { label: "", v1: "Groupe", v2: "Paiement" },
    {
      label: "values",
      v1: pdfSafeText(data.classeName || "—"),
      v2: paymentLabel,
      badge: isPaid ? "paid" : "unpaid",
    },
    { label: "", v1: "Absences", v2: "Inscrit le" },
    {
      label: "values",
      v1: String(data.absenceCount ?? 0),
      v2: formatDateFr(data.createdAt),
    },
  ]

  for (const row of rows) {
    if (row.label === "") {
      page.drawText(row.v1, { x: col1X, y, size: 9, font, color: labelColor })
      page.drawText(row.v2, { x: col2X, y, size: 9, font, color: labelColor })
      y -= 14
    } else {
      page.drawText(row.v1, { x: col1X, y, size: 10, font: fontBold, color: valueColor })
      if (row.badge) {
        const bg = row.badge === "paid" ? blueBg : amberBg
        const fg = row.badge === "paid" ? blueText : amberText
        const badgeW = fontBold.widthOfTextAtSize(row.v2, 9) + 14
        page.drawRectangle({
          x: col2X,
          y: y - 3,
          width: badgeW,
          height: 14,
          color: bg,
        })
        page.drawText(row.v2, { x: col2X + 7, y, size: 9, font: fontBold, color: fg })
      } else {
        page.drawText(row.v2, { x: col2X, y, size: 10, font: fontBold, color: valueColor })
      }
      y -= 22
    }
  }

  // Pied de page discret
  page.drawText("BoToSchool - Fiche élève", {
    x: CARD_PAD,
    y: 18,
    size: 7.5,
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
