/**
 * Normalise les URLs Postgres (Neon / Vercel) et assure DATABASE_DIRECT_URL.
 * - Retire channel_binding (souvent cause de P1001 sur Vercel).
 * - Dérive l’URL directe Neon depuis l’URL pooler (-pooler → hôte direct).
 */
function stripChannelBinding(url) {
  if (!url) return url
  return url
    .replace(/[?&]channel_binding=require/gi, "")
    .replace(/\?&/, "?")
    .replace(/\?$/, "")
}

/** Hôte Neon direct depuis URL pooler (ep-xxx-pooler.region → ep-xxx.region). */
function neonDirectFromPooler(url) {
  if (!url || !url.includes("-pooler.")) return null
  return stripChannelBinding(url.replace("-pooler.", "."))
}

function normalizeDatabaseUrl(url) {
  return stripChannelBinding((url || "").trim())
}

function ensureDatabaseDirectUrl(env) {
  const e = { ...env }
  const pool = normalizeDatabaseUrl(e.DATABASE_URL)
  let direct = normalizeDatabaseUrl(e.DATABASE_DIRECT_URL)

  if (pool) e.DATABASE_URL = pool

  if (!direct && pool) {
    direct = neonDirectFromPooler(pool) || pool
  } else if (direct && direct.includes("-pooler.")) {
    direct = neonDirectFromPooler(direct) || direct
  }

  if (direct) e.DATABASE_DIRECT_URL = direct
  return e
}

module.exports = {
  ensureDatabaseDirectUrl,
  neonDirectFromPooler,
  normalizeDatabaseUrl,
  stripChannelBinding,
}
