-- Réclamations parents
CREATE TABLE "parent_complaints" (
    "id" SERIAL NOT NULL,
    "parentId" INTEGER NOT NULL,
    "studentId" INTEGER NOT NULL,
    "subject" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'OPEN',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "parent_complaints_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "parent_complaints_parentId_createdAt_idx" ON "parent_complaints"("parentId", "createdAt");
CREATE INDEX "parent_complaints_studentId_idx" ON "parent_complaints"("studentId");

ALTER TABLE "parent_complaints" ADD CONSTRAINT "parent_complaints_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "parents"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "parent_complaints" ADD CONSTRAINT "parent_complaints_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "students"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Rapports professeur → administration / parents
CREATE TABLE "professor_student_reports" (
    "id" SERIAL NOT NULL,
    "professorId" INTEGER NOT NULL,
    "studentId" INTEGER NOT NULL,
    "classId" INTEGER,
    "summaryLine" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "professor_student_reports_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "professor_student_reports_professorId_createdAt_idx" ON "professor_student_reports"("professorId", "createdAt");
CREATE INDEX "professor_student_reports_studentId_idx" ON "professor_student_reports"("studentId");

ALTER TABLE "professor_student_reports" ADD CONSTRAINT "professor_student_reports_professorId_fkey" FOREIGN KEY ("professorId") REFERENCES "admins"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "professor_student_reports" ADD CONSTRAINT "professor_student_reports_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "students"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "professor_student_reports" ADD CONSTRAINT "professor_student_reports_classId_fkey" FOREIGN KEY ("classId") REFERENCES "classes"("id") ON DELETE SET NULL ON UPDATE CASCADE;
