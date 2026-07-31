-- Frais d'inscription et de transport par élève (trésorerie)
ALTER TABLE "students" ADD COLUMN IF NOT EXISTS "inscriptionFee" DECIMAL(12,2);
ALTER TABLE "students" ADD COLUMN IF NOT EXISTS "inscriptionFeePaid" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "students" ADD COLUMN IF NOT EXISTS "transportFee" DECIMAL(12,2);
ALTER TABLE "students" ADD COLUMN IF NOT EXISTS "transportFeePaid" BOOLEAN NOT NULL DEFAULT false;
