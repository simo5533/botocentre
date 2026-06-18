-- Lieu de naissance, nom de la mère, lien du tuteur
ALTER TABLE "students" ADD COLUMN "motherName" TEXT;
ALTER TABLE "students" ADD COLUMN "placeOfBirth" TEXT;
ALTER TABLE "students" ADD COLUMN "tutorRelation" TEXT;

ALTER TABLE "student_enrollment_requests" ADD COLUMN "motherName" TEXT;
ALTER TABLE "student_enrollment_requests" ADD COLUMN "placeOfBirth" TEXT;
ALTER TABLE "student_enrollment_requests" ADD COLUMN "tutorRelation" TEXT;
