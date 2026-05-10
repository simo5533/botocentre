/**
 * Régénère le client Prisma (équivalent fiable à `npx prisma generate`).
 * Sous Windows : en cas d’EPERM, arrêtez `npm run dev` puis lancez `npm run prisma:clean`.
 */
const { spawnSync } = require("child_process")
const path = require("path")
const { ensureDatabaseDirectUrl } = require("./prisma-env-fallback.cjs")

const root = path.join(__dirname, "..")

console.log("[prisma:regen] Génération du client Prisma…")
console.log("[prisma:regen] Astuce : arrêtez le serveur Next (`npm run dev`) si le fichier query_engine est verrouillé (EPERM).\n")

const res = spawnSync("npx prisma generate", {
  stdio: "inherit",
  cwd: root,
  shell: true,
  env: ensureDatabaseDirectUrl(process.env),
})

if (res.status !== 0) {
  console.error("\n[prisma:regen] Échec. Essayez dans l’ordre :")
  console.error("  1) Arrêter tous les processus Node / fermer l’IDE qui verrouille .prisma")
  console.error("  2) npm run prisma:clean")
  console.error("  3) npm run prisma:regen")
  process.exit(res.status ?? 1)
}

console.log("\n[prisma:regen] OK.")
console.log("[prisma:regen] Migrations : npm run prisma:migrate (local) ou npm run prisma:migrate:deploy (prod).\n")
process.exit(0)
