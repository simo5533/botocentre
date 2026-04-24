-- CreateTable
CREATE TABLE "students" (
    "id" SERIAL NOT NULL,
    "email" TEXT NOT NULL,
    "password" TEXT NOT NULL,
    "firstName" TEXT NOT NULL,
    "lastName" TEXT NOT NULL,
    "filiere" TEXT NOT NULL,
    "annee" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "twoFactorSecret" TEXT,
    "twoFactorEnabled" BOOLEAN NOT NULL DEFAULT false,
    "twoFactorBackupCodes" TEXT,
    "financialStatus" TEXT NOT NULL DEFAULT 'PAID',
    "isLoginBlocked" BOOLEAN NOT NULL DEFAULT false,
    "loginBlockedMessage" TEXT,
    "classId" INTEGER,
    "parentId" INTEGER,

    CONSTRAINT "students_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "student_notifications" (
    "id" SERIAL NOT NULL,
    "studentId" INTEGER NOT NULL,
    "type" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "message" TEXT,
    "linkUrl" TEXT,
    "entityType" TEXT,
    "entityId" INTEGER,
    "readAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "student_notifications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "transport_plans" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "price" TEXT,
    "zone" TEXT,
    "features" TEXT,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "transport_plans_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "student_transport_choices" (
    "id" SERIAL NOT NULL,
    "studentId" INTEGER NOT NULL,
    "planId" INTEGER NOT NULL,
    "schoolYear" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "student_transport_choices_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "student_transport_hebergement_choices" (
    "id" SERIAL NOT NULL,
    "studentId" INTEGER NOT NULL,
    "schoolYear" TEXT NOT NULL,
    "wantsTransport" BOOLEAN NOT NULL DEFAULT false,
    "wantsHebergement" BOOLEAN NOT NULL DEFAULT false,
    "address" TEXT,
    "transportAccepted" BOOLEAN NOT NULL DEFAULT false,
    "transportGroup" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "student_transport_hebergement_choices_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "parents" (
    "id" SERIAL NOT NULL,
    "email" TEXT NOT NULL,
    "password" TEXT NOT NULL,
    "firstName" TEXT,
    "lastName" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "parents_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "parent_association" (
    "id" SERIAL NOT NULL,
    "nomAssociation" TEXT NOT NULL,
    "description" TEXT,
    "dateCreation" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "presidentId" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "parent_association_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "association_members" (
    "id" SERIAL NOT NULL,
    "parentId" INTEGER NOT NULL,
    "associationId" INTEGER NOT NULL,
    "role" TEXT NOT NULL,
    "dateJoin" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "association_members_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "meetings" (
    "id" SERIAL NOT NULL,
    "associationId" INTEGER NOT NULL,
    "titre" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "description" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "meetings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "events" (
    "id" SERIAL NOT NULL,
    "associationId" INTEGER NOT NULL,
    "nom" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "description" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "association_event_registrations" (
    "id" SERIAL NOT NULL,
    "eventId" INTEGER NOT NULL,
    "parentId" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "association_event_registrations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "parent_notifications" (
    "id" SERIAL NOT NULL,
    "parentId" INTEGER NOT NULL,
    "type" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "message" TEXT,
    "absenceId" INTEGER,
    "readAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "parent_notifications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "classes" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "filiere" TEXT,
    "annee" TEXT,
    "capacity" INTEGER NOT NULL DEFAULT 30,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "classes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "class_messages" (
    "id" SERIAL NOT NULL,
    "classId" INTEGER NOT NULL,
    "senderId" INTEGER,
    "adminId" INTEGER,
    "text" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "class_messages_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "class_schedule_slots" (
    "id" SERIAL NOT NULL,
    "classId" INTEGER NOT NULL,
    "dayOfWeek" INTEGER NOT NULL,
    "startTime" TEXT NOT NULL,
    "endTime" TEXT NOT NULL,
    "subject" TEXT NOT NULL,
    "room" TEXT,
    "professorId" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "class_schedule_slots_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "class_absences" (
    "id" SERIAL NOT NULL,
    "classScheduleSlotId" INTEGER NOT NULL,
    "studentId" INTEGER NOT NULL,
    "date" TEXT NOT NULL,
    "justified" BOOLEAN,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "class_absences_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "rooms" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "zone" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "rooms_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "admins" (
    "id" SERIAL NOT NULL,
    "email" TEXT NOT NULL,
    "password" TEXT NOT NULL,
    "firstName" TEXT,
    "lastName" TEXT,
    "role" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "phone" TEXT,
    "department" TEXT,
    "modules" TEXT,

    CONSTRAINT "admins_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "admin_notifications" (
    "id" SERIAL NOT NULL,
    "adminId" INTEGER NOT NULL,
    "type" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "message" TEXT,
    "linkUrl" TEXT,
    "entityType" TEXT,
    "entityId" INTEGER,
    "readAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "admin_notifications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "module_grade_config" (
    "id" SERIAL NOT NULL,
    "professorId" INTEGER NOT NULL,
    "classId" INTEGER NOT NULL,
    "moduleName" TEXT NOT NULL,
    "numGrades" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "module_grade_config_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "student_grades" (
    "id" SERIAL NOT NULL,
    "studentId" INTEGER NOT NULL,
    "professorId" INTEGER NOT NULL,
    "moduleName" TEXT NOT NULL,
    "semester" INTEGER NOT NULL DEFAULT 1,
    "gradeIndex" INTEGER NOT NULL DEFAULT 1,
    "value" DOUBLE PRECISION NOT NULL,
    "validatedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "student_grades_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "professor_dispos" (
    "id" SERIAL NOT NULL,
    "professorId" INTEGER NOT NULL,
    "dayOfWeek" INTEGER NOT NULL,
    "startTime" TEXT NOT NULL,
    "endTime" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "professor_dispos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "module_par_annee" (
    "id" SERIAL NOT NULL,
    "annee" TEXT NOT NULL,
    "moduleName" TEXT NOT NULL,
    "coefficient" INTEGER NOT NULL DEFAULT 1,
    "heures" INTEGER NOT NULL DEFAULT 1,
    "dureeSeanceHeures" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "module_par_annee_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "student_year_decisions" (
    "id" SERIAL NOT NULL,
    "studentId" INTEGER NOT NULL,
    "schoolYear" TEXT NOT NULL,
    "decision" TEXT NOT NULL,
    "average" DOUBLE PRECISION,
    "targetAnnee" TEXT,
    "pendingOrientationChoice" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "student_year_decisions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "attestation_requests" (
    "id" SERIAL NOT NULL,
    "studentId" INTEGER NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'EN_COURS',
    "downloadUrl" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "attestation_requests_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "chat_messages" (
    "id" SERIAL NOT NULL,
    "studentId" INTEGER NOT NULL,
    "sender" TEXT NOT NULL,
    "text" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "chat_messages_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "knowledge_documents" (
    "id" SERIAL NOT NULL,
    "title" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "source" TEXT,
    "metadata" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "knowledge_documents_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "knowledge_chunks" (
    "id" SERIAL NOT NULL,
    "documentId" INTEGER NOT NULL,
    "content" TEXT NOT NULL,
    "chunkIndex" INTEGER NOT NULL,
    "embedding" TEXT,
    "metadata" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "knowledge_chunks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "audit_logs" (
    "id" SERIAL NOT NULL,
    "actorType" TEXT NOT NULL,
    "actorId" INTEGER NOT NULL,
    "action" TEXT NOT NULL,
    "entityType" TEXT,
    "entityId" INTEGER,
    "details" TEXT,
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "requestId" TEXT,
    "status" TEXT NOT NULL DEFAULT 'SUCCESS',
    "error" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_preferences" (
    "id" SERIAL NOT NULL,
    "studentId" INTEGER NOT NULL,
    "theme" TEXT NOT NULL DEFAULT 'system',
    "effectsLevel" TEXT NOT NULL DEFAULT 'medium',
    "reduceMotion" BOOLEAN NOT NULL DEFAULT false,
    "accentColor" TEXT,
    "animatedBackground" BOOLEAN NOT NULL DEFAULT true,
    "enableParticles" BOOLEAN NOT NULL DEFAULT false,
    "enable3DTilt" BOOLEAN NOT NULL DEFAULT true,
    "enableShimmer" BOOLEAN NOT NULL DEFAULT true,
    "enableGlassmorphism" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "user_preferences_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "calendar_events" (
    "id" SERIAL NOT NULL,
    "title" TEXT NOT NULL,
    "date" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "description" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "calendar_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "app_config" (
    "id" SERIAL NOT NULL,
    "key" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "app_config_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "weekly_menus" (
    "id" SERIAL NOT NULL,
    "weekStart" TIMESTAMP(3) NOT NULL,
    "menu" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "weekly_menus_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "canteen_subscriptions" (
    "id" SERIAL NOT NULL,
    "studentId" INTEGER NOT NULL,
    "month" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "canteen_subscriptions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "canteen_reservations" (
    "id" SERIAL NOT NULL,
    "studentId" INTEGER NOT NULL,
    "mealDate" TIMESTAMP(3) NOT NULL,
    "subscriptionId" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "canteen_reservations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "class_roster_archives" (
    "id" SERIAL NOT NULL,
    "schoolYear" TEXT NOT NULL,
    "classId" INTEGER NOT NULL,
    "className" TEXT NOT NULL,
    "classFiliere" TEXT,
    "classAnnee" TEXT,
    "classCapacity" INTEGER NOT NULL DEFAULT 30,
    "classContextJson" TEXT,
    "archivedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "class_roster_archives_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "archived_student_snapshots" (
    "id" SERIAL NOT NULL,
    "rosterArchiveId" INTEGER NOT NULL,
    "studentId" INTEGER NOT NULL,
    "identityEmail" TEXT NOT NULL,
    "snapshotJson" TEXT NOT NULL,

    CONSTRAINT "archived_student_snapshots_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "students_email_key" ON "students"("email");

-- CreateIndex
CREATE INDEX "students_email_idx" ON "students"("email");

-- CreateIndex
CREATE INDEX "students_filiere_annee_idx" ON "students"("filiere", "annee");

-- CreateIndex
CREATE INDEX "students_createdAt_idx" ON "students"("createdAt");

-- CreateIndex
CREATE INDEX "students_classId_idx" ON "students"("classId");

-- CreateIndex
CREATE INDEX "students_parentId_idx" ON "students"("parentId");

-- CreateIndex
CREATE INDEX "students_financialStatus_idx" ON "students"("financialStatus");

-- CreateIndex
CREATE INDEX "students_isLoginBlocked_idx" ON "students"("isLoginBlocked");

-- CreateIndex
CREATE INDEX "student_notifications_studentId_idx" ON "student_notifications"("studentId");

-- CreateIndex
CREATE INDEX "student_notifications_studentId_readAt_idx" ON "student_notifications"("studentId", "readAt");

-- CreateIndex
CREATE INDEX "student_notifications_createdAt_idx" ON "student_notifications"("createdAt");

-- CreateIndex
CREATE INDEX "transport_plans_active_sortOrder_idx" ON "transport_plans"("active", "sortOrder");

-- CreateIndex
CREATE INDEX "student_transport_choices_studentId_idx" ON "student_transport_choices"("studentId");

-- CreateIndex
CREATE INDEX "student_transport_choices_planId_idx" ON "student_transport_choices"("planId");

-- CreateIndex
CREATE UNIQUE INDEX "student_transport_choices_studentId_schoolYear_key" ON "student_transport_choices"("studentId", "schoolYear");

-- CreateIndex
CREATE INDEX "student_transport_hebergement_choices_studentId_idx" ON "student_transport_hebergement_choices"("studentId");

-- CreateIndex
CREATE UNIQUE INDEX "student_transport_hebergement_choices_studentId_schoolYear_key" ON "student_transport_hebergement_choices"("studentId", "schoolYear");

-- CreateIndex
CREATE UNIQUE INDEX "parents_email_key" ON "parents"("email");

-- CreateIndex
CREATE INDEX "parents_email_idx" ON "parents"("email");

-- CreateIndex
CREATE INDEX "parent_association_presidentId_idx" ON "parent_association"("presidentId");

-- CreateIndex
CREATE INDEX "association_members_associationId_idx" ON "association_members"("associationId");

-- CreateIndex
CREATE INDEX "association_members_parentId_idx" ON "association_members"("parentId");

-- CreateIndex
CREATE UNIQUE INDEX "association_members_parentId_associationId_key" ON "association_members"("parentId", "associationId");

-- CreateIndex
CREATE INDEX "meetings_associationId_date_idx" ON "meetings"("associationId", "date");

-- CreateIndex
CREATE INDEX "events_associationId_date_idx" ON "events"("associationId", "date");

-- CreateIndex
CREATE INDEX "association_event_registrations_parentId_idx" ON "association_event_registrations"("parentId");

-- CreateIndex
CREATE UNIQUE INDEX "association_event_registrations_eventId_parentId_key" ON "association_event_registrations"("eventId", "parentId");

-- CreateIndex
CREATE INDEX "parent_notifications_parentId_idx" ON "parent_notifications"("parentId");

-- CreateIndex
CREATE INDEX "parent_notifications_parentId_readAt_idx" ON "parent_notifications"("parentId", "readAt");

-- CreateIndex
CREATE INDEX "classes_name_idx" ON "classes"("name");

-- CreateIndex
CREATE INDEX "classes_filiere_idx" ON "classes"("filiere");

-- CreateIndex
CREATE INDEX "classes_annee_idx" ON "classes"("annee");

-- CreateIndex
CREATE INDEX "class_messages_classId_createdAt_idx" ON "class_messages"("classId", "createdAt");

-- CreateIndex
CREATE INDEX "class_messages_senderId_idx" ON "class_messages"("senderId");

-- CreateIndex
CREATE INDEX "class_messages_adminId_idx" ON "class_messages"("adminId");

-- CreateIndex
CREATE INDEX "class_schedule_slots_classId_idx" ON "class_schedule_slots"("classId");

-- CreateIndex
CREATE INDEX "class_schedule_slots_classId_dayOfWeek_idx" ON "class_schedule_slots"("classId", "dayOfWeek");

-- CreateIndex
CREATE INDEX "class_schedule_slots_professorId_idx" ON "class_schedule_slots"("professorId");

-- CreateIndex
CREATE INDEX "class_absences_classScheduleSlotId_date_idx" ON "class_absences"("classScheduleSlotId", "date");

-- CreateIndex
CREATE INDEX "class_absences_studentId_idx" ON "class_absences"("studentId");

-- CreateIndex
CREATE UNIQUE INDEX "class_absences_classScheduleSlotId_studentId_date_key" ON "class_absences"("classScheduleSlotId", "studentId", "date");

-- CreateIndex
CREATE INDEX "rooms_name_idx" ON "rooms"("name");

-- CreateIndex
CREATE INDEX "rooms_zone_idx" ON "rooms"("zone");

-- CreateIndex
CREATE UNIQUE INDEX "rooms_name_zone_key" ON "rooms"("name", "zone");

-- CreateIndex
CREATE UNIQUE INDEX "admins_email_key" ON "admins"("email");

-- CreateIndex
CREATE INDEX "admins_email_idx" ON "admins"("email");

-- CreateIndex
CREATE INDEX "admins_role_idx" ON "admins"("role");

-- CreateIndex
CREATE INDEX "admins_isActive_idx" ON "admins"("isActive");

-- CreateIndex
CREATE INDEX "admin_notifications_adminId_idx" ON "admin_notifications"("adminId");

-- CreateIndex
CREATE INDEX "admin_notifications_adminId_readAt_idx" ON "admin_notifications"("adminId", "readAt");

-- CreateIndex
CREATE INDEX "admin_notifications_createdAt_idx" ON "admin_notifications"("createdAt");

-- CreateIndex
CREATE INDEX "module_grade_config_classId_idx" ON "module_grade_config"("classId");

-- CreateIndex
CREATE UNIQUE INDEX "module_grade_config_professorId_classId_moduleName_key" ON "module_grade_config"("professorId", "classId", "moduleName");

-- CreateIndex
CREATE INDEX "student_grades_professorId_idx" ON "student_grades"("professorId");

-- CreateIndex
CREATE INDEX "student_grades_studentId_idx" ON "student_grades"("studentId");

-- CreateIndex
CREATE INDEX "student_grades_professorId_moduleName_idx" ON "student_grades"("professorId", "moduleName");

-- CreateIndex
CREATE INDEX "student_grades_validatedAt_idx" ON "student_grades"("validatedAt");

-- CreateIndex
CREATE UNIQUE INDEX "student_grades_studentId_professorId_moduleName_semester_gr_key" ON "student_grades"("studentId", "professorId", "moduleName", "semester", "gradeIndex");

-- CreateIndex
CREATE INDEX "professor_dispos_professorId_idx" ON "professor_dispos"("professorId");

-- CreateIndex
CREATE INDEX "professor_dispos_professorId_dayOfWeek_idx" ON "professor_dispos"("professorId", "dayOfWeek");

-- CreateIndex
CREATE INDEX "module_par_annee_annee_idx" ON "module_par_annee"("annee");

-- CreateIndex
CREATE UNIQUE INDEX "module_par_annee_annee_moduleName_key" ON "module_par_annee"("annee", "moduleName");

-- CreateIndex
CREATE INDEX "student_year_decisions_studentId_idx" ON "student_year_decisions"("studentId");

-- CreateIndex
CREATE INDEX "student_year_decisions_schoolYear_idx" ON "student_year_decisions"("schoolYear");

-- CreateIndex
CREATE UNIQUE INDEX "student_year_decisions_studentId_schoolYear_key" ON "student_year_decisions"("studentId", "schoolYear");

-- CreateIndex
CREATE INDEX "attestation_requests_studentId_idx" ON "attestation_requests"("studentId");

-- CreateIndex
CREATE INDEX "attestation_requests_status_createdAt_idx" ON "attestation_requests"("status", "createdAt");

-- CreateIndex
CREATE INDEX "attestation_requests_createdAt_idx" ON "attestation_requests"("createdAt");

-- CreateIndex
CREATE INDEX "chat_messages_studentId_createdAt_idx" ON "chat_messages"("studentId", "createdAt");

-- CreateIndex
CREATE INDEX "chat_messages_createdAt_idx" ON "chat_messages"("createdAt");

-- CreateIndex
CREATE INDEX "knowledge_documents_category_idx" ON "knowledge_documents"("category");

-- CreateIndex
CREATE INDEX "knowledge_documents_createdAt_idx" ON "knowledge_documents"("createdAt");

-- CreateIndex
CREATE INDEX "knowledge_chunks_documentId_idx" ON "knowledge_chunks"("documentId");

-- CreateIndex
CREATE INDEX "knowledge_chunks_documentId_chunkIndex_idx" ON "knowledge_chunks"("documentId", "chunkIndex");

-- CreateIndex
CREATE INDEX "audit_logs_actorType_actorId_createdAt_idx" ON "audit_logs"("actorType", "actorId", "createdAt");

-- CreateIndex
CREATE INDEX "audit_logs_entityType_entityId_idx" ON "audit_logs"("entityType", "entityId");

-- CreateIndex
CREATE INDEX "audit_logs_requestId_idx" ON "audit_logs"("requestId");

-- CreateIndex
CREATE INDEX "audit_logs_action_createdAt_idx" ON "audit_logs"("action", "createdAt");

-- CreateIndex
CREATE INDEX "audit_logs_createdAt_idx" ON "audit_logs"("createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "user_preferences_studentId_key" ON "user_preferences"("studentId");

-- CreateIndex
CREATE INDEX "user_preferences_studentId_idx" ON "user_preferences"("studentId");

-- CreateIndex
CREATE INDEX "calendar_events_type_idx" ON "calendar_events"("type");

-- CreateIndex
CREATE INDEX "calendar_events_sortOrder_idx" ON "calendar_events"("sortOrder");

-- CreateIndex
CREATE UNIQUE INDEX "app_config_key_key" ON "app_config"("key");

-- CreateIndex
CREATE UNIQUE INDEX "weekly_menus_weekStart_key" ON "weekly_menus"("weekStart");

-- CreateIndex
CREATE INDEX "canteen_subscriptions_studentId_idx" ON "canteen_subscriptions"("studentId");

-- CreateIndex
CREATE INDEX "canteen_subscriptions_month_idx" ON "canteen_subscriptions"("month");

-- CreateIndex
CREATE UNIQUE INDEX "canteen_subscriptions_studentId_month_key" ON "canteen_subscriptions"("studentId", "month");

-- CreateIndex
CREATE INDEX "canteen_reservations_studentId_idx" ON "canteen_reservations"("studentId");

-- CreateIndex
CREATE INDEX "canteen_reservations_mealDate_idx" ON "canteen_reservations"("mealDate");

-- CreateIndex
CREATE INDEX "canteen_reservations_subscriptionId_idx" ON "canteen_reservations"("subscriptionId");

-- CreateIndex
CREATE UNIQUE INDEX "canteen_reservations_studentId_mealDate_key" ON "canteen_reservations"("studentId", "mealDate");

-- CreateIndex
CREATE INDEX "class_roster_archives_schoolYear_classId_idx" ON "class_roster_archives"("schoolYear", "classId");

-- CreateIndex
CREATE INDEX "class_roster_archives_schoolYear_idx" ON "class_roster_archives"("schoolYear");

-- CreateIndex
CREATE INDEX "archived_student_snapshots_rosterArchiveId_idx" ON "archived_student_snapshots"("rosterArchiveId");

-- CreateIndex
CREATE INDEX "archived_student_snapshots_studentId_idx" ON "archived_student_snapshots"("studentId");

-- CreateIndex
CREATE INDEX "archived_student_snapshots_identityEmail_idx" ON "archived_student_snapshots"("identityEmail");

-- AddForeignKey
ALTER TABLE "students" ADD CONSTRAINT "students_classId_fkey" FOREIGN KEY ("classId") REFERENCES "classes"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "students" ADD CONSTRAINT "students_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "parents"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_notifications" ADD CONSTRAINT "student_notifications_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "students"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_transport_choices" ADD CONSTRAINT "student_transport_choices_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "students"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_transport_choices" ADD CONSTRAINT "student_transport_choices_planId_fkey" FOREIGN KEY ("planId") REFERENCES "transport_plans"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_transport_hebergement_choices" ADD CONSTRAINT "student_transport_hebergement_choices_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "students"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "parent_association" ADD CONSTRAINT "parent_association_presidentId_fkey" FOREIGN KEY ("presidentId") REFERENCES "parents"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "association_members" ADD CONSTRAINT "association_members_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "parents"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "association_members" ADD CONSTRAINT "association_members_associationId_fkey" FOREIGN KEY ("associationId") REFERENCES "parent_association"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "meetings" ADD CONSTRAINT "meetings_associationId_fkey" FOREIGN KEY ("associationId") REFERENCES "parent_association"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "events" ADD CONSTRAINT "events_associationId_fkey" FOREIGN KEY ("associationId") REFERENCES "parent_association"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "association_event_registrations" ADD CONSTRAINT "association_event_registrations_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "events"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "association_event_registrations" ADD CONSTRAINT "association_event_registrations_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "parents"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "parent_notifications" ADD CONSTRAINT "parent_notifications_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "parents"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "class_messages" ADD CONSTRAINT "class_messages_classId_fkey" FOREIGN KEY ("classId") REFERENCES "classes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "class_messages" ADD CONSTRAINT "class_messages_senderId_fkey" FOREIGN KEY ("senderId") REFERENCES "students"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "class_messages" ADD CONSTRAINT "class_messages_adminId_fkey" FOREIGN KEY ("adminId") REFERENCES "admins"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "class_schedule_slots" ADD CONSTRAINT "class_schedule_slots_classId_fkey" FOREIGN KEY ("classId") REFERENCES "classes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "class_schedule_slots" ADD CONSTRAINT "class_schedule_slots_professorId_fkey" FOREIGN KEY ("professorId") REFERENCES "admins"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "class_absences" ADD CONSTRAINT "class_absences_classScheduleSlotId_fkey" FOREIGN KEY ("classScheduleSlotId") REFERENCES "class_schedule_slots"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "class_absences" ADD CONSTRAINT "class_absences_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "students"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "admin_notifications" ADD CONSTRAINT "admin_notifications_adminId_fkey" FOREIGN KEY ("adminId") REFERENCES "admins"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_grades" ADD CONSTRAINT "student_grades_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "students"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_grades" ADD CONSTRAINT "student_grades_professorId_fkey" FOREIGN KEY ("professorId") REFERENCES "admins"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "professor_dispos" ADD CONSTRAINT "professor_dispos_professorId_fkey" FOREIGN KEY ("professorId") REFERENCES "admins"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_year_decisions" ADD CONSTRAINT "student_year_decisions_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "students"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "attestation_requests" ADD CONSTRAINT "attestation_requests_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "students"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "chat_messages" ADD CONSTRAINT "chat_messages_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "students"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "knowledge_chunks" ADD CONSTRAINT "knowledge_chunks_documentId_fkey" FOREIGN KEY ("documentId") REFERENCES "knowledge_documents"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_preferences" ADD CONSTRAINT "user_preferences_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "students"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "canteen_subscriptions" ADD CONSTRAINT "canteen_subscriptions_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "students"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "canteen_reservations" ADD CONSTRAINT "canteen_reservations_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "students"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "canteen_reservations" ADD CONSTRAINT "canteen_reservations_subscriptionId_fkey" FOREIGN KEY ("subscriptionId") REFERENCES "canteen_subscriptions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "archived_student_snapshots" ADD CONSTRAINT "archived_student_snapshots_rosterArchiveId_fkey" FOREIGN KEY ("rosterArchiveId") REFERENCES "class_roster_archives"("id") ON DELETE CASCADE ON UPDATE CASCADE;
