-- Paiements mensuels par élève (historique : une ligne par saisie)
CREATE TABLE "student_monthly_payment_entries" (
    "id" SERIAL NOT NULL,
    "studentId" INTEGER NOT NULL,
    "yearMonth" TEXT NOT NULL,
    "amount" DECIMAL(12,2) NOT NULL,
    "note" TEXT,
    "adminId" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "student_monthly_payment_entries_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "student_monthly_payment_entries_studentId_yearMonth_idx" ON "student_monthly_payment_entries"("studentId", "yearMonth");
CREATE INDEX "student_monthly_payment_entries_yearMonth_createdAt_idx" ON "student_monthly_payment_entries"("yearMonth", "createdAt");

ALTER TABLE "student_monthly_payment_entries" ADD CONSTRAINT "student_monthly_payment_entries_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "students"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "student_monthly_payment_entries" ADD CONSTRAINT "student_monthly_payment_entries_adminId_fkey" FOREIGN KEY ("adminId") REFERENCES "admins"("id") ON DELETE SET NULL ON UPDATE CASCADE;
