const { spawnSync } = require("child_process")
const { ensureDatabaseDirectUrl } = require("./prisma-env-fallback.cjs")

const args = process.argv.slice(2)
if (args.length === 0) {
  console.error("Usage: node scripts/with-prisma-env.cjs <command> [args...]")
  process.exit(1)
}

const env = ensureDatabaseDirectUrl(process.env)
const r = spawnSync(args[0], args.slice(1), { env, stdio: "inherit", shell: true })
process.exit(r.status === null ? 1 : r.status ?? 0)
