/**
 * Import EDT depuis Excel (CLI)
 * node scripts/with-prisma-env.cjs npx tsx scripts/import-edt-xlsx.ts [fichier.xlsx] [--dry-run]
 */
import { readFileSync, existsSync } from 'fs'
import { resolve, join, dirname } from 'path'
import { fileURLToPath } from 'url'
import { PrismaClient } from '@prisma/client'
import { importEdtFromExcelBuffer } from '../lib/edt-xlsx-import'

const __dirname = dirname(fileURLToPath(import.meta.url))
const defaultPath = join(__dirname, '..', 'data', 'EDT_2026_2027_COURS_OFFICIELS_COMPLEMENTS_CIBLES_1H30_FLE_MATHS.xlsx')

const args = process.argv.slice(2)
const dryRun = args.includes('--dry-run')
const fileArg = args.find((a) => !a.startsWith('--'))
const xlsxPath = resolve(fileArg || defaultPath)

async function main() {
  if (!existsSync(xlsxPath)) {
    console.error('Fichier introuvable:', xlsxPath)
    process.exit(1)
  }

  const buffer = readFileSync(xlsxPath)
  const prisma = new PrismaClient()

  try {
    const result = await importEdtFromExcelBuffer(prisma, buffer, { dryRun })
    console.log(dryRun ? '--- DRY RUN ---' : '--- IMPORT ---')
    for (const c of result.classes) {
      console.log(`${c.name}: ${c.slots} creneaux`)
    }
    console.log(`Total: ${result.created} creneaux, ${result.skipped} ignores`)
    if (result.warnings.length) {
      console.log('Avertissements:')
      result.warnings.slice(0, 10).forEach((w) => console.log(' -', w))
    }
  } finally {
    await prisma.$disconnect()
  }
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
