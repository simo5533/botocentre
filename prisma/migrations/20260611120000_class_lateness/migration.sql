-- Retards élèves et professeurs par créneau / date

CREATE TABLE "class_student_lateness" (
    "id" SERIAL NOT NULL,
    "classScheduleSlotId" INTEGER NOT NULL,
    "studentId" INTEGER NOT NULL,
    "date" TEXT NOT NULL,
    "arrivalTime" TEXT NOT NULL,
    "reason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "class_student_lateness_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "class_professor_lateness" (
    "id" SERIAL NOT NULL,
    "classScheduleSlotId" INTEGER NOT NULL,
    "professorId" INTEGER NOT NULL,
    "date" TEXT NOT NULL,
    "arrivalTime" TEXT NOT NULL,
    "reason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "class_professor_lateness_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "class_student_lateness_classScheduleSlotId_studentId_date_key" ON "class_student_lateness"("classScheduleSlotId", "studentId", "date");
CREATE INDEX "class_student_lateness_classScheduleSlotId_date_idx" ON "class_student_lateness"("classScheduleSlotId", "date");
CREATE INDEX "class_student_lateness_studentId_idx" ON "class_student_lateness"("studentId");

CREATE UNIQUE INDEX "class_professor_lateness_classScheduleSlotId_professorId_date_key" ON "class_professor_lateness"("classScheduleSlotId", "professorId", "date");
CREATE INDEX "class_professor_lateness_classScheduleSlotId_date_idx" ON "class_professor_lateness"("classScheduleSlotId", "date");
CREATE INDEX "class_professor_lateness_professorId_idx" ON "class_professor_lateness"("professorId");

ALTER TABLE "class_student_lateness" ADD CONSTRAINT "class_student_lateness_classScheduleSlotId_fkey" FOREIGN KEY ("classScheduleSlotId") REFERENCES "class_schedule_slots"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "class_student_lateness" ADD CONSTRAINT "class_student_lateness_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "students"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "class_professor_lateness" ADD CONSTRAINT "class_professor_lateness_classScheduleSlotId_fkey" FOREIGN KEY ("classScheduleSlotId") REFERENCES "class_schedule_slots"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "class_professor_lateness" ADD CONSTRAINT "class_professor_lateness_professorId_fkey" FOREIGN KEY ("professorId") REFERENCES "admins"("id") ON DELETE CASCADE ON UPDATE CASCADE;
