-- Garde Déjeuner : inscriptions et paiements mensuels
CREATE TABLE "lunch_guard_enrollments" (
    "id" SERIAL NOT NULL,
    "studentId" INTEGER NOT NULL,
    "startDate" DATE NOT NULL,
    "monthlyFee" DECIMAL(12,2) NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "lunch_guard_enrollments_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "lunch_guard_enrollments_studentId_key" ON "lunch_guard_enrollments"("studentId");
CREATE INDEX "lunch_guard_enrollments_active_idx" ON "lunch_guard_enrollments"("active");
CREATE INDEX "lunch_guard_enrollments_startDate_idx" ON "lunch_guard_enrollments"("startDate");

ALTER TABLE "lunch_guard_enrollments" ADD CONSTRAINT "lunch_guard_enrollments_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "students"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "lunch_guard_payments" (
    "id" SERIAL NOT NULL,
    "studentId" INTEGER NOT NULL,
    "yearMonth" TEXT NOT NULL,
    "amount" DECIMAL(12,2) NOT NULL,
    "adminId" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "lunch_guard_payments_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "lunch_guard_payments_studentId_yearMonth_idx" ON "lunch_guard_payments"("studentId", "yearMonth");
CREATE INDEX "lunch_guard_payments_yearMonth_createdAt_idx" ON "lunch_guard_payments"("yearMonth", "createdAt");

ALTER TABLE "lunch_guard_payments" ADD CONSTRAINT "lunch_guard_payments_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "students"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "lunch_guard_payments" ADD CONSTRAINT "lunch_guard_payments_adminId_fkey" FOREIGN KEY ("adminId") REFERENCES "admins"("id") ON DELETE SET NULL ON UPDATE CASCADE;
