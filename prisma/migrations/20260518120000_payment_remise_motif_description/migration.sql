-- Remise, motif et description sur les saisies de paiement mensuel

ALTER TABLE "student_monthly_payment_entries" ADD COLUMN "remise" DECIMAL(12,2);
ALTER TABLE "student_monthly_payment_entries" ADD COLUMN "motif" TEXT;
ALTER TABLE "student_monthly_payment_entries" ADD COLUMN "description" TEXT;
