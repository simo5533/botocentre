/**
 * Si DATABASE_DIRECT_URL est absent (ex. Vercel avec une seule variable Neon),
 * le duplique depuis DATABASE_URL pour satisfaire prisma/schema.prisma (directUrl).
 * Les migrations sur pooler peuvent encore provoquer P1002 : préférez une URL directe Neon dédiée.
 */
function ensureDatabaseDirectUrl(env) {
  const e = { ...env }
  const direct = (e.DATABASE_DIRECT_URL || "").trim()
  const pool = (e.DATABASE_URL || "").trim()
  if (!direct && pool) {
    e.DATABASE_DIRECT_URL = pool
  }
  return e
}

module.exports = { ensureDatabaseDirectUrl }
