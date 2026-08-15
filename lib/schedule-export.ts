/**
 * Export emploi du temps (PDF / Excel) — même grille que l'affichage admin.
 */

import { buildScheduleTimeAxis, timeToRowIndex } from '@/lib/schedule-config'

export type ScheduleExportSlot = {
  dayOfWeek: number
  startTime: string
  endTime: string
  subject: string
  room: string | null
  professorDisplayName?: string
  professor?: {
    firstName: string | null
    lastName: string | null
    email?: string | null
  } | null
}

const DAYS = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'] as const

type GridCell =
  | { kind: 'slot'; text: string; rowSpan: number }
  | { kind: 'empty' }
  | { kind: 'covered' }

export type ScheduleExportGrid = {
  days: readonly string[]
  rows: { timeLabel: string; cells: GridCell[] }[]
}

function profLabel(slot: ScheduleExportSlot): string {
  return (
    slot.professorDisplayName ??
    (slot.professor
      ? [slot.professor.firstName, slot.professor.lastName].filter(Boolean).join(' ') ||
        slot.professor.email ||
        'Non assigné'
      : 'Non assigné')
  )
}

function slotCellText(slot: ScheduleExportSlot): string {
  return [slot.subject, profLabel(slot), slot.room ?? '', `${slot.startTime} – ${slot.endTime}`]
    .filter(Boolean)
    .join('\n')
}

/** Construit la grille horaire identique à l'affichage admin (créneaux fusionnés). */
export function buildScheduleExportGrid(slots: ScheduleExportSlot[]): ScheduleExportGrid {
  const axis = buildScheduleTimeAxis(slots)

  const rows = axis.map((timeLabel, rowIndex) => {
    const cells: GridCell[] = DAYS.map((_, dayIndex) => {
      const slot = slots.find(
        (s) =>
          s.dayOfWeek === dayIndex &&
          rowIndex >= timeToRowIndex(s.startTime, axis) &&
          rowIndex < timeToRowIndex(s.endTime, axis)
      )
      const isStart = slot && rowIndex === timeToRowIndex(slot.startTime, axis)
      if (slot && !isStart) return { kind: 'covered' as const }
      if (slot && isStart) {
        const rowSpan = Math.max(
          1,
          timeToRowIndex(slot.endTime, axis) - timeToRowIndex(slot.startTime, axis)
        )
        return { kind: 'slot' as const, text: slotCellText(slot), rowSpan }
      }
      return { kind: 'empty' as const }
    })
    return { timeLabel, cells }
  })

  return { days: DAYS, rows }
}

function exportFileName(className: string, ext: string): string {
  return `emploi-du-temps-${className.replace(/\s+/g, '-').toLowerCase()}.${ext}`
}

export async function downloadSchedulePdf(className: string, slots: ScheduleExportSlot[]): Promise<void> {
  const bytes = await buildSchedulePdfBytes(className, slots)
  const blob = new Blob([bytes.buffer as ArrayBuffer], { type: "application/pdf" })
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = schedulePdfFilename(className)
  a.click()
  URL.revokeObjectURL(url)
}

/** Génère le PDF emploi du temps côté serveur (API de téléchargement direct). */
export async function buildSchedulePdfBytes(
  className: string,
  slots: ScheduleExportSlot[],
): Promise<Uint8Array> {
  const { jsPDF } = await import('jspdf')
  const autoTable = (await import('jspdf-autotable')).default
  const { days, rows } = buildScheduleExportGrid(slots)

  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' })
  doc.setFontSize(14)
  doc.setFont('helvetica', 'bold')
  doc.text(`Emploi du temps — ${className}`, 14, 16)
  doc.setFontSize(9)
  doc.setFont('helvetica', 'normal')
  doc.setTextColor(100)
  doc.text(`Exporté le ${new Date().toLocaleDateString('fr-FR')}`, 14, 22)
  doc.setTextColor(0)

  const body: (string | { content: string; rowSpan: number })[][] = rows.map((row) => {
    const line: (string | { content: string; rowSpan: number })[] = [row.timeLabel]
    for (const cell of row.cells) {
      if (cell.kind === 'covered') {
        line.push('')
      } else if (cell.kind === 'slot') {
        line.push(cell.rowSpan > 1 ? { content: cell.text, rowSpan: cell.rowSpan } : cell.text)
      } else {
        line.push('')
      }
    }
    return line
  })

  autoTable(doc, {
    head: [['Heure', ...days]],
    body,
    startY: 28,
    styles: { fontSize: 8, cellPadding: 3, overflow: 'linebreak', valign: 'middle', halign: 'center' },
    headStyles: { fillColor: [59, 130, 246], textColor: 255, fontStyle: 'bold', halign: 'center' },
    columnStyles: {
      0: { fontStyle: 'bold', cellWidth: 18, fillColor: [248, 250, 252], halign: 'center' },
    },
    didParseCell: (data) => {
      if (data.section === 'body' && data.column.index > 0) {
        const cell = rows[data.row.index]?.cells[data.column.index - 1]
        if (cell?.kind === 'slot') {
          data.cell.styles.fillColor = [59, 130, 246]
          data.cell.styles.textColor = [255, 255, 255]
          data.cell.styles.fontStyle = 'bold'
        }
      }
    },
  })

  const buf = doc.output('arraybuffer')
  return new Uint8Array(buf)
}

export function schedulePdfFilename(className: string): string {
  return exportFileName(className, 'pdf')
}

export function downloadScheduleExcel(className: string, slots: ScheduleExportSlot[]): void {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const XLSX = require('xlsx') as typeof import('xlsx')
  const { days, rows } = buildScheduleExportGrid(slots)

  const HEADER_ROW = 3
  const DATA_START_ROW = 4

  const aoa: string[][] = [
    [`Emploi du temps — ${className}`],
    [`Exporté le ${new Date().toLocaleDateString('fr-FR')}`],
    [],
    ['Heure', ...days],
  ]

  const merges: import('xlsx').Range[] = [
    { s: { r: 0, c: 0 }, e: { r: 0, c: days.length } },
  ]

  for (let ri = 0; ri < rows.length; ri++) {
    const gridRow = rows[ri]!
    const line: string[] = [gridRow.timeLabel]
    for (let di = 0; di < days.length; di++) {
      const cell = gridRow.cells[di]!
      if (cell.kind === 'covered') {
        line.push('')
      } else if (cell.kind === 'slot') {
        line.push(cell.text)
        if (cell.rowSpan > 1) {
          merges.push({
            s: { r: DATA_START_ROW + ri, c: di + 1 },
            e: { r: DATA_START_ROW + ri + cell.rowSpan - 1, c: di + 1 },
          })
        }
      } else {
        line.push('')
      }
    }
    aoa.push(line)
  }

  const ws = XLSX.utils.aoa_to_sheet(aoa)
  ws['!merges'] = merges
  ws['!cols'] = [{ wch: 10 }, ...days.map(() => ({ wch: 24 }))]

  // Hauteur des lignes de créneaux pour lisibilité
  ws['!rows'] = aoa.map((_, i) =>
    i >= DATA_START_ROW ? { hpt: 28 } : i === 0 ? { hpt: 22 } : { hpt: 16 }
  )

  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, 'Emploi du temps')
  XLSX.writeFile(wb, exportFileName(className, 'xlsx'))
}
