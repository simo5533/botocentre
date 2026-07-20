/**
 * POST /api/admin/classes/schedule/import-xlsx
 * Importe l'emploi du temps depuis un fichier Excel (feuille DATA_COURS).
 */

import { type NextRequest } from 'next/server'
import { requireAdmin } from '@/lib/admin-auth'
import { successResponse, errorResponse } from '@/lib/api-response'
import { logger } from '@/lib/logger'
import { prisma } from '@/database/db'
import { importEdtFromExcelBuffer } from '@/lib/edt-xlsx-import'

export const maxDuration = 120

export async function POST(req: NextRequest) {
  try {
    await requireAdmin()

    const form = await req.formData()
    const file = form.get('file')
    if (!file || !(file instanceof Blob)) {
      return errorResponse('Fichier Excel requis (champ "file")', 400)
    }

    const name = file instanceof File ? file.name : 'upload.xlsx'
    if (!/\.xlsx$/i.test(name) && !/\.xls$/i.test(name)) {
      return errorResponse('Format attendu : .xlsx ou .xls', 400)
    }

    const buffer = Buffer.from(await file.arrayBuffer())
    if (buffer.length === 0) {
      return errorResponse('Fichier vide', 400)
    }

    const result = await importEdtFromExcelBuffer(prisma, buffer)

    logger.info('[admin/classes/schedule/import-xlsx] Import OK', {
      created: result.created,
      classes: result.classes.length,
    })

    return successResponse({
      message: `${result.created} créneau(x) importé(s) pour ${result.classes.length} classe(s).`,
      ...result,
    })
  } catch (error) {
    logger.error('[admin/classes/schedule/import-xlsx] POST Error', { error })
    return errorResponse(
      error instanceof Error ? error.message : "Erreur lors de l'import de l'emploi du temps",
      500
    )
  }
}
