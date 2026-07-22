/**
 * Extrait les exports des modules lib/ + ai/ pour la doc PDF grand format.
 */
import { readdirSync, readFileSync, writeFileSync, existsSync, statSync } from 'fs'
import { join, relative, extname } from 'path'
import { fileURLToPath } from 'url'
import { dirname } from 'path'

const __dirname = dirname(fileURLToPath(import.meta.url))
const root = join(__dirname, '..')

function walk(dir, acc = []) {
  if (!existsSync(dir)) return acc
  for (const name of readdirSync(dir)) {
    if (['node_modules', '.next', '.git', '__tests__'].includes(name)) continue
    const p = join(dir, name)
    const st = statSync(p)
    if (st.isDirectory()) walk(p, acc)
    else if (/\.(ts|tsx)$/.test(name)) acc.push(p)
  }
  return acc
}

function classify(rel) {
  if (/auth|csrf|2fa|rbac|session|token|admin-auth|parent-auth|prof-auth|driver-auth/i.test(rel))
    return 'auth'
  if (/schedule|edt|room|professor-modules|school-levels/i.test(rel)) return 'edt'
  if (/bulletin|student-average|pdf-generator/i.test(rel)) return 'bulletin'
  if (/payment|treasury/i.test(rel)) return 'payments'
  if (
    /ai-|openai|chat|rag|assistant|fallback|conversation|voice|tts|stt|embedding|chunk|ingest|retriev|portal-guide|admin-portal|ai\//i.test(
      rel,
    )
  )
    return 'ia'
  if (/transport|haversine|osm/i.test(rel)) return 'transport'
  if (/canteen|garde-dejeuner/i.test(rel)) return 'cantine'
  if (
    /orientation|gallery|lost-found|massar|archive|attestation|enrollment|association|class-roster|fin-annee|school-year|orientation-rules/i.test(
      rel,
    )
  )
    return 'autre_metier'
  return 'util'
}

const EXPORT_RE =
  /^export (?:async )?function ([A-Za-z0-9_]+)|^export const ([A-Za-z0-9_]+)\s*=|^export class ([A-Za-z0-9_]+)|^export (?:type|interface) ([A-Za-z0-9_]+)/gm

function extractExports(txt) {
  const out = []
  let m
  const r = new RegExp(EXPORT_RE.source, 'gm')
  while ((m = r.exec(txt))) {
    out.push(m[1] || m[2] || m[3] || m[4])
  }
  return [...new Set(out)]
}

const files = [...walk(join(root, 'lib')), ...walk(join(root, 'ai'))]
const out = {}
for (const f of files) {
  const rel = relative(root, f).split('\\').join('/')
  const txt = readFileSync(f, 'utf8')
  const exports = extractExports(txt)
  const g = classify(rel)
  if (!out[g]) out[g] = []
  // first meaningful comment line
  const header = (txt.match(/^\/\*\*([\s\S]*?)\*\//) || [])[1]
  const purpose = header
    ? header
        .replace(/\*/g, '')
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean)
        .slice(0, 2)
        .join(' ')
        .slice(0, 180)
    : ''
  out[g].push({ file: rel, purpose, exports })
}

for (const g of Object.keys(out)) {
  out[g].sort((a, b) => a.file.localeCompare(b.file))
}

const dest = join(root, 'scripts', '_doc-inventory.json')
writeFileSync(dest, JSON.stringify({ generatedAt: new Date().toISOString(), counts: Object.fromEntries(Object.entries(out).map(([k, v]) => [k, v.length])), modules: out }, null, 2))
console.log('Wrote', dest)
console.log(Object.fromEntries(Object.entries(out).map(([k, v]) => [k, v.length])))
