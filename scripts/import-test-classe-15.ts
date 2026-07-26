/**
 * CLI : npx tsx scripts/import-test-classe-15.ts [chemin.xlsx]
 */
import { config } from 'dotenv'
import { resolve } from 'path'
import { readFileSync, existsSync } from 'fs'

config({ path: resolve(process.cwd(), '.env.local') })
config({ path: resolve(process.cwd(), '.env') })

import { PrismaClient } from '@prisma/client'
import { importTestClasse15FromBuffer } from '../lib/import-test-classe-15'

async function main() {
  const arg = process.argv[2]
  const path =
    arg ||
    resolve(process.cwd(), 'data', 'BoToSchool-Donnees-Test-Classe-15.xlsx')
  if (!existsSync(path)) {
    console.error('Fichier introuvable:', path)
    process.exit(1)
  }
  const prisma = new PrismaClient()
  try {
    const result = await importTestClasse15FromBuffer(prisma, readFileSync(path))
    console.log(JSON.stringify(result, null, 2))
  } finally {
    await prisma.$disconnect()
  }
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
