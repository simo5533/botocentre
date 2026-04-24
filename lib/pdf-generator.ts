/**
 * PDF Generator Service
 * 
 * Generates professional attestation PDFs with QR codes for verification
 */

import { PDFDocument, rgb, StandardFonts, PDFFont } from 'pdf-lib'
import QRCode from 'qrcode'
import { prisma } from './db'
import { logger } from './logger'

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
    language = 'fr',
  } = options

  try {
    // Create new PDF document
    const pdfDoc = await PDFDocument.create()

    // Add page (A4 size: 595.28 x 841.89 points)
    const page = pdfDoc.addPage([595.28, 841.89])

    // Load fonts
    const helveticaFont = await pdfDoc.embedFont(StandardFonts.Helvetica)
    const helveticaBoldFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold)

    // Colors
    const primaryColor = rgb(0.04, 0.14, 0.11) // #06231D
    const accentColor = rgb(0.89, 0.94, 0.15) // #E3EF26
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

    // School logo placeholder (center)
    page.drawText('EMSI', {
      x: 250,
      y: headerY + 40,
      size: 32,
      font: helveticaBoldFont,
      color: accentColor,
    })

    page.drawText('École Marocaine des Sciences de l\'Ingénieur', {
      x: 150,
      y: headerY + 15,
      size: 12,
      font: helveticaFont,
      color: rgb(1, 1, 1),
    })

    // Title
    const titleY = 650
    page.drawText('ATTESTATION DE SCOLARITÉ', {
      x: 150,
      y: titleY,
      size: 24,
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

    // Content section
    const contentStartY = 580
    const lineHeight = 25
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
      size: 11,
      font: helveticaFont,
      color: textColor,
    })

    currentY -= lineHeight * 2

    // Main text
    const mainText = `Je soussigné(e), Directeur(trice) de l'École Marocaine des Sciences de l'Ingénieur (EMSI), certifie que :`
    page.drawText(mainText, {
      x: 150,
      y: currentY,
      size: 11,
      font: helveticaFont,
      color: textColor,
    })

    currentY -= lineHeight * 2

    // Student information box
    const boxX = 150
    const boxY = currentY - 80
    const boxWidth = 295
    const boxHeight = 80

    page.drawRectangle({
      x: boxX,
      y: boxY,
      width: boxWidth,
      height: boxHeight,
      borderColor: lightGray,
      borderWidth: 1,
    })

    // Student details
    const studentInfoY = boxY + 55
    page.drawText('Nom et Prénom :', {
      x: boxX + 10,
      y: studentInfoY,
      size: 10,
      font: helveticaBoldFont,
      color: textColor,
    })
    page.drawText(`${data.firstName} ${data.lastName}`, {
      x: boxX + 100,
      y: studentInfoY,
      size: 10,
      font: helveticaFont,
      color: textColor,
    })

    page.drawText('Filière :', {
      x: boxX + 10,
      y: studentInfoY - 20,
      size: 10,
      font: helveticaBoldFont,
      color: textColor,
    })
    page.drawText(data.filiere, {
      x: boxX + 100,
      y: studentInfoY - 20,
      size: 10,
      font: helveticaFont,
      color: textColor,
    })

    page.drawText('Année :', {
      x: boxX + 10,
      y: studentInfoY - 40,
      size: 10,
      font: helveticaBoldFont,
      color: textColor,
    })
    page.drawText(data.annee, {
      x: boxX + 100,
      y: studentInfoY - 40,
      size: 10,
      font: helveticaFont,
      color: textColor,
    })

    currentY = boxY - lineHeight * 2

    // Certification text
    const certText = `est régulièrement inscrit(e) dans notre établissement pour l'année académique en cours.`
    page.drawText(certText, {
      x: 150,
      y: currentY,
      size: 11,
      font: helveticaFont,
      color: textColor,
    })

    currentY -= lineHeight * 3

    // Footer text
    const footerText = `La présente attestation est délivrée à l'intéressé(e) pour servir et valoir ce que de droit.`
    page.drawText(footerText, {
      x: 150,
      y: currentY,
      size: 10,
      font: helveticaFont,
      color: textColor,
      maxWidth: 295,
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
        page.drawText('Vérification:', {
          x: qrCodeX,
          y: qrCodeY - 15,
          size: 8,
          font: helveticaFont,
          color: textColor,
        })
      } catch (error) {
        logger.warn('[PDF Generator] QR code generation failed, continuing without QR code', error)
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
      size: 9,
      font: helveticaFont,
      color: textColor,
    })

    // Document ID (bottom)
    page.drawText(`Document ID: ${data.attestationId}`, {
      x: 150,
      y: 50,
      size: 8,
      font: helveticaFont,
      color: lightGray,
    })

    // Generate PDF bytes
    const pdfBytes = await pdfDoc.save()
    return pdfBytes
  } catch (error) {
    logger.error('[PDF Generator] PDF generation failed', error)
    throw new Error('Failed to generate PDF')
  }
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

    // Update attestation with download URL
    await prisma.attestationRequest.update({
      where: { id: attestationId },
      data: {
        downloadUrl: filePath,
        status: 'TERMINEE',
      },
    })

    return { pdfBytes, filePath }
  } catch (error) {
    logger.error('[PDF Generator] Generate and store failed', error)
    throw error
  }
}

