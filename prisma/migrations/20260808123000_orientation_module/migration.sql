-- Module Orientation & Concours (tables manquantes en production → HTTP 500)

CREATE TABLE IF NOT EXISTS "orientation_posts" (
    "id" SERIAL NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "targetNiveau" TEXT,
    "targetAnnees" JSONB,
    "publishedAt" TIMESTAMP(3),
    "deadlineAt" TIMESTAMP(3),
    "status" TEXT NOT NULL DEFAULT 'DRAFT',
    "externalLink" TEXT,
    "visibilityStudents" BOOLEAN NOT NULL DEFAULT true,
    "visibilityParents" BOOLEAN NOT NULL DEFAULT true,
    "visibilityTeachers" BOOLEAN NOT NULL DEFAULT false,
    "comprehensionQuestion" TEXT,
    "authorId" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "orientation_posts_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "orientation_attachments" (
    "id" SERIAL NOT NULL,
    "postId" INTEGER NOT NULL,
    "fileName" TEXT NOT NULL,
    "fileUrl" TEXT NOT NULL,
    "mimeType" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "orientation_attachments_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "orientation_read_statuses" (
    "id" SERIAL NOT NULL,
    "postId" INTEGER NOT NULL,
    "studentId" INTEGER NOT NULL,
    "readAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "orientation_read_statuses_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "orientation_understanding_statuses" (
    "id" SERIAL NOT NULL,
    "postId" INTEGER NOT NULL,
    "studentId" INTEGER NOT NULL,
    "status" TEXT NOT NULL,
    "helpType" TEXT,
    "message" TEXT,
    "comprehensionAnswer" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "orientation_understanding_statuses_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "orientation_questions" (
    "id" SERIAL NOT NULL,
    "postId" INTEGER NOT NULL,
    "studentId" INTEGER NOT NULL,
    "parentId" INTEGER,
    "question" TEXT NOT NULL,
    "answer" TEXT,
    "answeredByAdminId" INTEGER,
    "status" TEXT NOT NULL DEFAULT 'OPEN',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "orientation_questions_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "orientation_meeting_requests" (
    "id" SERIAL NOT NULL,
    "postId" INTEGER,
    "studentId" INTEGER NOT NULL,
    "parentId" INTEGER,
    "requestedWith" TEXT NOT NULL,
    "subject" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "proposedAvailability" TEXT,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "confirmedAt" TIMESTAMP(3),
    "meetingLink" TEXT,
    "meetingLocation" TEXT,
    "adminResponse" TEXT,
    "handledByAdminId" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "orientation_meeting_requests_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "orientation_notifications" (
    "id" SERIAL NOT NULL,
    "postId" INTEGER,
    "targetRole" TEXT NOT NULL,
    "targetStudentId" INTEGER,
    "targetParentId" INTEGER,
    "targetAdminId" INTEGER,
    "type" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "message" TEXT,
    "readAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "orientation_notifications_pkey" PRIMARY KEY ("id")
);

-- Indexes
CREATE INDEX IF NOT EXISTS "orientation_posts_status_idx" ON "orientation_posts"("status");
CREATE INDEX IF NOT EXISTS "orientation_posts_category_idx" ON "orientation_posts"("category");
CREATE INDEX IF NOT EXISTS "orientation_posts_targetNiveau_idx" ON "orientation_posts"("targetNiveau");
CREATE INDEX IF NOT EXISTS "orientation_posts_publishedAt_idx" ON "orientation_posts"("publishedAt");
CREATE INDEX IF NOT EXISTS "orientation_posts_deadlineAt_idx" ON "orientation_posts"("deadlineAt");

CREATE INDEX IF NOT EXISTS "orientation_attachments_postId_idx" ON "orientation_attachments"("postId");

CREATE INDEX IF NOT EXISTS "orientation_read_statuses_studentId_idx" ON "orientation_read_statuses"("studentId");
CREATE UNIQUE INDEX IF NOT EXISTS "orientation_read_statuses_postId_studentId_key"
  ON "orientation_read_statuses"("postId", "studentId");

CREATE INDEX IF NOT EXISTS "orientation_understanding_statuses_studentId_idx" ON "orientation_understanding_statuses"("studentId");
CREATE INDEX IF NOT EXISTS "orientation_understanding_statuses_status_idx" ON "orientation_understanding_statuses"("status");
CREATE UNIQUE INDEX IF NOT EXISTS "orientation_understanding_statuses_postId_studentId_key"
  ON "orientation_understanding_statuses"("postId", "studentId");

CREATE INDEX IF NOT EXISTS "orientation_questions_postId_idx" ON "orientation_questions"("postId");
CREATE INDEX IF NOT EXISTS "orientation_questions_studentId_idx" ON "orientation_questions"("studentId");
CREATE INDEX IF NOT EXISTS "orientation_questions_status_idx" ON "orientation_questions"("status");

CREATE INDEX IF NOT EXISTS "orientation_meeting_requests_studentId_idx" ON "orientation_meeting_requests"("studentId");
CREATE INDEX IF NOT EXISTS "orientation_meeting_requests_parentId_idx" ON "orientation_meeting_requests"("parentId");
CREATE INDEX IF NOT EXISTS "orientation_meeting_requests_status_idx" ON "orientation_meeting_requests"("status");

CREATE INDEX IF NOT EXISTS "orientation_notifications_targetStudentId_idx" ON "orientation_notifications"("targetStudentId");
CREATE INDEX IF NOT EXISTS "orientation_notifications_targetParentId_idx" ON "orientation_notifications"("targetParentId");
CREATE INDEX IF NOT EXISTS "orientation_notifications_targetAdminId_idx" ON "orientation_notifications"("targetAdminId");
CREATE INDEX IF NOT EXISTS "orientation_notifications_readAt_idx" ON "orientation_notifications"("readAt");

-- Foreign keys (idempotent via DO blocks)
DO $$ BEGIN
  ALTER TABLE "orientation_posts"
    ADD CONSTRAINT "orientation_posts_authorId_fkey"
    FOREIGN KEY ("authorId") REFERENCES "admins"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "orientation_attachments"
    ADD CONSTRAINT "orientation_attachments_postId_fkey"
    FOREIGN KEY ("postId") REFERENCES "orientation_posts"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "orientation_read_statuses"
    ADD CONSTRAINT "orientation_read_statuses_postId_fkey"
    FOREIGN KEY ("postId") REFERENCES "orientation_posts"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "orientation_read_statuses"
    ADD CONSTRAINT "orientation_read_statuses_studentId_fkey"
    FOREIGN KEY ("studentId") REFERENCES "students"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "orientation_understanding_statuses"
    ADD CONSTRAINT "orientation_understanding_statuses_postId_fkey"
    FOREIGN KEY ("postId") REFERENCES "orientation_posts"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "orientation_understanding_statuses"
    ADD CONSTRAINT "orientation_understanding_statuses_studentId_fkey"
    FOREIGN KEY ("studentId") REFERENCES "students"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "orientation_questions"
    ADD CONSTRAINT "orientation_questions_postId_fkey"
    FOREIGN KEY ("postId") REFERENCES "orientation_posts"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "orientation_questions"
    ADD CONSTRAINT "orientation_questions_studentId_fkey"
    FOREIGN KEY ("studentId") REFERENCES "students"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "orientation_questions"
    ADD CONSTRAINT "orientation_questions_parentId_fkey"
    FOREIGN KEY ("parentId") REFERENCES "parents"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "orientation_questions"
    ADD CONSTRAINT "orientation_questions_answeredByAdminId_fkey"
    FOREIGN KEY ("answeredByAdminId") REFERENCES "admins"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "orientation_meeting_requests"
    ADD CONSTRAINT "orientation_meeting_requests_postId_fkey"
    FOREIGN KEY ("postId") REFERENCES "orientation_posts"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "orientation_meeting_requests"
    ADD CONSTRAINT "orientation_meeting_requests_studentId_fkey"
    FOREIGN KEY ("studentId") REFERENCES "students"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "orientation_meeting_requests"
    ADD CONSTRAINT "orientation_meeting_requests_parentId_fkey"
    FOREIGN KEY ("parentId") REFERENCES "parents"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "orientation_meeting_requests"
    ADD CONSTRAINT "orientation_meeting_requests_handledByAdminId_fkey"
    FOREIGN KEY ("handledByAdminId") REFERENCES "admins"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "orientation_notifications"
    ADD CONSTRAINT "orientation_notifications_postId_fkey"
    FOREIGN KEY ("postId") REFERENCES "orientation_posts"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "orientation_notifications"
    ADD CONSTRAINT "orientation_notifications_targetStudentId_fkey"
    FOREIGN KEY ("targetStudentId") REFERENCES "students"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "orientation_notifications"
    ADD CONSTRAINT "orientation_notifications_targetParentId_fkey"
    FOREIGN KEY ("targetParentId") REFERENCES "parents"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
