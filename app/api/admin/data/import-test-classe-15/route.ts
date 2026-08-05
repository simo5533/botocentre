/**
 * POST /api/admin/data/import-test-classe-15
 * Importe Excel Donnees-Test-Classe-15 (multipart file ou { useBundled: true })
 */

import { readFileSync, existsSync } from 'fs'
import { join } from 'path'
import { type NextRequest } from 'next/server'
import { requireAdmin } from '@/lib/admin-auth'
import { successResponse, errorResponse } from '@/lib/api-response'
import { logger } from '@/lib/logger'
import { prisma } from '@/database/db'
import { importTestClasse15FromBuffer } from '@/lib/import-test-classe-15'

export const runtime = 'nodejs'
export const maxDuration = 120

const BUNDLED = join(process.cwd(), 'data', 'BotoSchool-Donnees-Test-Classe-15.xlsx')

export async function POST(req: NextRequest) {
  try {
    await requireAdmin()

    const contentType = req.headers.get('content-type') ?? ''
    let buffer: Buffer

    if (contentType.includes('application/json')) {
      const body = (await req.json()) as { useBundled?: boolean }
      if (!body.useBundled) {
        return errorResponse('Envoyez un fichier Excel ou { "useBundled": true }', 400)
      }
      if (!existsSync(BUNDLED)) {
        return errorResponse('Fichier de test embarqué introuvable (data/BotoSchool-Donnees-Test-Classe-15.xlsx).', 404)
      }
      buffer = readFileSync(BUNDLED)
    } else {
      const form = await req.formData()
      const file = form.get('file')
      if (!file || !(file instanceof Blob)) {
        return errorResponse('Fichier Excel requis (champ "file")', 400)
      }
      const name = file instanceof File ? file.name : 'upload.xlsx'
      if (!/\.xlsx$/i.test(name) && !/\.xls$/i.test(name)) {
        return errorResponse('Format attendu : .xlsx', 400)
      }
      buffer = Buffer.from(await file.arrayBuffer())
      if (!buffer.length) return errorResponse('Fichier vide', 400)
    }

    const result = await importTestClasse15FromBuffer(prisma, buffer)

    logger.info('[admin/data/import-test-classe-15] OK', result)

    const message = [
      `Classe « ${result.className} » (id ${result.classId}).`,
      `${result.studentsCreated} élève(s) créé(s), ${result.professorsCreated} prof(s), ${result.parentsCreated} parent(s).`,
      `${result.roomsCreated} salle(s), ${result.modulesUpserted} module(s), ${result.slotsCreated} créneau(x).`,
      `${result.gradesCreated} note(s), ${result.paymentsCreated} paiement(s).`,
    ].join(' ')

    return successResponse({ message, ...result })
  } catch (e) {
    logger.error('[admin/data/import-test-classe-15] Error', { error: e })
    return errorResponse(e instanceof Error ? e.message : "Erreur lors de l'import des données de test", 500)
  }
}
