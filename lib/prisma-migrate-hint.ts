/**
 * Détecte les erreurs Prisma / SQL typiques quand les migrations n’ont pas été appliquées sur la base cible.
 */
import { PrismaClientKnownRequestError } from "@prisma/client/runtime/library"

export const PRISMA_MIGRATE_DEPLOY_HINT =
  " Appliquez les migrations sur cette base : `npx prisma migrate deploy` (ou `npm run prisma:migrate:deploy` sur le serveur / CI)."

export function prismaErrorIndicatesPendingMigration(err: unknown): boolean {
  if (err instanceof PrismaClientKnownRequestError) {
    if (["P2021", "P2022", "P2010"].includes(err.code)) return true
  }
  if (!(err instanceof Error)) return false
  const m = err.message.toLowerCase()
  if (m.includes("student_monthly_payment")) return true
  if (
    (m.includes("fathername") || m.includes("dateofbirth") || m.includes("phone") || m.includes("address")) &&
    (m.includes("does not exist") || m.includes("unknown column") || m.includes("n'existe pas"))
  ) {
    return true
  }
  if (m.includes("relation") && m.includes("does not exist") && (m.includes("students") || m.includes("public."))) {
    return true
  }
  return false
}
