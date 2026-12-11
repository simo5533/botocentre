/**
 * Récapitulatif des paiements élève — tous les mois, historique complet.
 */

import {
  PDFDocument,
  rgb,
  StandardFonts,
  type PDFPage,
  type PDFFont,
} from "pdf-lib"
import { paymentMethodLabel } from "@/lib/payment-methods"

export type PaymentEntryPdf = {
  yearMonth: string
  amount: string
  remise: string | null
  motif: string | null
  description: string | null
  paymentMethod: string | null
  createdAt: string
  recordedBy: string | null
}

export type StudentPaymentPdfInput = {
  firstName: string
  lastName: string
  email: string
  registrationNumber?: string | null
  filiere: string
  annee: string
  classeName: string | null
  referenceMonthlyFee: string | null
  financialStatus: string
  entries: PaymentEntryPdf[]
}

const PAGE_W = 595
const PAGE_H = 842
const MARGIN = 40
const FOOTER_Y = 28

const MONTHS_FR = [
  "janvier",
  "février",
  "mars",
  "avril",
  "mai",
  "juin",
  "juillet",
  "août",
  "septembre",
  "octobre",
  "novembre",
  "décembre",
]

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

function parseAmount(v: string | null | undefined): number {
  if (!v?.trim()) return 0
  const n = parseFloat(v.replace(",", "."))
  return Number.isFinite(n) ? n : 0
}

function formatDh(n: number): string {
  return `${n.toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} DH`
}

function formatDateFr(iso: string): string {
  const d = new Date(iso)
  return Number.isNaN(d.getTime())
    ? "—"
    : d.toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" })
}

function formatDateTimeFr(iso: string): string {
  const d = new Date(iso)
  return Number.isNaN(d.getTime()) ? "—" : d.toLocaleString("fr-FR")
}

function formatYearMonthFr(ym: string): string {
  const m = ym.match(/^(\d{4})-(\d{2})$/)
  if (!m) return pdfSafeText(ym)
  const monthIdx = parseInt(m[2], 10) - 1
  if (monthIdx < 0 || monthIdx > 11) return pdfSafeText(ym)
  return `${MONTHS_FR[monthIdx]} ${m[1]}`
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

function drawFooter(page: PDFPage, font: PDFFont, pageNum: number, totalPages: number) {
  page.drawText(`BotoSchool — page ${pageNum}/${totalPages}`, {
    x: MARGIN,
    y: FOOTER_Y,
    size: 8,
    font,
    color: rgb(0.65, 0.68, 0.72),
  })
}

function ensureSpace(
  pdfDoc: PDFDocument,
  pages: PDFPage[],
  y: number,
  needed: number,
  font: PDFFont
): { page: PDFPage; y: number } {
  if (y - needed >= FOOTER_Y + 16) {
    return { page: pages[pages.length - 1], y }
  }
  const page = pdfDoc.addPage([PAGE_W, PAGE_H])
  pages.push(page)
  page.drawText("BotoSchool — Récapitulatif des paiements (suite)", {
    x: MARGIN,
    y: PAGE_H - MARGIN,
    size: 9,
    font,
    color: rgb(0.45, 0.48, 0.55),
  })
  return { page, y: PAGE_H - MARGIN - 24 }
}

export async function buildStudentPaymentPdfBytes(data: StudentPaymentPdfInput): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create()
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica)
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold)

  const pages: PDFPage[] = [pdfDoc.addPage([PAGE_W, PAGE_H])]
  let page = pages[0]
  let y = PAGE_H - MARGIN

  const fullName = pdfSafeText(`${data.firstName} ${data.lastName}`.trim())
  const isPaid = (data.financialStatus ?? "PAID") === "PAID"

  page.drawText("BotoSchool — Récapitulatif des paiements", {
    x: MARGIN,
    y,
    size: 9,
    font,
    color: rgb(0.45, 0.48, 0.55),
  })
  y -= 22

  page.drawText(fullName, {
    x: MARGIN,
    y,
    size: 16,
    font: fontBold,
    color: rgb(0.12, 0.14, 0.18),
  })
  y -= 18

  const infoLines = [
    `Email : ${dash(data.email)}`,
    `Immatriculation : ${dash(data.registrationNumber)}`,
    `Niveau / Année : ${pdfSafeText(data.filiere)} · ${pdfSafeText(data.annee)}`,
    `Groupe de cours : ${dash(data.classeName)}`,
    `Tarif mensuel de référence : ${
      data.referenceMonthlyFee ? formatDh(parseAmount(data.referenceMonthlyFee)) : "—"
    }`,
    `Statut financier : ${isPaid ? "Payé" : "Impayé"}`,
  ]

  for (const line of infoLines) {
    page.drawText(pdfSafeText(line), {
      x: MARGIN,
      y,
      size: 10,
      font,
      color: rgb(0.35, 0.38, 0.42),
    })
    y -= 14
  }

  y -= 8

  const sortedEntries = [...data.entries].sort((a, b) => {
    if (a.yearMonth !== b.yearMonth) return b.yearMonth.localeCompare(a.yearMonth)
    return b.createdAt.localeCompare(a.createdAt)
  })

  let totalAmount = 0
  let totalRemise = 0
  const monthsWithPayment = new Set<string>()

  for (const e of sortedEntries) {
    totalAmount += parseAmount(e.amount)
    totalRemise += parseAmount(e.remise)
    monthsWithPayment.add(e.yearMonth)
  }

  page.drawText("Synthèse globale", {
    x: MARGIN,
    y,
    size: 11,
    font: fontBold,
    color: rgb(0.15, 0.35, 0.75),
  })
  y -= 16

  const summaryLines = [
    `Total versé : ${formatDh(totalAmount)}`,
    `Total remises : ${formatDh(totalRemise)}`,
    `Net (versé − remises) : ${formatDh(Math.max(0, totalAmount - totalRemise))}`,
    `Mois avec paiement : ${monthsWithPayment.size}`,
    `Nombre d'écritures : ${sortedEntries.length}`,
  ]

  for (const line of summaryLines) {
    page.drawText(pdfSafeText(line), {
      x: MARGIN,
      y,
      size: 10,
      font: fontBold,
      color: rgb(0.12, 0.14, 0.18),
    })
    y -= 14
  }

  y -= 10
  page.drawLine({
    start: { x: MARGIN, y: y + 4 },
    end: { x: PAGE_W - MARGIN, y: y + 4 },
    thickness: 0.5,
    color: rgb(0.88, 0.9, 0.93),
  })
  y -= 16

  page.drawText("Détail par mois", {
    x: MARGIN,
    y,
    size: 11,
    font: fontBold,
    color: rgb(0.15, 0.35, 0.75),
  })
  y -= 18

  if (sortedEntries.length === 0) {
    page.drawText("Aucun paiement enregistré pour cet élève.", {
      x: MARGIN,
      y,
      size: 10,
      font,
      color: rgb(0.45, 0.48, 0.55),
    })
  } else {
    const byMonth = new Map<string, PaymentEntryPdf[]>()
    for (const e of sortedEntries) {
      const list = byMonth.get(e.yearMonth) ?? []
      list.push(e)
      byMonth.set(e.yearMonth, list)
    }

    const monthKeys = [...byMonth.keys()].sort((a, b) => b.localeCompare(a))

    for (const ym of monthKeys) {
      const monthEntries = byMonth.get(ym) ?? []
      let monthAmount = 0
      let monthRemise = 0
      for (const e of monthEntries) {
        monthAmount += parseAmount(e.amount)
        monthRemise += parseAmount(e.remise)
      }

      ;({ page, y } = ensureSpace(pdfDoc, pages, y, 40, font))

      page.drawText(formatYearMonthFr(ym).toUpperCase(), {
        x: MARGIN,
        y,
        size: 10,
        font: fontBold,
        color: rgb(0.15, 0.35, 0.75),
      })
      y -= 14

      page.drawText(
        pdfSafeText(
          `Sous-total mois : ${formatDh(monthAmount)} · Remises : ${formatDh(monthRemise)} · ${monthEntries.length} écriture(s)`
        ),
        {
          x: MARGIN,
          y,
          size: 8.5,
          font,
          color: rgb(0.45, 0.48, 0.55),
        }
      )
      y -= 16

      for (const entry of monthEntries) {
        const desc = entry.description?.trim()
        const descLines = desc ? wrapText(desc, PAGE_W - MARGIN * 2 - 16, font, 8).slice(0, 2) : []
        const rowHeight = 44 + (entry.motif?.trim() ? 12 : 0) + descLines.length * 11
        ;({ page, y } = ensureSpace(pdfDoc, pages, y, rowHeight, font))

        page.drawRectangle({
          x: MARGIN,
          y: y - rowHeight + 8,
          width: PAGE_W - MARGIN * 2,
          height: rowHeight - 4,
          color: rgb(0.98, 0.99, 1),
          borderColor: rgb(0.9, 0.92, 0.95),
          borderWidth: 0.5,
        })

        let rowY = y - 4
        page.drawText(formatDateTimeFr(entry.createdAt), {
          x: MARGIN + 8,
          y: rowY,
          size: 8,
          font,
          color: rgb(0.45, 0.48, 0.55),
        })

        if (entry.recordedBy?.trim()) {
          page.drawText(pdfSafeText(`Par : ${entry.recordedBy.trim()}`), {
            x: PAGE_W - MARGIN - 160,
            y: rowY,
            size: 7.5,
            font,
            color: rgb(0.55, 0.58, 0.62),
          })
        }

        rowY -= 14
        page.drawText(
          pdfSafeText(
            `Montant : ${formatDh(parseAmount(entry.amount))} · Remise : ${
              entry.remise ? formatDh(parseAmount(entry.remise)) : "—"
            } · ${paymentMethodLabel(entry.paymentMethod)}`
          ),
          {
            x: MARGIN + 8,
            y: rowY,
            size: 9,
            font: fontBold,
            color: rgb(0.12, 0.14, 0.18),
          }
        )

        if (entry.motif?.trim()) {
          rowY -= 12
          page.drawText(pdfSafeText(`Motif : ${entry.motif.trim()}`), {
            x: MARGIN + 8,
            y: rowY,
            size: 8,
            font,
            color: rgb(0.35, 0.38, 0.42),
          })
        }

        for (const dl of descLines) {
          rowY -= 11
          page.drawText(pdfSafeText(dl), {
            x: MARGIN + 8,
            y: rowY,
            size: 8,
            font,
            color: rgb(0.5, 0.52, 0.55),
          })
        }

        y -= rowHeight + 6
      }

      y -= 8
    }
  }

  page.drawText(`Document généré le ${formatDateFr(new Date().toISOString())}`, {
    x: MARGIN,
    y: FOOTER_Y,
    size: 8,
    font,
    color: rgb(0.65, 0.68, 0.72),
  })

  const totalPages = pages.length
  pages.forEach((p, i) => {
    if (totalPages > 1) drawFooter(p, font, i + 1, totalPages)
  })

  return pdfDoc.save()
}

export function safeStudentPaymentPdfFilename(firstName: string, lastName: string): string {
  const base = `paiements-${firstName}-${lastName}`
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9._-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
  return `${base || "eleve"}.pdf`
}
