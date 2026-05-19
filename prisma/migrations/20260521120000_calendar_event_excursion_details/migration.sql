-- AlterTable: détails excursions (image, prix, lieu, infos)
ALTER TABLE "calendar_events" ADD COLUMN IF NOT EXISTS "imageUrl" TEXT;
ALTER TABLE "calendar_events" ADD COLUMN IF NOT EXISTS "price" DECIMAL(10,2);
ALTER TABLE "calendar_events" ADD COLUMN IF NOT EXISTS "location" TEXT;
ALTER TABLE "calendar_events" ADD COLUMN IF NOT EXISTS "meetingPoint" TEXT;
ALTER TABLE "calendar_events" ADD COLUMN IF NOT EXISTS "details" TEXT;
