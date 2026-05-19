-- Demandes d'inscription étudiant (formulaire public)

CREATE TABLE "student_enrollment_requests" (
    "id" SERIAL NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "firstName" TEXT NOT NULL,
    "lastName" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT,
    "fatherName" TEXT,
    "dateOfBirth" TIMESTAMP(3),
    "cin" TEXT,
    "address" TEXT,
    "postalCode" TEXT,
    "city" TEXT,
    "codeMassar" TEXT,
    "filiere" TEXT NOT NULL,
    "annee" TEXT NOT NULL,
    "tutorFullName" TEXT,
    "tutorPhone" TEXT,
    "parentEmail" TEXT,
    "applicantMessage" TEXT,
    "rejectionReason" TEXT,
    "reviewedByAdminId" INTEGER,
    "reviewedAt" TIMESTAMP(3),
    "createdStudentId" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "student_enrollment_requests_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "student_enrollment_requests_status_idx" ON "student_enrollment_requests"("status");
CREATE INDEX "student_enrollment_requests_email_idx" ON "student_enrollment_requests"("email");
CREATE INDEX "student_enrollment_requests_createdAt_idx" ON "student_enrollment_requests"("createdAt");

ALTER TABLE "student_enrollment_requests" ADD CONSTRAINT "student_enrollment_requests_reviewedByAdminId_fkey" FOREIGN KEY ("reviewedByAdminId") REFERENCES "admins"("id") ON DELETE SET NULL ON UPDATE CASCADE;
