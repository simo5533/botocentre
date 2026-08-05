/**
 * Normalisation de la graphie officielle « BotoSchool » et du terme métier « Élève ».
 *
 * - Marque : appliquée aux sources TS/TSX/CSS.
 * - Terminologie : limitée aux fichiers TSX (texte d'interface), pour ne pas
 *   toucher aux listes de mots-clés de recherche de l'assistant (fichiers .ts).
 */

import { readFileSync, writeFileSync } from "node:fs"
import { readdirSync, statSync } from "node:fs"
import { join, extname } from "node:path"

const ROOT = process.cwd()
const SKIP_DIRS = new Set(["node_modules", ".next", ".git", "dist", "build", "coverage", "docs", "scripts"])

const BRAND_RULES = [
  [/BoTo School/g, "BotoSchool"],
  [/BoToSchool/g, "BotoSchool"],
  [/Botoschool/g, "BotoSchool"],
]

const TERM_RULES = [
  [/ÉTUDIANTS(?![A-ZÀ-Þa-zà-ÿ])/g, "ÉLÈVES"],
  [/ÉTUDIANT(?![A-ZÀ-Þa-zà-ÿ])/g, "ÉLÈVE"],
  [/Étudiants(?![a-zà-ÿ])/g, "Élèves"],
  [/Étudiant(?![a-zà-ÿ])/g, "Élève"],
  [/étudiants(?![a-zà-ÿ])/g, "élèves"],
  [/étudiant(?![a-zà-ÿ])/g, "élève"],
]

function walk(dir, files = []) {
  for (const entry of readdirSync(dir)) {
    if (SKIP_DIRS.has(entry)) continue
    const full = join(dir, entry)
    if (statSync(full).isDirectory()) walk(full, files)
    else files.push(full)
  }
  return files
}

let brandCount = 0
let termCount = 0
const touched = new Set()

for (const file of walk(ROOT)) {
  const ext = extname(file)
  if (![".ts", ".tsx", ".css"].includes(ext)) continue

  const original = readFileSync(file, "utf8")
  let next = original

  for (const [pattern, replacement] of BRAND_RULES) {
    const matches = next.match(pattern)
    if (matches) {
      brandCount += matches.length
      next = next.replace(pattern, replacement)
    }
  }

  if (ext === ".tsx") {
    for (const [pattern, replacement] of TERM_RULES) {
      const matches = next.match(pattern)
      if (matches) {
        termCount += matches.length
        next = next.replace(pattern, replacement)
      }
    }
  }

  if (next !== original) {
    writeFileSync(file, next, "utf8")
    touched.add(file.replace(ROOT, "").replace(/\\/g, "/"))
  }
}

console.log(`Marque normalisée : ${brandCount} occurrence(s)`)
console.log(`Terminologie « élève » : ${termCount} occurrence(s)`)
console.log(`Fichiers modifiés : ${touched.size}`)
for (const file of [...touched].sort()) console.log(`  ${file}`)
