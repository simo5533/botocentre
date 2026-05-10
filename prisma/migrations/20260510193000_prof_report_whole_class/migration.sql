-- Rapport prof : envoi possible à toute la classe (studentId optionnel)
ALTER TABLE "professor_student_reports" ADD COLUMN "isClassWide" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "professor_student_reports" ALTER COLUMN "studentId" DROP NOT NULL;
CREATE INDEX "professor_student_reports_classId_idx" ON "professor_student_reports"("classId");
