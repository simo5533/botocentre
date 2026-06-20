-- Galerie photos (albums ciblés par classe)

CREATE TABLE "gallery_albums" (
    "id" SERIAL NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "status" TEXT NOT NULL DEFAULT 'DRAFT',
    "targetAllClasses" BOOLEAN NOT NULL DEFAULT true,
    "visibilityStudents" BOOLEAN NOT NULL DEFAULT true,
    "visibilityParents" BOOLEAN NOT NULL DEFAULT true,
    "eventDate" TIMESTAMP(3),
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "adminId" INTEGER,
    "publishedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "gallery_albums_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "gallery_album_classes" (
    "albumId" INTEGER NOT NULL,
    "classId" INTEGER NOT NULL,

    CONSTRAINT "gallery_album_classes_pkey" PRIMARY KEY ("albumId","classId")
);

CREATE TABLE "gallery_photos" (
    "id" SERIAL NOT NULL,
    "albumId" INTEGER NOT NULL,
    "caption" TEXT,
    "imageUrl" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "gallery_photos_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "gallery_albums_status_publishedAt_idx" ON "gallery_albums"("status", "publishedAt");
CREATE INDEX "gallery_albums_createdAt_idx" ON "gallery_albums"("createdAt");
CREATE INDEX "gallery_album_classes_classId_idx" ON "gallery_album_classes"("classId");
CREATE INDEX "gallery_photos_albumId_sortOrder_idx" ON "gallery_photos"("albumId", "sortOrder");

ALTER TABLE "gallery_albums" ADD CONSTRAINT "gallery_albums_adminId_fkey" FOREIGN KEY ("adminId") REFERENCES "admins"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "gallery_album_classes" ADD CONSTRAINT "gallery_album_classes_albumId_fkey" FOREIGN KEY ("albumId") REFERENCES "gallery_albums"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "gallery_album_classes" ADD CONSTRAINT "gallery_album_classes_classId_fkey" FOREIGN KEY ("classId") REFERENCES "classes"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "gallery_photos" ADD CONSTRAINT "gallery_photos_albumId_fkey" FOREIGN KEY ("albumId") REFERENCES "gallery_albums"("id") ON DELETE CASCADE ON UPDATE CASCADE;
