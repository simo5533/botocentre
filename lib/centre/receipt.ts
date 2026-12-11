import { PDFDocument, StandardFonts, rgb } from 'pdf-lib'
import { prisma } from '@/database/db'
import { paymentMethodLabel } from '@/lib/payment-methods'

export async function receiptPdf(paymentId: number) {
  const payment = await prisma.studentMonthlyPaymentEntry.findUnique({
    where: { id: paymentId },
    include: {
      student: true,
      centreInvoice: true,
      centreAllocations: { include: { invoice: true } },
    },
  })
  if (!payment?.receiptNumber || (!payment.centreInvoice && !payment.centreAllocations.length))
    return null
  const doc = await PDFDocument.create(),
    page = doc.addPage([595, 842])
  const font = await doc.embedFont(StandardFonts.Helvetica),
    bold = await doc.embedFont(StandardFonts.HelveticaBold)
  const safe = (s: string) => s.replace(/[’‘]/g, "'").replace(/[^\x20-\x7E\xA0-\xFF]/g, ' ')
  const lines = [
    'BotoSchool - Centre de soutien',
    'RECU DE PAIEMENT',
    payment.receiptNumber,
    `Eleve : ${payment.student.firstName} ${payment.student.lastName}`,
    `Dossier : ${payment.student.registrationNumber ?? payment.student.id}`,
    `Matiere(s) : ${payment.centreInvoice?.subjectName ?? payment.centreAllocations.map(a => a.invoice.subjectName).join(', ')}`,
    `Mois : ${payment.yearMonth}`,
    `Date d'encaissement : ${payment.createdAt.toLocaleString('fr-FR', { timeZone: 'Africa/Casablanca' })}`,
    `Mode : ${paymentMethodLabel(payment.paymentMethod)}`,
    `Montant effectivement recu : ${payment.amount.toFixed(2)} DH`,
    `Remise accordee : ${payment.remise?.toFixed(2) ?? '0.00'} DH`,
    'Ce recu constate cet encaissement. Consultez le portail pour le solde actualise.',
  ]
  let y = 785
  for (const [index, line] of lines.entries()) {
    const size = index < 2 ? 18 : 11
    // Wrap long labels without drawing outside the printable area.
    const words = safe(line).split(/\s+/)
    let current = ''
    for (const word of words) {
      if (font.widthOfTextAtSize(`${current} ${word}`, size) > 495 && current) {
        page.drawText(current, {
          x: 50,
          y,
          size,
          font: index < 2 ? bold : font,
          color: rgb(0.1, 0.15, 0.25),
        })
        y -= 18
        current = word
      } else current = current ? `${current} ${word}` : word
    }
    page.drawText(current, {
      x: 50,
      y,
      size,
      font: index < 2 ? bold : font,
      color: rgb(0.1, 0.15, 0.25),
    })
    y -= 36
  }
  return {
    bytes: await doc.save(),
    number: payment.receiptNumber,
    studentId: payment.studentId,
    parentId: payment.student.parentId,
  }
}
