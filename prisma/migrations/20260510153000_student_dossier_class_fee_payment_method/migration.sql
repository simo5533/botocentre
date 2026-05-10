-- Dossier élève (immatriculation, CIN, adresse postale, tuteur)
ALTER TABLE "students" ADD COLUMN "registrationNumber" TEXT;
ALTER TABLE "students" ADD COLUMN "cin" TEXT;
ALTER TABLE "students" ADD COLUMN "postalCode" TEXT;
ALTER TABLE "students" ADD COLUMN "city" TEXT;
ALTER TABLE "students" ADD COLUMN "tutorFullName" TEXT;
ALTER TABLE "students" ADD COLUMN "tutorPhone" TEXT;

-- Montant mensuel de référence par classe (MAD)
ALTER TABLE "classes" ADD COLUMN "referenceMonthlyFee" DECIMAL(12,2);

-- Mode de règlement par ligne d'historique de paiement
ALTER TABLE "student_monthly_payment_entries" ADD COLUMN "paymentMethod" TEXT;
