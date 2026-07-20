-- Capacité des salles (places élèves) pour l'affectation EDT
ALTER TABLE "rooms" ADD COLUMN "capacity" INTEGER NOT NULL DEFAULT 30;
