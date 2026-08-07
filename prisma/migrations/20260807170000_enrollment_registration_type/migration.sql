-- Type de parcours d'inscription (école vs application)
ALTER TABLE "student_enrollment_requests"
  ADD COLUMN IF NOT EXISTS "registrationType" TEXT NOT NULL DEFAULT 'school';

CREATE INDEX IF NOT EXISTS "student_enrollment_requests_registrationType_idx"
  ON "student_enrollment_requests"("registrationType");
