-- Informations complémentaires sur l'étudiant (dossier administratif)
ALTER TABLE "students" ADD COLUMN "fatherName" TEXT;
ALTER TABLE "students" ADD COLUMN "phone" TEXT;
ALTER TABLE "students" ADD COLUMN "address" TEXT;
ALTER TABLE "students" ADD COLUMN "dateOfBirth" TIMESTAMP(3);
