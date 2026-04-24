/**
 * Database Connection Check Script
 * 
 * Verifies database connection and Prisma Client generation
 */

import { prisma } from '../lib/db'

async function checkDatabase() {
  console.log('🔍 Checking database connection...\n')

  try {
    // Test connection
    await prisma.$connect()
    console.log('✅ Database connection: OK')

    // Check if models are available
    const models = {
      Student: 'student' in prisma,
      Admin: 'admin' in prisma,
      AttestationRequest: 'attestationRequest' in prisma,
      ChatMessage: 'chatMessage' in prisma,
      KnowledgeDocument: 'knowledgeDocument' in prisma,
      KnowledgeChunk: 'knowledgeChunk' in prisma,
      AuditLog: 'auditLog' in prisma || (prisma as any).auditLog !== undefined,
    }

    console.log('\n📊 Prisma Models:')
    for (const [model, available] of Object.entries(models)) {
      console.log(`  ${available ? '✅' : '❌'} ${model}`)
    }

    // Count records
    console.log('\n📈 Database Records:')
    try {
      const counts = await Promise.all([
        prisma.student.count().catch(() => 0),
        prisma.admin.count().catch(() => 0),
        prisma.attestationRequest.count().catch(() => 0),
        prisma.chatMessage.count().catch(() => 0),
        prisma.knowledgeDocument.count().catch(() => 0),
        prisma.knowledgeChunk.count().catch(() => 0),
        (prisma as any).auditLog?.count().catch(() => 0) || Promise.resolve(0),
      ])

      console.log(`  Students: ${counts[0]}`)
      console.log(`  Admins: ${counts[1]}`)
      console.log(`  Attestations: ${counts[2]}`)
      console.log(`  Chat Messages: ${counts[3]}`)
      console.log(`  Knowledge Documents: ${counts[4]}`)
      console.log(`  Knowledge Chunks: ${counts[5]}`)
      console.log(`  Audit Logs: ${counts[6]}`)
    } catch (error) {
      console.log('  ⚠️  Could not count records (models may not exist yet)')
    }

    // Test query
    try {
      await prisma.$queryRaw`SELECT 1`
      console.log('\n✅ Query test: OK')
    } catch (error) {
      console.log('\n❌ Query test: FAILED')
      throw error
    }

    console.log('\n✨ Database check completed successfully!')
  } catch (error) {
    console.error('\n❌ Database check failed:')
    console.error(error instanceof Error ? error.message : String(error))
    console.error('\n💡 Troubleshooting:')
    console.error('  1. Ensure PostgreSQL is running: docker-compose up -d')
    console.error('  2. Check DATABASE_URL in .env file')
    console.error('  3. Run: npx prisma generate')
    console.error('  4. Run: npx prisma migrate dev')
    if (typeof process !== 'undefined' && process.exit) {
      process.exit(1)
    }
  } finally {
    await prisma.$disconnect()
  }
}

checkDatabase()

