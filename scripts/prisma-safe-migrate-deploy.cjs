const { spawnSync } = require("child_process")
const { ensureDatabaseDirectUrl } = require("./prisma-env-fallback.cjs")

const MAX_ATTEMPTS = Number(process.env.PRISMA_MIGRATE_RETRIES || "4")
const RETRY_DELAY_MS = Number(process.env.PRISMA_MIGRATE_RETRY_MS || "8000")

function sleep(ms) {
  const end = Date.now() + ms
  while (Date.now() < end) {
    /* sync wait — court, uniquement pendant migrate deploy */
  }
}

function runMigrateDeploy(env) {
  return spawnSync("npx prisma migrate deploy", {
    env,
    encoding: "utf8",
    shell: true,
  })
}

function isUnreachableError(output) {
  const text = String(output || "")
  return (
    text.includes("P1001") ||
    text.includes("Can't reach database server") ||
    text.includes("Connection timed out") ||
    text.includes("ECONNREFUSED") ||
    text.includes("ENOTFOUND")
  )
}

const env = ensureDatabaseDirectUrl(process.env)
const dbUrl = (env.DATABASE_URL || "").trim()
const directUrl = (env.DATABASE_DIRECT_URL || "").trim()

if (!directUrl) {
  console.warn("[prisma-safe-migrate] DATABASE_DIRECT_URL manquante : migration ignorée pendant le build.")
  process.exit(0)
}

if (directUrl.includes("-pooler.")) {
  console.error(
    "[prisma-safe-migrate] DATABASE_DIRECT_URL utilise encore le pooler Neon (-pooler).",
  )
  console.error(
    "  Sur Vercel : DATABASE_URL = URL « pooled », DATABASE_DIRECT_URL = même hôte SANS « -pooler » (onglet Connection details → Direct).",
  )
  process.exit(1)
}

if (!dbUrl) {
  console.warn("[prisma-safe-migrate] DATABASE_URL manquante : migration ignorée.")
  process.exit(0)
}

if (process.env.SKIP_PRISMA_MIGRATE === "1" || process.env.SKIP_PRISMA_MIGRATE === "true") {
  console.warn("[prisma-safe-migrate] SKIP_PRISMA_MIGRATE=1 : migrations ignorées.")
  process.exit(0)
}

let lastOutput = ""

for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
  if (attempt > 1) {
    console.warn(
      `[prisma-safe-migrate] Nouvelle tentative ${attempt}/${MAX_ATTEMPTS} dans ${RETRY_DELAY_MS}ms (Neon peut être en veille)…`,
    )
    sleep(RETRY_DELAY_MS)
  }

  const r = runMigrateDeploy(env)
  const output = `${r.stdout || ""}\n${r.stderr || ""}`
  lastOutput = output

  if (r.stdout) process.stdout.write(r.stdout)
  if (r.stderr) process.stderr.write(r.stderr)

  if (r.status === 0) {
    if (attempt > 1) {
      console.log("[prisma-safe-migrate] Migrations appliquées après reconnexion.")
    }
    process.exit(0)
  }

  if (!isUnreachableError(output) || attempt === MAX_ATTEMPTS) {
    break
  }
}

console.error("\n[prisma-safe-migrate] Échec de connexion à la base (P1001 / timeout).")
console.error("Vérifications Vercel + Neon :")
console.error("  1. Projet Neon actif (console.neon.tech) — réveillez la base si elle est suspendue.")
console.error("  2. DATABASE_URL = connection string « Pooled » (avec -pooler dans l’hôte).")
console.error("  3. DATABASE_DIRECT_URL = connection string « Direct » (SANS -pooler).")
console.error("  4. Retirez channel_binding=require des URLs si présent.")
console.error("  5. IP allowlist Neon : autoriser toutes les IP ou inclure Vercel.")
console.error(
  "  6. Après correction : redéployez, ou lancez localement npm run prisma:migrate:deploy avec les mêmes variables.",
)
if (lastOutput.trim()) {
  console.error("\n--- Dernière sortie Prisma ---\n" + lastOutput.trim().slice(-2000))
}

process.exit(1)
