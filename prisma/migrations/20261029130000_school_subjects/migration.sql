-- Catalogue des matières et inscriptions explicites par matière et période scolaire.

CREATE TABLE "school_subjects" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "archivedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "school_subjects_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "school_subjects_name_key" ON "school_subjects"("name");
CREATE INDEX "school_subjects_active_idx" ON "school_subjects"("active");

CREATE TABLE "school_subject_offers" (
    "id" SERIAL NOT NULL,
    "subjectId" INTEGER NOT NULL,
    "annee" TEXT NOT NULL,
    "filiere" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "school_subject_offers_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "school_subject_offers_subjectId_annee_filiere_key" ON "school_subject_offers"("subjectId", "annee", "filiere");
CREATE INDEX "school_subject_offers_annee_idx" ON "school_subject_offers"("annee");

CREATE TABLE "school_subject_tariffs" (
    "id" SERIAL NOT NULL,
    "subjectId" INTEGER NOT NULL,
    "annee" TEXT NOT NULL,
    "filiere" TEXT NOT NULL DEFAULT '',
    "schoolYear" TEXT NOT NULL,
    "amount" DECIMAL(12,2) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "school_subject_tariffs_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "school_subject_tariffs_subjectId_annee_filiere_schoolYear_key" ON "school_subject_tariffs"("subjectId", "annee", "filiere", "schoolYear");
CREATE INDEX "school_subject_tariffs_schoolYear_idx" ON "school_subject_tariffs"("schoolYear");

CREATE TABLE "school_subject_teachers" (
    "subjectId" INTEGER NOT NULL,
    "professorId" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "school_subject_teachers_pkey" PRIMARY KEY ("subjectId","professorId")
);

CREATE INDEX "school_subject_teachers_professorId_idx" ON "school_subject_teachers"("professorId");

CREATE TABLE "subject_bundles" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "schoolYear" TEXT NOT NULL,
    "discountPercent" INTEGER NOT NULL DEFAULT 0,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "subject_bundles_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "subject_bundles_schoolYear_active_idx" ON "subject_bundles"("schoolYear", "active");

CREATE TABLE "subject_bundle_items" (
    "bundleId" INTEGER NOT NULL,
    "subjectId" INTEGER NOT NULL,

    CONSTRAINT "subject_bundle_items_pkey" PRIMARY KEY ("bundleId","subjectId")
);

CREATE TABLE "student_subject_enrollments" (
    "id" SERIAL NOT NULL,
    "studentId" INTEGER NOT NULL,
    "subjectId" INTEGER NOT NULL,
    "schoolYear" TEXT NOT NULL,
    "classId" INTEGER,
    "bundleId" INTEGER,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "feeAmount" DECIMAL(12,2) NOT NULL,
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "suspendedAt" TIMESTAMP(3),
    "stoppedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "student_subject_enrollments_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "student_subject_enrollments_studentId_subjectId_schoolYear_key" ON "student_subject_enrollments"("studentId", "subjectId", "schoolYear");
CREATE INDEX "student_subject_enrollments_subjectId_schoolYear_status_idx" ON "student_subject_enrollments"("subjectId", "schoolYear", "status");
CREATE INDEX "student_subject_enrollments_classId_status_idx" ON "student_subject_enrollments"("classId", "status");
CREATE INDEX "student_subject_enrollments_studentId_status_idx" ON "student_subject_enrollments"("studentId", "status");

ALTER TABLE "classes" ADD COLUMN "subjectId" INTEGER;
CREATE INDEX "classes_subjectId_idx" ON "classes"("subjectId");

ALTER TABLE "student_monthly_payment_entries" ADD COLUMN "subjectEnrollmentId" INTEGER;
CREATE INDEX "student_monthly_payment_entries_subjectEnrollmentId_idx" ON "student_monthly_payment_entries"("subjectEnrollmentId");

ALTER TABLE "school_subject_offers" ADD CONSTRAINT "school_subject_offers_subjectId_fkey" FOREIGN KEY ("subjectId") REFERENCES "school_subjects"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "school_subject_tariffs" ADD CONSTRAINT "school_subject_tariffs_subjectId_fkey" FOREIGN KEY ("subjectId") REFERENCES "school_subjects"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "school_subject_teachers" ADD CONSTRAINT "school_subject_teachers_subjectId_fkey" FOREIGN KEY ("subjectId") REFERENCES "school_subjects"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "school_subject_teachers" ADD CONSTRAINT "school_subject_teachers_professorId_fkey" FOREIGN KEY ("professorId") REFERENCES "admins"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "subject_bundle_items" ADD CONSTRAINT "subject_bundle_items_bundleId_fkey" FOREIGN KEY ("bundleId") REFERENCES "subject_bundles"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "subject_bundle_items" ADD CONSTRAINT "subject_bundle_items_subjectId_fkey" FOREIGN KEY ("subjectId") REFERENCES "school_subjects"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "student_subject_enrollments" ADD CONSTRAINT "student_subject_enrollments_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "students"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "student_subject_enrollments" ADD CONSTRAINT "student_subject_enrollments_subjectId_fkey" FOREIGN KEY ("subjectId") REFERENCES "school_subjects"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "student_subject_enrollments" ADD CONSTRAINT "student_subject_enrollments_classId_fkey" FOREIGN KEY ("classId") REFERENCES "classes"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "student_subject_enrollments" ADD CONSTRAINT "student_subject_enrollments_bundleId_fkey" FOREIGN KEY ("bundleId") REFERENCES "subject_bundles"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "classes" ADD CONSTRAINT "classes_subjectId_fkey" FOREIGN KEY ("subjectId") REFERENCES "school_subjects"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "student_monthly_payment_entries" ADD CONSTRAINT "student_monthly_payment_entries_subjectEnrollmentId_fkey" FOREIGN KEY ("subjectEnrollmentId") REFERENCES "student_subject_enrollments"("id") ON DELETE SET NULL ON UPDATE CASCADE;
