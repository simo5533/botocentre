/**
 * PDF récapitulatif paiements — tous les élèves pour un mois.
 */

import {
  PDFDocument,
  rgb,
  StandardFonts,
  type PDFPage,
  type PDFFont,
} from "pdf-lib"
import { paymentMethodLabel } from "@/lib/payment-methods"
import type { PaymentsRecapData } from "@/lib/payments-recap"

const PAGE_W = 842
const PAGE_H = 595
const MARGIN = 36
const FOOTER_Y = 22
const ROW_H = 16
const HEADER_H = 20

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

const COLS = [
  { label: "Élève", w: 108 },
  { label: "Classe", w: 58 },
  { label: "Mois", w: 58 },
  { label: "Remise", w: 50 },
  { label: "Mode", w: 48 },
  { label: "Inscription", w: 72 },
  { label: "Transport", w: 72 },
  { label: "Total cumulé", w: 70 },
  { label: "Mois payés", w: 48 },
  { label: "Statut", w: 48 },
] as const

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

function parseAmount(v: string | null | undefined): number {
  if (!v?.trim()) return 0
  const n = parseFloat(v.replace(",", "."))
  return Number.isFinite(n) ? n : 0
}

function formatDh(n: number): string {
  return `${n.toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} DH`
}

function formatYearMonthFr(ym: string): string {
  const m = ym.match(/^(\d{4})-(\d{2})$/)
  if (!m) return pdfSafeText(ym)
  const idx = parseInt(m[2], 10) - 1
  return idx >= 0 && idx < 12 ? `${MONTHS_FR[idx]} ${m[1]}` : pdfSafeText(ym)
}

function truncate(text: string, font: PDFFont, size: number, maxW: number): string {
  const safe = pdfSafeText(text)
  if (font.widthOfTextAtSize(safe, size) <= maxW) return safe
  let t = safe
  while (t.length > 1 && font.widthOfTextAtSize(`${t}…`, size) > maxW) {
    t = t.slice(0, -1)
  }
  return `${t}…`
}

function drawTableHeader(page: PDFPage, y: number, fontBold: PDFFont): number {
  let x = MARGIN
  page.drawRectangle({
    x: MARGIN,
    y: y - HEADER_H + 4,
    width: PAGE_W - MARGIN * 2,
    height: HEADER_H,
    color: rgb(0.93, 0.96, 1),
  })
  for (const col of COLS) {
    page.drawText(pdfSafeText(col.label.toUpperCase()), {
      x: x + 4,
      y: y - 10,
      size: 7,
      font: fontBold,
      color: rgb(0.15, 0.35, 0.75),
    })
    x += col.w
  }
  return y - HEADER_H - 2
}

function ensurePage(
  pdfDoc: PDFDocument,
  pages: PDFPage[],
  y: number,
  font: PDFFont,
  fontBold: PDFFont,
  yearMonthLabel: string
): { page: PDFPage; y: number } {
  if (y - ROW_H >= FOOTER_Y + 10) {
    return { page: pages[pages.length - 1], y }
  }
  const page = pdfDoc.addPage([PAGE_W, PAGE_H])
  pages.push(page)
  page.drawText(`BotoSchool — Récap paiements ${yearMonthLabel} (suite)`, {
    x: MARGIN,
    y: PAGE_H - MARGIN,
    size: 9,
    font,
    color: rgb(0.45, 0.48, 0.55),
  })
  const ny = drawTableHeader(page, PAGE_H - MARGIN - 18, fontBold)
  return { page, y: ny }
}

export async function buildPaymentsRecapPdfBytes(data: PaymentsRecapData): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create()
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica)
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold)

  const ymLabel = formatYearMonthFr(data.yearMonth)
  const pages: PDFPage[] = [pdfDoc.addPage([PAGE_W, PAGE_H])]
  let page = pages[0]
  let y = PAGE_H - MARGIN

  page.drawText("BotoSchool — Récapitulatif des paiements (tous les élèves)", {
    x: MARGIN,
    y,
    size: 9,
    font,
    color: rgb(0.45, 0.48, 0.55),
  })
  y -= 18

  page.drawText(pdfSafeText(`Mois : ${ymLabel}`), {
    x: MARGIN,
    y,
    size: 14,
    font: fontBold,
    color: rgb(0.12, 0.14, 0.18),
  })
  y -= 20

  const s = data.summary
  const summaryLines = [
    `Élèves : ${s.studentCount} · Payés ce mois : ${s.paidThisMonthCount}`,
    `Total mois : ${formatDh(s.monthTotalAmount)} · Remises mois : ${formatDh(s.monthTotalRemise)}`,
    `Total cumulé (tous élèves) : ${formatDh(s.lifetimeTotalAmount)} · Remises cumulées : ${formatDh(s.lifetimeTotalRemise)}`,
    `Inscription payée : ${s.inscriptionPaidCount} (${formatDh(s.inscriptionFeesTotal)}) · Transport payé : ${s.transportPaidCount} (${formatDh(s.transportFeesTotal)})`,
  ]
  for (const line of summaryLines) {
    page.drawText(pdfSafeText(line), {
      x: MARGIN,
      y,
      size: 9,
      font,
      color: rgb(0.35, 0.38, 0.42),
    })
    y -= 13
  }

  y -= 8
  y = drawTableHeader(page, y, fontBold)

  for (let i = 0; i < data.students.length; i++) {
    const st = data.students[i]
    ;({ page, y } = ensurePage(pdfDoc, pages, y, font, fontBold, ymLabel))

    if (i % 2 === 1) {
      page.drawRectangle({
        x: MARGIN,
        y: y - ROW_H + 3,
        width: PAGE_W - MARGIN * 2,
        height: ROW_H,
        color: rgb(0.98, 0.99, 1),
      })
    }

    const monthAmt = st.monthPayment?.amount ? formatDh(parseAmount(st.monthPayment.amount)) : "—"
    const monthRemise = st.monthPayment?.remise ? formatDh(parseAmount(st.monthPayment.remise)) : "—"
    const mode = paymentMethodLabel(st.monthPayment?.paymentMethod)
    const insc = st.inscriptionFee
      ? `${formatDh(parseAmount(st.inscriptionFee))}${st.inscriptionFeePaid ? " OK" : ""}`
      : st.inscriptionFeePaid
        ? "Payé"
        : "—"
    const transp = st.transportFee
      ? `${formatDh(parseAmount(st.transportFee))}${st.transportFeePaid ? " OK" : ""}`
      : st.transportFeePaid
        ? "Payé"
        : "—"
    const lifeTotal = formatDh(parseAmount(st.lifetime.totalAmount))
    const status = st.monthPayment?.amount?.trim() ? "Payé" : "Non payé"

    const cells = [
      truncate(`${st.lastName} ${st.firstName}`, font, 8, COLS[0].w - 8),
      truncate(st.classe?.name ?? "—", font, 8, COLS[1].w - 8),
      truncate(monthAmt, font, 8, COLS[2].w - 8),
      truncate(monthRemise, font, 8, COLS[3].w - 8),
      truncate(mode, font, 8, COLS[4].w - 8),
      truncate(insc, font, 8, COLS[5].w - 8),
      truncate(transp, font, 8, COLS[6].w - 8),
      truncate(lifeTotal, font, 8, COLS[7].w - 8),
      truncate(String(st.lifetime.monthsCount), font, 8, COLS[8].w - 8),
      truncate(status, font, 8, COLS[9].w - 8),
    ]

    let x = MARGIN
    for (let c = 0; c < cells.length; c++) {
      page.drawText(cells[c], {
        x: x + 4,
        y: y - 11,
        size: 8,
        font: c === 0 ? fontBold : font,
        color: rgb(0.12, 0.14, 0.18),
      })
      x += COLS[c].w
    }

    y -= ROW_H
  }

  const generated = new Date().toLocaleDateString("fr-FR")
  pages.forEach((p, idx) => {
    p.drawText(`Généré le ${generated} · page ${idx + 1}/${pages.length}`, {
      x: MARGIN,
      y: FOOTER_Y,
      size: 7,
      font,
      color: rgb(0.65, 0.68, 0.72),
    })
  })

  return pdfDoc.save()
}

export function safePaymentsRecapPdfFilename(yearMonth: string): string {
  return `recap-paiements-${yearMonth}.pdf`
}
