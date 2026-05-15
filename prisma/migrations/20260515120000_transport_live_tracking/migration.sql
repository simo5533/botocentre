-- Transport scolaire — suivi live (GPS chauffeur uniquement)

CREATE TABLE "transports" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "plateNumber" TEXT,
    "driverId" INTEGER,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "transports_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "transport_routes" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "schoolId" INTEGER,
    "startPointName" TEXT,
    "endPointName" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "transport_routes_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "route_students" (
    "id" SERIAL NOT NULL,
    "routeId" INTEGER NOT NULL,
    "studentId" INTEGER NOT NULL,
    "parentId" INTEGER,
    "stopName" TEXT,
    "stopLat" DOUBLE PRECISION,
    "stopLng" DOUBLE PRECISION,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "route_students_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "transport_trips" (
    "id" SERIAL NOT NULL,
    "transportId" INTEGER NOT NULL,
    "routeId" INTEGER NOT NULL,
    "driverId" INTEGER NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'STARTED',
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "finishedAt" TIMESTAMP(3),
    "startLat" DOUBLE PRECISION,
    "startLng" DOUBLE PRECISION,
    "lastLat" DOUBLE PRECISION,
    "lastLng" DOUBLE PRECISION,
    "lastLocationAt" TIMESTAMP(3),
    "lastNotifiedLat" DOUBLE PRECISION,
    "lastNotifiedLng" DOUBLE PRECISION,
    "lastNotifiedAt" TIMESTAMP(3),
    "totalDistanceMeters" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "driverConsentedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "transport_trips_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "transport_locations" (
    "id" SERIAL NOT NULL,
    "tripId" INTEGER NOT NULL,
    "lat" DOUBLE PRECISION NOT NULL,
    "lng" DOUBLE PRECISION NOT NULL,
    "accuracy" DOUBLE PRECISION,
    "speed" DOUBLE PRECISION,
    "heading" DOUBLE PRECISION,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "transport_locations_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "parent_notification_tokens" (
    "id" SERIAL NOT NULL,
    "parentId" INTEGER NOT NULL,
    "token" TEXT NOT NULL,
    "platform" TEXT NOT NULL DEFAULT 'WEB',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "parent_notification_tokens_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "transport_notifications" (
    "id" SERIAL NOT NULL,
    "tripId" INTEGER NOT NULL,
    "parentId" INTEGER NOT NULL,
    "type" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "lat" DOUBLE PRECISION,
    "lng" DOUBLE PRECISION,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "transport_notifications_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "route_students_routeId_studentId_key" ON "route_students"("routeId", "studentId");
CREATE UNIQUE INDEX "parent_notification_tokens_parentId_token_key" ON "parent_notification_tokens"("parentId", "token");

CREATE INDEX "transports_driverId_idx" ON "transports"("driverId");
CREATE INDEX "transports_status_idx" ON "transports"("status");
CREATE INDEX "transport_routes_isActive_idx" ON "transport_routes"("isActive");
CREATE INDEX "route_students_routeId_idx" ON "route_students"("routeId");
CREATE INDEX "route_students_studentId_idx" ON "route_students"("studentId");
CREATE INDEX "route_students_parentId_idx" ON "route_students"("parentId");
CREATE INDEX "transport_trips_transportId_idx" ON "transport_trips"("transportId");
CREATE INDEX "transport_trips_routeId_idx" ON "transport_trips"("routeId");
CREATE INDEX "transport_trips_driverId_idx" ON "transport_trips"("driverId");
CREATE INDEX "transport_trips_status_idx" ON "transport_trips"("status");
CREATE INDEX "transport_locations_tripId_createdAt_idx" ON "transport_locations"("tripId", "createdAt");
CREATE INDEX "parent_notification_tokens_parentId_idx" ON "parent_notification_tokens"("parentId");
CREATE INDEX "transport_notifications_tripId_idx" ON "transport_notifications"("tripId");
CREATE INDEX "transport_notifications_parentId_idx" ON "transport_notifications"("parentId");
CREATE INDEX "transport_notifications_createdAt_idx" ON "transport_notifications"("createdAt");

ALTER TABLE "transports" ADD CONSTRAINT "transports_driverId_fkey" FOREIGN KEY ("driverId") REFERENCES "admins"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "route_students" ADD CONSTRAINT "route_students_routeId_fkey" FOREIGN KEY ("routeId") REFERENCES "transport_routes"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "route_students" ADD CONSTRAINT "route_students_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "students"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "route_students" ADD CONSTRAINT "route_students_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "parents"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "transport_trips" ADD CONSTRAINT "transport_trips_transportId_fkey" FOREIGN KEY ("transportId") REFERENCES "transports"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "transport_trips" ADD CONSTRAINT "transport_trips_routeId_fkey" FOREIGN KEY ("routeId") REFERENCES "transport_routes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "transport_trips" ADD CONSTRAINT "transport_trips_driverId_fkey" FOREIGN KEY ("driverId") REFERENCES "admins"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "transport_locations" ADD CONSTRAINT "transport_locations_tripId_fkey" FOREIGN KEY ("tripId") REFERENCES "transport_trips"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "parent_notification_tokens" ADD CONSTRAINT "parent_notification_tokens_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "parents"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "transport_notifications" ADD CONSTRAINT "transport_notifications_tripId_fkey" FOREIGN KEY ("tripId") REFERENCES "transport_trips"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "transport_notifications" ADD CONSTRAINT "transport_notifications_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "parents"("id") ON DELETE CASCADE ON UPDATE CASCADE;
