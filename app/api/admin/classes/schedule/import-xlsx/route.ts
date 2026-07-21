/**
 * POST /api/admin/classes/schedule/import-xlsx
 * Importe classes, modules, professeurs et emploi du temps depuis Excel.
 */

import { readFileSync, existsSync } from 'fs'
import { join } from 'path'
import { type NextRequest } from 'next/server'
import { requireAdmin } from '@/lib/admin-auth'
import { successResponse, errorResponse } from '@/lib/api-response'
import { logger } from '@/lib/logger'
import { prisma } from '@/database/db'
import { importEdtFromExcelBuffer } from '@/lib/edt-xlsx-import'

export const runtime = 'nodejs'
export const maxDuration = 120

const BUNDLED_XLSX = join(
  process.cwd(),
  'data',
  'EDT_2026_2027_COURS_OFFICIELS_COMPLEMENTS_CIBLES_1H30_FLE_MATHS.xlsx'
)

function formatImportMessage(result: Awaited<ReturnType<typeof importEdtFromExcelBuffer>>) {
  const classHint = result.classes
    .map((c) => `${c.name}${c.filiere ? ` (${c.filiere})` : ''}`)
    .slice(0, 5)
    .join(', ')
  return [
    result.format ? `Format ${result.format}.` : '',
    `${result.created} créneau(x) importé(s) pour ${result.classes.length} classe(s)${classHint ? ` : ${classHint}` : ''}.`,
    `${result.modulesUpserted} module(s) mis à jour.`,
    `${result.professorsCreated} professeur(s) créé(s), ${result.professorsMatched} lien(s) prof sur les créneaux.`,
    result.classesCreated > 0 ? `${result.classesCreated} classe(s) créée(s).` : '',
    result.roomsCreated > 0 ? `${result.roomsCreated} salle(s) créée(s).` : '',
  ]
    .filter(Boolean)
    .join(' ')
}

async function runImport(buffer: Buffer) {
  const result = await importEdtFromExcelBuffer(prisma, buffer)

  if (result.created === 0) {
    const detail =
      result.warnings.slice(0, 5).join(' · ') ||
      `Format détecté : ${result.format ?? '?'}. Aucun créneau valide (vérifiez Classe / jours / horaires).`
    throw new Error(`Import impossible : 0 créneau créé. ${detail}`)
  }

  return result
}

/** POST multipart file ou JSON { useBundled: true } */
export async function POST(req: NextRequest) {
  try {
    await requireAdmin()

    const contentType = req.headers.get('content-type') ?? ''
    let buffer: Buffer

    if (contentType.includes('application/json')) {
      const body = (await req.json()) as { useBundled?: boolean }
      if (!body.useBundled) {
        return errorResponse('Envoyez un fichier Excel (multipart) ou { "useBundled": true }', 400)
      }
      if (!existsSync(BUNDLED_XLSX)) {
        return errorResponse('Fichier EDT embarqué introuvable sur le serveur.', 404)
      }
      buffer = readFileSync(BUNDLED_XLSX)
    } else {
      const form = await req.formData()
      const file = form.get('file')
      if (!file || !(file instanceof Blob)) {
        return errorResponse('Fichier Excel requis (champ "file")', 400)
      }

      const name = file instanceof File ? file.name : 'upload.xlsx'
      if (!/\.xlsx$/i.test(name) && !/\.xls$/i.test(name)) {
        return errorResponse('Format attendu : .xlsx ou .xls', 400)
      }

      buffer = Buffer.from(await file.arrayBuffer())
      if (buffer.length === 0) {
        return errorResponse('Fichier vide', 400)
      }
    }

    const result = await runImport(buffer)

    logger.info('[admin/classes/schedule/import-xlsx] Import OK', {
      created: result.created,
      classes: result.classes.length,
      modules: result.modulesUpserted,
      profs: result.professorsCreated,
      rooms: result.roomsCreated,
    })

    return successResponse({
      message: formatImportMessage(result),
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
