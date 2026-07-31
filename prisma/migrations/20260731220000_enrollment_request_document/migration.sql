-- Document joint à une demande d'inscription publique
ALTER TABLE "student_enrollment_requests" ADD COLUMN IF NOT EXISTS "documentUrl" TEXT;
ALTER TABLE "student_enrollment_requests" ADD COLUMN IF NOT EXISTS "documentFileName" TEXT;
