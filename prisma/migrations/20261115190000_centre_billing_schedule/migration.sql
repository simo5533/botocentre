-- AlterTable
ALTER TABLE "student_monthly_payment_entries" ADD COLUMN     "centreInvoiceId" INTEGER,
ADD COLUMN     "receiptNumber" TEXT,
ADD COLUMN     "requestKey" TEXT;

-- AlterTable
ALTER TABLE "classes" ADD COLUMN     "schoolYear" TEXT,
ADD COLUMN     "sessionMinutes" INTEGER NOT NULL DEFAULT 60,
ADD COLUMN     "weeklySessions" INTEGER NOT NULL DEFAULT 2;

-- CreateTable
CREATE TABLE "centre_invoices" (
    "id" SERIAL NOT NULL,
    "studentId" INTEGER NOT NULL,
    "enrollmentId" INTEGER NOT NULL,
    "yearMonth" TEXT NOT NULL,
    "subjectName" TEXT NOT NULL,
    "amount" DECIMAL(12,2) NOT NULL,
    "dueDate" TIMESTAMP(3) NOT NULL,
    "cancelledAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "centre_invoices_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "centre_payment_reminders" (
    "id" SERIAL NOT NULL,
    "invoiceId" INTEGER NOT NULL,
    "stage" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "centre_payment_reminders_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "centre_payment_allocations" (
    "id" SERIAL NOT NULL,
    "paymentId" INTEGER NOT NULL,
    "invoiceId" INTEGER NOT NULL,
    "amount" DECIMAL(12,2) NOT NULL,
    "remise" DECIMAL(12,2) NOT NULL,

    CONSTRAINT "centre_payment_allocations_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "centre_invoices_studentId_yearMonth_idx" ON "centre_invoices"("studentId", "yearMonth");

-- CreateIndex
CREATE INDEX "centre_invoices_dueDate_idx" ON "centre_invoices"("dueDate");

-- CreateIndex
CREATE UNIQUE INDEX "centre_invoices_enrollmentId_yearMonth_key" ON "centre_invoices"("enrollmentId", "yearMonth");

-- CreateIndex
CREATE UNIQUE INDEX "centre_payment_reminders_invoiceId_stage_key" ON "centre_payment_reminders"("invoiceId", "stage");

-- CreateIndex
CREATE INDEX "centre_payment_allocations_invoiceId_idx" ON "centre_payment_allocations"("invoiceId");

-- CreateIndex
CREATE UNIQUE INDEX "centre_payment_allocations_paymentId_invoiceId_key" ON "centre_payment_allocations"("paymentId", "invoiceId");

-- CreateIndex
CREATE UNIQUE INDEX "student_monthly_payment_entries_receiptNumber_key" ON "student_monthly_payment_entries"("receiptNumber");

-- CreateIndex
CREATE UNIQUE INDEX "student_monthly_payment_entries_requestKey_key" ON "student_monthly_payment_entries"("requestKey");

-- CreateIndex
CREATE INDEX "student_monthly_payment_entries_centreInvoiceId_idx" ON "student_monthly_payment_entries"("centreInvoiceId");

-- AddForeignKey
ALTER TABLE "student_monthly_payment_entries" ADD CONSTRAINT "student_monthly_payment_entries_centreInvoiceId_fkey" FOREIGN KEY ("centreInvoiceId") REFERENCES "centre_invoices"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "centre_invoices" ADD CONSTRAINT "centre_invoices_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "students"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "centre_invoices" ADD CONSTRAINT "centre_invoices_enrollmentId_fkey" FOREIGN KEY ("enrollmentId") REFERENCES "student_subject_enrollments"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "centre_payment_reminders" ADD CONSTRAINT "centre_payment_reminders_invoiceId_fkey" FOREIGN KEY ("invoiceId") REFERENCES "centre_invoices"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "centre_payment_allocations" ADD CONSTRAINT "centre_payment_allocations_paymentId_fkey" FOREIGN KEY ("paymentId") REFERENCES "student_monthly_payment_entries"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "centre_payment_allocations" ADD CONSTRAINT "centre_payment_allocations_invoiceId_fkey" FOREIGN KEY ("invoiceId") REFERENCES "centre_invoices"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

