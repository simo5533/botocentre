/**
 * Supprime le cache du client Prisma puis régénère (utile après EPERM / client corrompu).
 */
const fs = require("fs")
const path = require("path")
const { spawnSync } = require("child_process")
const { ensureDatabaseDirectUrl } = require("./prisma-env-fallback.cjs")

const root = path.join(__dirname, "..")
const prismaCache = path.join(root, "node_modules", ".prisma")

console.log("[prisma:clean] Suppression du dossier :", prismaCache)
try {
  fs.rmSync(prismaCache, { recursive: true, force: true })
  console.log("[prisma:clean] Cache .prisma supprimé.\n")
} catch (e) {
  console.warn("[prisma:clean] Impossible de tout supprimer (fichier verrouillé ?) :", e && e.message ? e.message : e)
  console.warn("[prisma:clean] Fermez `npm run dev` et réessayez.\n")
}

const res = spawnSync("npx prisma generate", {
  stdio: "inherit",
  cwd: root,
  shell: true,
  env: ensureDatabaseDirectUrl(process.env),
})

if (res.status !== 0) {
  console.error("\n[prisma:clean] prisma generate a échoué.")
  process.exit(res.status ?? 1)
}
console.log("\n[prisma:clean] Terminé.\n")
process.exit(0)
