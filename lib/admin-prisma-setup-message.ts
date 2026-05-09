/**
 * Message affiché quand le client Prisma n’expose pas correctement le modèle Admin
 * (génération incomplète, EPERM sous Windows, etc.)
 */
export const PRISMA_ADMIN_SETUP_MESSAGE =
  "Configuration admin invalide : client Prisma obsolète ou non généré. Exécutez `npm run prisma:regen` puis `npm run prisma:migrate`. Sous Windows (EPERM) : arrêtez `npm run dev`, puis `npm run prisma:clean`, puis `npm run prisma:regen`."

export function isPrismaAdminDelegateMissingError(err: unknown): boolean {
  if (!(err instanceof Error)) return false
  const m = err.message
  const l = m.toLowerCase()
  if (l.includes("did not initialize")) return true
  if (l.includes("please run") && l.includes("prisma generate")) return true
  if (m.includes("findUnique") && m.includes("undefined")) return true
  if (l.includes("cannot read propert") && l.includes("findunique")) return true
  return false
}
