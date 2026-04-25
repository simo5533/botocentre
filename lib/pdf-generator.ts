/**
 * PDF Generator Service
 * 
 * Generates professional attestation PDFs with QR codes for verification
 */

import { PDFDocument, rgb, StandardFonts } from 'pdf-lib'
import QRCode from 'qrcode'
import { prisma } from './db'
import { logger } from './logger'
import { readFile } from 'fs/promises'
import { join } from 'path'

export interface AttestationData {
  studentId: number
  firstName: string
  lastName: string
  email: string
  filiere: string
  annee: string
  attestationId: number
  createdAt: Date
  type?: 'scolarite' | 'absence' | 'releve'
}

export interface PDFGenerationOptions {
  includeQRCode?: boolean
  verificationUrl?: string
  language?: 'fr' | 'ar'
}

/**
 * Generate QR code as data URL
 */
async function generateQRCodeDataURL(
  verificationUrl: string,
  size: number = 200
): Promise<string> {
  try {
    const qrCodeDataURL = await QRCode.toDataURL(verificationUrl, {
      width: size,
      margin: 2,
      color: {
        dark: '#000000',
        light: '#FFFFFF',
      },
    })
    return qrCodeDataURL
  } catch (error) {
    logger.error('[PDF Generator] QR code generation failed', error)
    throw new Error('Failed to generate QR code')
  }
}

/**
 * Convert data URL to PNG bytes
 */
async function dataURLToBytes(dataURL: string): Promise<Uint8Array> {
  const base64 = dataURL.split(',')[1]
  const binary = Buffer.from(base64, 'base64')
  return new Uint8Array(binary)
}

/**
 * Generate professional attestation PDF
 */
export async function generateAttestationPDF(
  data: AttestationData,
  options: PDFGenerationOptions = {}
): Promise<Uint8Array> {
  const {
    includeQRCode = true,
    verificationUrl,
    language: _language = 'fr',
  } = options

  try {
    // Create new PDF document
    const pdfDoc = await PDFDocument.create()

    // Add page (A4 size: 595.28 x 841.89 points)
    const page = pdfDoc.addPage([595.28, 841.89])

    // Load fonts
    const helveticaFont = await pdfDoc.embedFont(StandardFonts.Helvetica)
    const helveticaBoldFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold)

    // Colors — BoToSchool (#2563EB / #1D4ED8)
    const primaryColor = rgb(37 / 255, 99 / 255, 235 / 255)
    const accentColor = rgb(29 / 255, 78 / 255, 216 / 255)
    const textColor = rgb(0.2, 0.2, 0.2)
    const lightGray = rgb(0.9, 0.9, 0.9)

    // Header section
    const headerY = 800
    page.drawRectangle({
      x: 0,
      y: headerY,
      width: 595.28,
      height: 100,
      color: primaryColor,
    })

    // Load and embed BoToSchool logo (fallback si fichier absent)
    try {
      const logoPath = join(process.cwd(), 'public', 'botoschool-logo.png')
      const logoBytes = await readFile(logoPath)
      
      // Try PNG first, fallback to JPG if PNG fails
      let logoImage
      try {
        logoImage = await pdfDoc.embedPng(logoBytes)
      } catch {
        // If PNG fails, try as JPG
        logoImage = await pdfDoc.embedJpg(logoBytes)
      }
      
      // Calculate logo dimensions (maintain aspect ratio)
      const logoMaxWidth = 200
      const logoDims = logoImage.scale(1)
      const logoWidth = Math.min(logoMaxWidth, logoDims.width)
      const logoHeight = (logoWidth / logoDims.width) * logoDims.height
      
      // Center logo horizontally
      const logoX = (595.28 - logoWidth) / 2
      const logoY = headerY + 20
      
      page.drawImage(logoImage, {
        x: logoX,
        y: logoY,
        width: logoWidth,
        height: logoHeight,
      })
    } catch (logoError) {
      // Fallback to text if logo loading fails
      logger.warn('[PDF Generator] Failed to load logo, using text fallback', {
        error: logoError instanceof Error ? logoError.message : String(logoError),
      })
      page.drawText('BoToSchool', {
        x: 250,
        y: headerY + 40,
        size: 32,
        font: helveticaBoldFont,
        color: accentColor,
      })
    }

    // School name below logo
    page.drawText('BoToSchool', {
      x: 150,
      y: headerY + 10,
      size: 12,
      font: helveticaFont,
      color: rgb(1, 1, 1),
    })

    // Title
    const titleY = 650
    page.drawText('ATTESTATION DE SCOLARITÉ', {
      x: 150,
      y: titleY,
      size: 26,
      font: helveticaBoldFont,
      color: primaryColor,
    })

    // Decorative line
    page.drawLine({
      start: { x: 150, y: titleY - 10 },
      end: { x: 445, y: titleY - 10 },
      thickness: 2,
      color: accentColor,
    })
    const docOfficial = rgb(0.42, 0.48, 0.55)
    page.drawText('Document officiel - usage administratif', {
      x: 150,
      y: titleY - 28,
      size: 9,
      font: helveticaFont,
      color: docOfficial,
    })

    // Content section (corps type « rapport », lisible)
    const contentStartY = 580
    const lineHeight = 28
    let currentY = contentStartY

    // Date
    const dateText = new Date(data.createdAt).toLocaleDateString('fr-FR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    })

    page.drawText(`Le ${dateText},`, {
      x: 150,
      y: currentY,
      size: 12.5,
      font: helveticaFont,
      color: textColor,
    })

    currentY -= lineHeight * 2

    // Main text
    const mainText = `Je soussigné(e), Directeur(trice) de l'établissement BoToSchool, certifie que :`
    page.drawText(mainText, {
      x: 150,
      y: currentY,
      size: 12.5,
      font: helveticaFont,
      color: textColor,
    })

    currentY -= lineHeight * 2

    // Student information box
    const boxX = 150
    const boxHeight = 92
    const boxY = currentY - boxHeight
    const boxWidth = 295

    page.drawRectangle({
      x: boxX,
      y: boxY,
      width: boxWidth,
      height: boxHeight,
      borderColor: lightGray,
      borderWidth: 1,
    })
    page.drawRectangle({
      x: boxX,
      y: boxY,
      width: 4,
      height: boxHeight,
      color: primaryColor,
    })

    // Student details
    const rowStep = 26
    const studentInfoY = boxY + 62
    const labelSize = 11.5
    const valueSize = 11.5
    page.drawText('Nom et Prénom :', {
      x: boxX + 10,
      y: studentInfoY,
      size: labelSize,
      font: helveticaBoldFont,
      color: textColor,
    })
    page.drawText(`${data.firstName} ${data.lastName}`, {
      x: boxX + 118,
      y: studentInfoY,
      size: valueSize,
      font: helveticaFont,
      color: textColor,
    })

    page.drawText('Filière :', {
      x: boxX + 10,
      y: studentInfoY - rowStep,
      size: labelSize,
      font: helveticaBoldFont,
      color: textColor,
    })
    page.drawText(data.filiere, {
      x: boxX + 118,
      y: studentInfoY - rowStep,
      size: valueSize,
      font: helveticaFont,
      color: textColor,
    })

    page.drawText('Année :', {
      x: boxX + 10,
      y: studentInfoY - rowStep * 2,
      size: labelSize,
      font: helveticaBoldFont,
      color: textColor,
    })
    page.drawText(data.annee, {
      x: boxX + 118,
      y: studentInfoY - rowStep * 2,
      size: valueSize,
      font: helveticaFont,
      color: textColor,
    })

    currentY = boxY - lineHeight * 2

    // Certification text
    const certText = `est régulièrement inscrit(e) dans notre établissement pour l'année académique en cours.`
    page.drawText(certText, {
      x: 150,
      y: currentY,
      size: 12.5,
      font: helveticaFont,
      color: textColor,
    })

    currentY -= lineHeight * 3

    // Footer text
    const footerText = `La présente attestation est délivrée à l'intéressé(e) pour servir et valoir ce que de droit.`
    page.drawText(footerText, {
      x: 150,
      y: currentY,
      size: 11.5,
      font: helveticaFont,
      color: textColor,
      maxWidth: 320,
    })

    // QR Code section (bottom right)
    if (includeQRCode && verificationUrl) {
      try {
        const qrCodeDataURL = await generateQRCodeDataURL(verificationUrl, 150)
        const qrCodeBytes = await dataURLToBytes(qrCodeDataURL)

        // Embed QR code image
        const qrCodeImage = await pdfDoc.embedPng(qrCodeBytes)
        const qrCodeSize = 100
        const qrCodeX = 445
        const qrCodeY = 100

        page.drawImage(qrCodeImage, {
          x: qrCodeX,
          y: qrCodeY,
          width: qrCodeSize,
          height: qrCodeSize,
        })

        // QR code label
        page.drawText('Vérification :', {
          x: qrCodeX,
          y: qrCodeY - 15,
          size: 10,
          font: helveticaFont,
          color: textColor,
        })
      } catch (error) {
        logger.warn('[PDF Generator] QR code generation failed, continuing without QR code', {
          error: error instanceof Error ? error.message : String(error),
        })
      }
    }

    // Signature section (bottom left)
    const signatureY = 150
    page.drawLine({
      start: { x: 150, y: signatureY },
      end: { x: 300, y: signatureY },
      thickness: 1,
      color: textColor,
    })
    page.drawText('Signature et cachet', {
      x: 150,
      y: signatureY - 15,
      size: 11,
      font: helveticaFont,
      color: textColor,
    })

    const pageW = 595.28
    const footerH = 42
    const footerBg = rgb(0.97, 0.98, 1)
    const footerRule = rgb(0.82, 0.86, 0.93)
    page.drawRectangle({
      x: 0,
      y: 0,
      width: pageW,
      height: footerH,
      color: footerBg,
    })
    page.drawLine({
      start: { x: 0, y: footerH },
      end: { x: pageW, y: footerH },
      thickness: 0.75,
      color: footerRule,
    })
    page.drawText('BoToSchool', {
      x: 50,
      y: 26,
      size: 9,
      font: helveticaBoldFont,
      color: primaryColor,
    })
    const pageStr = 'Page 1 / 1'
    const pageStrW = helveticaFont.widthOfTextAtSize(pageStr, 9)
    page.drawText(pageStr, {
      x: pageW - 50 - pageStrW,
      y: 26,
      size: 9,
      font: helveticaFont,
      color: docOfficial,
    })
    page.drawText(`Réf. attestation no ${data.attestationId}`, {
      x: 50,
      y: 12,
      size: 8,
      font: helveticaFont,
      color: docOfficial,
    })
    const emitted = new Date().toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' })
    const emitLabel = `Émis le ${emitted}`
    const emitW = helveticaFont.widthOfTextAtSize(emitLabel, 8)
    page.drawText(emitLabel, {
      x: pageW - 50 - emitW,
      y: 12,
      size: 8,
      font: helveticaFont,
      color: docOfficial,
    })

    // Generate PDF bytes
    const pdfBytes = await pdfDoc.save()
    return pdfBytes
  } catch (error) {
    logger.error('[PDF Generator] PDF generation failed', error)
    throw new Error('Failed to generate PDF')
  }
}

/** Données pour le bulletin PDF */
export interface BulletinPDFData {
  firstName: string
  lastName: string
  filiere?: string
  annee?: string
  modules: Array<{ moduleName: string; grades: number[]; average: number }>
  overallAverage: number | null
}

/**
 * Génère un PDF de bulletin (relevé de notes)
 */
export async function generateBulletinPDF(data: BulletinPDFData): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create()
  const pageW = 595.28
  const pageH = 841.89
  const page = pdfDoc.addPage([pageW, pageH])
  const helvetica = await pdfDoc.embedFont(StandardFonts.Helvetica)
  const helveticaBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold)
  const primary = rgb(37 / 255, 99 / 255, 235 / 255)
  const primarySoft = rgb(0.72, 0.82, 0.95)
  const textColor = rgb(0.14, 0.16, 0.2)
  const muted = rgb(0.45, 0.48, 0.52)
  const tableHeadBg = rgb(0.93, 0.95, 0.98)
  const ruleColor = rgb(0.82, 0.86, 0.92)
  const footerH = 42
  const marginX = 50

  page.drawRectangle({
    x: 0,
    y: pageH - 5,
    width: pageW,
    height: 5,
    color: primary,
  })
  page.drawRectangle({
    x: 0,
    y: pageH - 8,
    width: pageW,
    height: 3,
    color: primarySoft,
  })
  page.drawText('BoToSchool', {
    x: marginX,
    y: pageH - 24,
    size: 8.5,
    font: helveticaBold,
    color: muted,
  })

  let y = 768
  const lineHeight = 22

  page.drawText('BULLETIN DE NOTES', {
    x: marginX,
    y,
    size: 26,
    font: helveticaBold,
    color: primary,
  })
  y -= lineHeight * 2.2

  page.drawText(`${data.firstName} ${data.lastName}`, {
    x: marginX,
    y,
    size: 18,
    font: helveticaBold,
    color: textColor,
  })
  y -= lineHeight
  if (data.filiere || data.annee) {
    page.drawText([data.filiere, data.annee].filter(Boolean).join(' · ') || '', {
      x: marginX,
      y,
      size: 12,
      font: helvetica,
      color: muted,
    })
    y -= lineHeight * 1.6
  }

  page.drawLine({
    start: { x: marginX, y: y + 6 },
    end: { x: pageW - marginX, y: y + 6 },
    thickness: 0.9,
    color: ruleColor,
  })
  y -= 18

  const colModule = marginX
  const colNotes = 285
  const colMoy = 455
  const tableHead = 12
  const tableBody = 11
  const headBandH = lineHeight + 10
  page.drawRectangle({
    x: marginX - 4,
    y: y - 5,
    width: pageW - (marginX - 4) * 2,
    height: headBandH,
    color: tableHeadBg,
  })
  page.drawRectangle({
    x: marginX - 4,
    y: y - 5,
    width: 3.5,
    height: headBandH,
    color: primary,
  })
  page.drawText('Module', { x: colModule + 6, y, size: tableHead, font: helveticaBold, color: textColor })
  page.drawText('Notes', { x: colNotes, y, size: tableHead, font: helveticaBold, color: textColor })
  page.drawText('Moyenne', { x: colMoy, y, size: tableHead, font: helveticaBold, color: textColor })
  y -= lineHeight + 4
  page.drawLine({
    start: { x: marginX - 4, y: y + 10 },
    end: { x: pageW - marginX + 4, y: y + 10 },
    thickness: 0.75,
    color: ruleColor,
  })

  for (const mod of data.modules) {
    page.drawText(mod.moduleName.substring(0, 32), { x: colModule + 6, y, size: tableBody, font: helvetica, color: textColor })
    page.drawText(mod.grades.map((g) => g.toFixed(2)).join(' · '), { x: colNotes, y, size: tableBody, font: helvetica, color: textColor })
    page.drawText(`${mod.average.toFixed(2)} / 20`, { x: colMoy, y, size: tableBody, font: helvetica, color: textColor })
    y -= lineHeight
    page.drawLine({
      start: { x: marginX - 4, y: y + 10 },
      end: { x: pageW - marginX + 4, y: y + 10 },
      thickness: 0.35,
      color: rgb(0.9, 0.91, 0.93),
    })
  }

  y -= lineHeight * 0.5
  if (data.overallAverage != null) {
    page.drawRectangle({
      x: marginX - 4,
      y: y - 4,
      width: pageW - (marginX - 4) * 2,
      height: lineHeight + 8,
      color: rgb(0.96, 0.97, 1),
    })
    page.drawText('Moyenne générale', { x: colModule + 6, y, size: 13, font: helveticaBold, color: textColor })
    page.drawText(`${data.overallAverage.toFixed(2)} / 20`, { x: colMoy, y, size: 13, font: helveticaBold, color: primary })
    y -= lineHeight
  }

  const footerBg = rgb(0.97, 0.98, 1)
  page.drawRectangle({
    x: 0,
    y: 0,
    width: pageW,
    height: footerH,
    color: footerBg,
  })
  page.drawLine({
    start: { x: 0, y: footerH },
    end: { x: pageW, y: footerH },
    thickness: 0.75,
    color: ruleColor,
  })
  page.drawText('BoToSchool', {
    x: marginX,
    y: 26,
    size: 9,
    font: helveticaBold,
    color: primary,
  })
  const pageStr = 'Page 1 / 1'
  const psw = helvetica.widthOfTextAtSize(pageStr, 9)
  page.drawText(pageStr, {
    x: pageW - marginX - psw,
    y: 26,
    size: 9,
    font: helvetica,
    color: muted,
  })
  const genLine = `Relevé généré le ${new Date().toLocaleString('fr-FR', { dateStyle: 'long', timeStyle: 'short' })}`
  page.drawText(genLine, {
    x: marginX,
    y: 12,
    size: 8,
    font: helvetica,
    color: muted,
  })
  const conf = 'Document confidentiel - usage pédagogique et administratif'
  const cw = helvetica.widthOfTextAtSize(conf, 7.5)
  page.drawText(conf, {
    x: pageW - marginX - cw,
    y: 12,
    size: 7.5,
    font: helvetica,
    color: muted,
  })

  return pdfDoc.save()
}

/**
 * Génère un PDF de bulletin de classe (une page par étudiant)
 */
export async function generateClassBulletinPDF(
  className: string,
  studentsData: BulletinPDFData[]
): Promise<Uint8Array> {
  if (studentsData.length === 0) {
    const doc = await PDFDocument.create()
    const page = doc.addPage([595.28, 841.89])
    const helvetica = await doc.embedFont(StandardFonts.HelveticaBold)
    page.drawText(`Bulletin de la classe ${className}`, { x: 50, y: 400, size: 18, font: helvetica, color: rgb(0.2, 0.2, 0.2) })
    page.drawText('Aucun étudiant.', { x: 50, y: 370, size: 12, font: await doc.embedFont(StandardFonts.Helvetica), color: rgb(0.4, 0.4, 0.4) })
    return doc.save()
  }
  const mainDoc = await PDFDocument.create()
  for (const data of studentsData) {
    const oneBytes = await generateBulletinPDF(data)
    const onePdf = await PDFDocument.load(oneBytes)
    const [copiedPage] = await mainDoc.copyPages(onePdf, [0])
    mainDoc.addPage(copiedPage)
  }
  return mainDoc.save()
}

/**
 * Get verification URL for attestation
 */
export function getVerificationUrl(attestationId: number, baseUrl?: string): string {
  const base = baseUrl || process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'
  return `${base}/verify/attestation/${attestationId}`
}

/**
 * Generate and store attestation PDF
 */
export async function generateAndStoreAttestation(
  attestationId: number,
  options: PDFGenerationOptions = {}
): Promise<{ pdfBytes: Uint8Array; filePath: string }> {
  try {
    // Fetch attestation and student data
    const attestation = await prisma.attestationRequest.findUnique({
      where: { id: attestationId },
      include: {
        student: {
          select: {
            firstName: true,
            lastName: true,
            email: true,
            filiere: true,
            annee: true,
          },
        },
      },
    })

    if (!attestation) {
      throw new Error('Attestation not found')
    }

    // Prepare data
    const attestationData: AttestationData = {
      studentId: attestation.studentId,
      firstName: attestation.student.firstName,
      lastName: attestation.student.lastName,
      email: attestation.student.email,
      filiere: attestation.student.filiere,
      annee: attestation.student.annee,
      attestationId: attestation.id,
      createdAt: attestation.createdAt,
    }

    // Generate verification URL
    const verificationUrl = getVerificationUrl(attestationId)

    // Generate PDF
    const pdfBytes = await generateAttestationPDF(attestationData, {
      ...options,
      verificationUrl,
    })

    // Store PDF (for now, we'll store the path in DB, actual file storage can be added later)
    const fileName = `attestation-${attestationId}-${Date.now()}.pdf`
    const filePath = `/attestations/${fileName}`

    // Mettre à jour uniquement l'URL du PDF. Le statut reste EN_COURS jusqu'à validation par l'admin.
    await prisma.attestationRequest.update({
      where: { id: attestationId },
      data: { downloadUrl: filePath },
    })

    return { pdfBytes, filePath }
  } catch (error) {
    logger.error('[PDF Generator] Generate and store failed', error)
    throw error
  }
}

