/** URL publique de l’application (liens de téléchargement partageables). */

export function resolveAppBaseUrl(requestOrigin?: string | null): string {
  if (requestOrigin) {
    try {
      return new URL(requestOrigin).origin
    } catch {
      // ignore invalid origin
    }
  }

  const fromEnv = process.env.NEXT_PUBLIC_APP_URL?.trim()
  if (fromEnv) {
    return fromEnv.replace(/\/$/, "")
  }

  const vercel = process.env.VERCEL_URL?.trim()
  if (vercel) {
    const host = vercel.replace(/^https?:\/\//, "").replace(/\/$/, "")
    return `https://${host}`
  }

  return "http://localhost:3000"
}

export function toAbsoluteAppUrl(path: string, baseUrl?: string | null): string {
  if (/^https?:\/\//i.test(path)) return path
  const base = resolveAppBaseUrl(baseUrl)
  const normalized = path.startsWith("/") ? path : `/${path}`
  return `${base}${normalized}`
}

/** Extrait l’origin depuis une requête HTTP (proxy Vercel / nginx). */
export function originFromRequest(req: Request): string | null {
  try {
    const forwardedHost = req.headers.get("x-forwarded-host")?.split(",")[0]?.trim()
    const forwardedProto = req.headers.get("x-forwarded-proto")?.split(",")[0]?.trim() ?? "https"
    if (forwardedHost) {
      return `${forwardedProto}://${forwardedHost}`
    }
    return new URL(req.url).origin
  } catch {
    return null
  }
}

export function isDirectDownloadPath(path: string): boolean {
  if (!path.startsWith("/api/")) return false
  return (
    /\/(pdf|download|export-pdf|export-payment-pdf|analytics-pdf|export-xlsx)(?:\?|$|\/)/i.test(path) ||
    /\/bulletin\/pdf/i.test(path) ||
    /\/attestations\/\d+\/download/i.test(path) ||
    /\/schedule\/export-pdf/i.test(path)
  )
}

/** Détecte un lien PDF/export (chemin relatif ou URL absolue). */
export function isDirectDownloadUrl(url: string): boolean {
  const trimmed = url.trim()
  if (!trimmed) return false
  if (trimmed.startsWith("/")) return isDirectDownloadPath(trimmed)
  try {
    const { pathname } = new URL(trimmed)
    return isDirectDownloadPath(pathname)
  } catch {
    return false
  }
}

/** @deprecated use isDirectDownloadPath */
export function isDirectPdfDownloadPath(path: string): boolean {
  return isDirectDownloadPath(path)
}
