/**
 * PDF dashboard comptable Trésorerie — style rapport type Power BI / Tableau.
 */

import { PDFDocument, rgb, StandardFonts, type PDFFont, type PDFPage } from "pdf-lib"
import type { TreasuryAnalytics } from "@/lib/treasury-analytics"

const PAGE_W = 842
const PAGE_H = 595
const MARGIN = 36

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

function safe(input: string): string {
  return input
    .replace(/\u2019/g, "'")
    .replace(/\u2018/g, "'")
    .replace(/\u201C/g, '"')
    .replace(/\u201D/g, '"')
    .replace(/\u2014/g, "-")
    .replace(/\u2013/g, "-")
    .replace(/[^\n\t\x20-\x7E\xA0-\xFF]/g, "?")
}

function formatDh(n: number): string {
  return `${n.toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} DH`
}

function formatYm(ym: string): string {
  const m = ym.match(/^(\d{4})-(\d{2})$/)
  if (!m) return safe(ym)
  const idx = parseInt(m[2], 10) - 1
  return idx >= 0 && idx < 12 ? `${MONTHS_FR[idx]} ${m[1]}` : safe(ym)
}

function drawFooter(page: PDFPage, font: PDFFont, pageIndex: number, total: number) {
  page.drawText(
    safe(`BoToSchool — Tableau de bord Tresorerie — page ${pageIndex}/${total}`),
    { x: MARGIN, y: 16, size: 8, font, color: rgb(0.45, 0.5, 0.58) },
  )
}

function drawBar(
  page: PDFPage,
  x: number,
  y: number,
  maxW: number,
  h: number,
  ratio: number,
  color: { r: number; g: number; b: number },
) {
  page.drawRectangle({
    x,
    y,
    width: maxW,
    height: h,
    color: rgb(0.9, 0.93, 0.97),
  })
  const w = Math.max(2, Math.min(maxW, maxW * Math.max(0, Math.min(1, ratio))))
  page.drawRectangle({
    x,
    y,
    width: w,
    height: h,
    color: rgb(color.r, color.g, color.b),
  })
}

export async function buildTreasuryAnalyticsPdf(data: TreasuryAnalytics): Promise<Uint8Array> {
  const doc = await PDFDocument.create()
  const font = await doc.embedFont(StandardFonts.Helvetica)
  const fontBold = await doc.embedFont(StandardFonts.HelveticaBold)
  const pages: PDFPage[] = []

  const page1 = doc.addPage([PAGE_W, PAGE_H])
  pages.push(page1)
  let y = PAGE_H - MARGIN

  page1.drawText(safe("Tableau de bord comptable — Tresorerie"), {
    x: MARGIN,
    y: y - 4,
    size: 18,
    font: fontBold,
    color: rgb(0.06, 0.16, 0.39),
  })
  y -= 26
  page1.drawText(safe(`Periode : ${formatYm(data.yearMonth)}  |  Genere le ${new Date(data.generatedAt).toLocaleString("fr-FR")}`), {
    x: MARGIN,
    y,
    size: 10,
    font,
    color: rgb(0.35, 0.4, 0.48),
  })
  y -= 28

  // KPI boxes
  const kpis = [
    { label: "Eleves", value: String(data.kpis.studentCount) },
    { label: "Payes", value: String(data.kpis.paidThisMonthCount) },
    { label: "Non payes", value: String(data.kpis.unpaidThisMonthCount) },
    { label: "Taux", value: `${data.kpis.collectionRatePct.toFixed(1)}%` },
    { label: "Net mois", value: formatDh(data.kpis.monthNetAmount) },
    { label: "Remises", value: formatDh(data.kpis.monthTotalRemise) },
  ]
  const boxW = 118
  const boxH = 48
  kpis.forEach((k, i) => {
    const x = MARGIN + (i % 6) * (boxW + 8)
    const by = y - boxH
    page1.drawRectangle({
      x,
      y: by,
      width: boxW,
      height: boxH,
      color: rgb(0.94, 0.97, 1),
      borderColor: rgb(0.7, 0.8, 0.93),
      borderWidth: 1,
    })
    page1.drawText(safe(k.label), { x: x + 8, y: by + 30, size: 8, font, color: rgb(0.35, 0.42, 0.52) })
    page1.drawText(safe(k.value), { x: x + 8, y: by + 12, size: 11, font: fontBold, color: rgb(0.06, 0.16, 0.39) })
  })
  y -= boxH + 22

  // Bot insights
  page1.drawText(safe("Analyse automatique (bot comptable)"), {
    x: MARGIN,
    y,
    size: 12,
    font: fontBold,
    color: rgb(0.06, 0.16, 0.39),
  })
  y -= 16
  for (const line of data.insights) {
    const text = safe(`• ${line}`)
    page1.drawText(text.slice(0, 120), {
      x: MARGIN,
      y,
      size: 9,
      font,
      color: rgb(0.15, 0.2, 0.3),
      maxWidth: PAGE_W - MARGIN * 2,
    })
    y -= 13
  }
  y -= 10

  // Trend bars
  page1.drawText(safe("Tendance 6 mois (encaissements bruts)"), {
    x: MARGIN,
    y,
    size: 12,
    font: fontBold,
    color: rgb(0.06, 0.16, 0.39),
  })
  y -= 14
  const maxTrend = Math.max(...data.monthlyTrend.map((t) => t.amount), 1)
  for (const t of data.monthlyTrend) {
    page1.drawText(safe(formatYm(t.yearMonth).slice(0, 14).padEnd(14)), {
      x: MARGIN,
      y,
      size: 8,
      font,
      color: rgb(0.25, 0.3, 0.4),
    })
    drawBar(page1, MARGIN + 110, y - 1, 420, 10, t.amount / maxTrend, { r: 0.11, g: 0.44, b: 1 })
    page1.drawText(safe(formatDh(t.amount)), {
      x: MARGIN + 540,
      y,
      size: 8,
      font,
      color: rgb(0.15, 0.2, 0.3),
    })
    y -= 14
  }

  // Page 2 — methods + classes
  const page2 = doc.addPage([PAGE_W, PAGE_H])
  pages.push(page2)
  y = PAGE_H - MARGIN
  page2.drawText(safe("Repartition par mode de reglement"), {
    x: MARGIN,
    y,
    size: 14,
    font: fontBold,
    color: rgb(0.06, 0.16, 0.39),
  })
  y -= 18
  const maxMethod = Math.max(...data.byMethod.map((m) => m.amount), 1)
  if (data.byMethod.length === 0) {
    page2.drawText(safe("Aucune operation ce mois."), { x: MARGIN, y, size: 10, font })
    y -= 16
  } else {
    for (const m of data.byMethod) {
      page2.drawText(safe(`${m.label} (${m.count})`), { x: MARGIN, y, size: 9, font })
      drawBar(page2, MARGIN + 140, y - 1, 360, 10, m.amount / maxMethod, { r: 0.05, g: 0.62, b: 0.55 })
      page2.drawText(safe(`${formatDh(m.amount)} — ${m.sharePct.toFixed(1)}%`), {
        x: MARGIN + 510,
        y,
        size: 8,
        font,
      })
      y -= 15
    }
  }

  y -= 12
  page2.drawText(safe("Performance par classe"), {
    x: MARGIN,
    y,
    size: 14,
    font: fontBold,
    color: rgb(0.06, 0.16, 0.39),
  })
  y -= 16
  page2.drawText(safe("Classe"), { x: MARGIN, y, size: 8, font: fontBold })
  page2.drawText(safe("Payes"), { x: MARGIN + 180, y, size: 8, font: fontBold })
  page2.drawText(safe("Taux"), { x: MARGIN + 240, y, size: 8, font: fontBold })
  page2.drawText(safe("Montant mois"), { x: MARGIN + 300, y, size: 8, font: fontBold })
  y -= 12
  for (const c of data.byClass.slice(0, 18)) {
    page2.drawText(safe(c.name.slice(0, 28)), { x: MARGIN, y, size: 8, font })
    page2.drawText(safe(`${c.paidCount}/${c.studentCount}`), { x: MARGIN + 180, y, size: 8, font })
    page2.drawText(safe(`${c.collectionRatePct.toFixed(0)}%`), { x: MARGIN + 240, y, size: 8, font })
    page2.drawText(safe(formatDh(c.monthAmount)), { x: MARGIN + 300, y, size: 8, font })
    drawBar(page2, MARGIN + 420, y - 1, 200, 9, c.collectionRatePct / 100, { r: 0.9, g: 0.45, b: 0.15 })
    y -= 13
    if (y < 50) break
  }

  // Page 3 — unpaid list
  if (data.topDebtors.length > 0) {
    const page3 = doc.addPage([PAGE_W, PAGE_H])
    pages.push(page3)
    y = PAGE_H - MARGIN
    page3.drawText(safe("Eleves sans paiement ce mois (extrait)"), {
      x: MARGIN,
      y,
      size: 14,
      font: fontBold,
      color: rgb(0.06, 0.16, 0.39),
    })
    y -= 18
    page3.drawText(safe("Eleve"), { x: MARGIN, y, size: 8, font: fontBold })
    page3.drawText(safe("Classe"), { x: MARGIN + 220, y, size: 8, font: fontBold })
    page3.drawText(safe("Frais ref."), { x: MARGIN + 400, y, size: 8, font: fontBold })
    y -= 12
    for (const d of data.topDebtors) {
      page3.drawText(safe(d.name.slice(0, 34)), { x: MARGIN, y, size: 9, font })
      page3.drawText(safe(d.classe.slice(0, 28)), { x: MARGIN + 220, y, size: 9, font })
      page3.drawText(safe(d.referenceFee != null ? formatDh(d.referenceFee) : "—"), {
        x: MARGIN + 400,
        y,
        size: 9,
        font,
      })
      y -= 13
    }
  }

  pages.forEach((p, i) => drawFooter(p, font, i + 1, pages.length))
  return doc.save()
}
