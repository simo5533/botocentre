const { spawnSync } = require("child_process")
const { ensureDatabaseDirectUrl } = require("./prisma-env-fallback.cjs")

const env = ensureDatabaseDirectUrl(process.env)
const dbUrl = (env.DATABASE_URL || "").trim()
const directUrl = (env.DATABASE_DIRECT_URL || "").trim()

// Neon pooler ne supporte pas bien le verrou advisory de Prisma migrate deploy.
const usingPoolerAsDirect = directUrl.includes("-pooler.")

if (!directUrl) {
  console.warn("[prisma-safe-migrate] DATABASE_DIRECT_URL manquante: migration ignorée pendant build.")
  process.exit(0)
}

if (usingPoolerAsDirect) {
  console.warn(
    "[prisma-safe-migrate] DATABASE_DIRECT_URL pointe vers un pooler Neon (-pooler): migration ignorée pour éviter P1002.",
  )
  if (dbUrl && !dbUrl.includes("-pooler.")) {
    console.warn("[prisma-safe-migrate] DATABASE_URL semble directe: configurez DATABASE_DIRECT_URL avec cette valeur.")
  }
  process.exit(0)
}

const r = spawnSync("npx prisma migrate deploy", {
  env,
  stdio: "inherit",
  shell: true,
})

process.exit(r.status === null ? 1 : r.status ?? 0)

