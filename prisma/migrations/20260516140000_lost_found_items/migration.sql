-- Objets perdus / trouvés

CREATE TABLE "lost_found_items" (
    "id" SERIAL NOT NULL,
    "kind" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'OPEN',
    "title" TEXT NOT NULL,
    "description" TEXT,
    "category" TEXT,
    "location" TEXT,
    "foundDate" TIMESTAMP(3),
    "parentId" INTEGER,
    "studentId" INTEGER,
    "registeredByAdminId" INTEGER,
    "contactName" TEXT,
    "contactEmail" TEXT,
    "contactPhone" TEXT,
    "adminNotes" TEXT,
    "returnedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "lost_found_items_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "lost_found_items_kind_status_idx" ON "lost_found_items"("kind", "status");
CREATE INDEX "lost_found_items_parentId_idx" ON "lost_found_items"("parentId");
CREATE INDEX "lost_found_items_studentId_idx" ON "lost_found_items"("studentId");
CREATE INDEX "lost_found_items_createdAt_idx" ON "lost_found_items"("createdAt");

ALTER TABLE "lost_found_items" ADD CONSTRAINT "lost_found_items_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "parents"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "lost_found_items" ADD CONSTRAINT "lost_found_items_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "students"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "lost_found_items" ADD CONSTRAINT "lost_found_items_registeredByAdminId_fkey" FOREIGN KEY ("registeredByAdminId") REFERENCES "admins"("id") ON DELETE SET NULL ON UPDATE CASCADE;
