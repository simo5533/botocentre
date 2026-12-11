// Integration checks run only against a disposable schema on local PostgreSQL.
const { spawnSync } = require('node:child_process')
const { PrismaClient } = require('@prisma/client')
async function main() {
  const url = new URL(process.env.DATABASE_URL)
  if (!['localhost', '127.0.0.1', '::1'].includes(url.hostname))
    throw new Error('Tests require a local PostgreSQL URL')
  const schema = `centre_test_${Date.now()}`
  url.searchParams.set('schema', schema)
  const env = {
    ...process.env,
    DATABASE_URL: url.toString(),
    DATABASE_DIRECT_URL: url.toString(),
    NODE_ENV: 'test',
  }
  try {
    for (const args of [
      ['node_modules/prisma/build/index.js', 'db', 'push', '--skip-generate'],
      ['--import', 'tsx', 'scripts/test-centre-integration.ts'],
    ]) {
      const result = spawnSync(process.execPath, args, { env, stdio: 'inherit', timeout: 180000 })
      if (result.status !== 0)
        throw new Error(`Integration step failed: ${result.error?.message ?? result.status}`)
    }
  } finally {
    if (!/^centre_test_\d+$/.test(schema)) throw new Error('Invalid disposable schema')
    const client = new PrismaClient({ datasources: { db: { url: url.toString() } } })
    try {
      await client.$executeRawUnsafe(`DROP SCHEMA IF EXISTS "${schema}" CASCADE`)
    } finally {
      await client.$disconnect()
    }
  }
}
main().catch(e => {
  console.error(e.message)
  process.exitCode = 1
})
