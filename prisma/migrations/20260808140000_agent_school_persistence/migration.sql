-- Foundation School + Admin.schoolId + Agent persistence
-- Isolation métier Student/paiements NON encore multi-école.

CREATE TABLE IF NOT EXISTS "schools" (
    "id" SERIAL NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "schools_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "schools_slug_key" ON "schools"("slug");

ALTER TABLE "admins" ADD COLUMN IF NOT EXISTS "schoolId" INTEGER;

CREATE INDEX IF NOT EXISTS "admins_schoolId_idx" ON "admins"("schoolId");

DO $$ BEGIN
  ALTER TABLE "admins" ADD CONSTRAINT "admins_schoolId_fkey"
    FOREIGN KEY ("schoolId") REFERENCES "schools"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

CREATE TABLE IF NOT EXISTS "agent_conversations" (
    "id" TEXT NOT NULL,
    "userId" INTEGER NOT NULL,
    "schoolId" INTEGER NOT NULL,
    "role" TEXT NOT NULL,
    "pathname" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "agent_conversations_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "agent_conversations_userId_schoolId_updatedAt_idx"
  ON "agent_conversations"("userId", "schoolId", "updatedAt");
CREATE INDEX IF NOT EXISTS "agent_conversations_schoolId_idx" ON "agent_conversations"("schoolId");

CREATE TABLE IF NOT EXISTS "agent_messages" (
    "id" TEXT NOT NULL,
    "conversationId" TEXT NOT NULL,
    "role" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "metaJson" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "agent_messages_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "agent_messages_conversationId_createdAt_idx"
  ON "agent_messages"("conversationId", "createdAt");

DO $$ BEGIN
  ALTER TABLE "agent_messages" ADD CONSTRAINT "agent_messages_conversationId_fkey"
    FOREIGN KEY ("conversationId") REFERENCES "agent_conversations"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

CREATE TABLE IF NOT EXISTS "pending_agent_actions" (
    "id" TEXT NOT NULL,
    "conversationId" TEXT NOT NULL,
    "userId" INTEGER NOT NULL,
    "schoolId" INTEGER NOT NULL,
    "role" TEXT NOT NULL,
    "toolName" TEXT NOT NULL,
    "argumentsJson" TEXT NOT NULL,
    "argumentsHash" TEXT NOT NULL,
    "humanSummary" TEXT NOT NULL,
    "riskLevel" INTEGER NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "confirmedAt" TIMESTAMP(3),
    "executedAt" TIMESTAMP(3),
    "idempotencyKey" TEXT NOT NULL,
    "resultJson" TEXT,
    "errorCode" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "pending_agent_actions_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "pending_agent_actions_idempotencyKey_key" ON "pending_agent_actions"("idempotencyKey");
CREATE INDEX IF NOT EXISTS "pending_agent_actions_userId_schoolId_status_idx"
  ON "pending_agent_actions"("userId", "schoolId", "status");
CREATE INDEX IF NOT EXISTS "pending_agent_actions_expiresAt_status_idx"
  ON "pending_agent_actions"("expiresAt", "status");

DO $$ BEGIN
  ALTER TABLE "pending_agent_actions" ADD CONSTRAINT "pending_agent_actions_conversationId_fkey"
    FOREIGN KEY ("conversationId") REFERENCES "agent_conversations"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

CREATE TABLE IF NOT EXISTS "agent_idempotency_records" (
    "key" TEXT NOT NULL,
    "schoolId" INTEGER NOT NULL,
    "userId" INTEGER NOT NULL,
    "toolName" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "resultJson" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "agent_idempotency_records_pkey" PRIMARY KEY ("key")
);

CREATE INDEX IF NOT EXISTS "agent_idempotency_records_schoolId_userId_toolName_idx"
  ON "agent_idempotency_records"("schoolId", "userId", "toolName");

INSERT INTO "schools" ("slug", "name", "isActive", "updatedAt")
SELECT 'default', 'BotoSchool', true, CURRENT_TIMESTAMP
WHERE NOT EXISTS (SELECT 1 FROM "schools" WHERE "slug" = 'default');
