-- Liaison MASSAR : code élève + file de synchronisation

ALTER TABLE "students" ADD COLUMN "codeMassar" TEXT;

CREATE INDEX "students_codeMassar_idx" ON "students"("codeMassar");

CREATE TABLE "massar_sync_queue" (
    "id" SERIAL NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" INTEGER NOT NULL,
    "studentId" INTEGER NOT NULL,
    "payload" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "lastError" TEXT,
    "syncedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "massar_sync_queue_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "massar_sync_queue_status_createdAt_idx" ON "massar_sync_queue"("status", "createdAt");
CREATE INDEX "massar_sync_queue_entityType_entityId_idx" ON "massar_sync_queue"("entityType", "entityId");
CREATE INDEX "massar_sync_queue_studentId_idx" ON "massar_sync_queue"("studentId");

ALTER TABLE "massar_sync_queue" ADD CONSTRAINT "massar_sync_queue_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "students"("id") ON DELETE CASCADE ON UPDATE CASCADE;
