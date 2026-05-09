/**
 * Messages utilisateur pour les échecs Prisma sur la connexion admin.
 */
import {
  PrismaClientInitializationError,
  PrismaClientKnownRequestError,
} from "@prisma/client/runtime/library"
import { stripAnsi } from "@/lib/strip-ansi"
import {
  PRISMA_ADMIN_SETUP_MESSAGE,
  isPrismaAdminDelegateMissingError,
} from "@/lib/admin-prisma-setup-message"

export type AdminLoginPrismaFailure = {
  error: string
  code: string
}

const DEV = process.env.NODE_ENV === "development"

function isInvalidDatasourceUrlError(err: unknown): boolean {
  if (!(err instanceof Error)) return false
  const m = err.message.toLowerCase()
  return (
    m.includes("error validating datasource") ||
    m.includes("url must start with the protocol") ||
    m.includes("must start with the protocol `postgresql://`") ||
    (m.includes("validation error") && m.includes("env(\"database_url\")"))
  )
}

const INVALID_DATABASE_URL_MESSAGE =
  "DATABASE_URL dans le fichier .env n’est pas valide : Prisma exige une URL qui commence par postgresql:// ou postgres:// (pas mysql://, pas une valeur vide, pas de guillemets autour de l’URL). Exemple Neon : postgresql://USER:MOTDEPASSE@ep-xxxx.region.aws.neon.tech/neondb?sslmode=require"

/**
 * Retire le bruit Next/Turbopack (chunks, __TURBOPACK__, chemins .next) des messages Prisma.
 */
function sanitizePrismaDevDetail(raw: string, maxLen = 450): string {
  const s = stripAnsi(raw).replace(/\r\n/g, "\n")
  const lines = s.split("\n")

  const skipLine = (t: string): boolean => {
    if (!t.trim()) return true
    if (t.includes("__TURBOPACK__")) return true
    if (t.includes("[root-of-the-server]")) return true
    if (t.includes(".next\\") || t.includes(".next/")) return true
    if (t.includes("\\chunks\\") || t.includes("/chunks/")) return true
    if (/^\d+\s+\/\/\s/.test(t.trim())) return true
    if (/^\d+\s+let\s/i.test(t.trim())) return true
    if (/^\d+\s+try\s*\{/i.test(t.trim())) return true
    if (/^→\s*\d+/.test(t.trim())) return true
    const tr = t.trim()
    if (tr.length > 140 && /\.(js|ts|mjs):\d+/.test(tr) && /student-portal-app|node_modules/i.test(tr)) return true
    if (/^Invalid `/.test(tr) && tr.includes("invocation")) {
      if (
        tr.includes("Can't reach") ||
        tr.includes("does not exist") ||
        tr.includes("n'existe pas") ||
        tr.includes("Server has closed") ||
        tr.includes("ECONNREFUSED") ||
        tr.includes("ETIMEDOUT")
      ) {
        return false
      }
      return tr.length < 400
    }
    return false
  }

  const kept = lines.map((l) => l.trimEnd()).filter((l) => !skipLine(l))
  let out = kept.join("\n").trim()
  if (!out) {
    const full = stripAnsi(raw)
    const cantReach = full.match(/Can't reach database server[^\n]*/i)
    const timedOut = full.match(/Timed out[^\n]*/i)
    const ssl = full.match(/SSL[^\n]{0,120}/i)
    const ds = full.match(/Error validating datasource[^]*?Validation Error Count:\s*\d+/is)
    const urlProto = full.match(/the URL must start with the protocol[^\n]*/i)
    out = (
      ds?.[0]?.replace(/\s+/g, " ").trim() ??
      urlProto?.[0] ??
      cantReach?.[0] ??
      timedOut?.[0] ??
      ssl?.[0] ??
      full.replace(/\s+/g, " ").trim()
    ).slice(0, maxLen)
  }
  if (out.length > maxLen) {
    out = `${out.slice(0, maxLen)}…`
  }
  return out
}

function devSuffix(err: unknown): string {
  if (!DEV || !(err instanceof Error)) return ""
  const detail = sanitizePrismaDevDetail(err.message)
  if (!detail) return ""
  return ` Détail technique : ${detail}`
}

/**
 * Interprète une erreur Prisma sur `prisma.admin.findUnique` (login admin).
 */
export function interpretAdminLoginPrismaError(err: unknown): AdminLoginPrismaFailure {
  if (isPrismaAdminDelegateMissingError(err)) {
    return { error: PRISMA_ADMIN_SETUP_MESSAGE, code: "PRISMA_CONFIG_ERROR" }
  }

  if (isInvalidDatasourceUrlError(err)) {
    return {
      error: INVALID_DATABASE_URL_MESSAGE + devSuffix(err),
      code: "INVALID_DATABASE_URL",
    }
  }

  if (err instanceof PrismaClientInitializationError) {
    return {
      error:
        "Connexion à la base de données impossible. Vérifiez DATABASE_URL (URL directe Neon recommandée pour les migrations), que PostgreSQL est joignable et que le pare-feu autorise le trafic." +
        devSuffix(err),
      code: "DB_INIT",
    }
  }

  if (err instanceof PrismaClientKnownRequestError) {
    const c = err.code
    if (c === "P1000") {
      return {
        error:
          "Authentification refusée par PostgreSQL (utilisateur ou mot de passe incorrect dans DATABASE_URL)." +
          devSuffix(err),
        code: c,
      }
    }
    if (c === "P1001" || c === "P1002") {
      return {
        error:
          "Le serveur de base de données est injoignable (hôte, port ou réseau). Vérifiez DATABASE_URL et que la base est démarrée." +
          devSuffix(err),
        code: c,
      }
    }
    if (c === "P1003") {
      return {
        error:
          "La base de données indiquée dans DATABASE_URL n’existe pas sur le serveur. Créez-la ou corrigez l’URL." +
          devSuffix(err),
        code: c,
      }
    }
    if (c === "P1017") {
      return {
        error:
          "La connexion à la base a été fermée (timeout ou limite côté serveur). Réessayez ; vérifiez l’URL pooler vs direct pour les migrations." +
          devSuffix(err),
        code: c,
      }
    }
    if (c === "P2021") {
      return {
        error:
          "Une table attendue est absente (souvent après un déploiement sans migration). Exécutez : npm run prisma:migrate (local) ou npm run prisma:migrate:deploy (production / CI)." +
          devSuffix(err),
        code: c,
      }
    }
    return {
      error: `Erreur base de données (${c}).${devSuffix(err)}`,
      code: c,
    }
  }

  const msg = err instanceof Error ? err.message : String(err)
  const lm = msg.toLowerCase()
  if (
    (lm.includes("admins") || lm.includes("public.admins")) &&
    (lm.includes("does not exist") || lm.includes("n'existe pas") || lm.includes("nexiste pas"))
  ) {
    return {
      error:
        "La table des administrateurs est absente : les migrations Prisma n’ont pas été appliquées sur cette base. Exécutez npm run prisma:migrate ou prisma migrate deploy." +
        devSuffix(err),
      code: "MIGRATION_REQUIRED",
    }
  }

  return {
    error:
      "Erreur lors de la recherche de l'administrateur. Vérifiez la configuration de la base de données (DATABASE_URL, migrations, droits)." +
      devSuffix(err),
    code: "PRISMA_ERROR",
  }
}
