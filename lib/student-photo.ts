/**
 * Validation des photos élève (data URL) pour création / mise à jour admin.
 */

import { Buffer } from "node:buffer"

const MAX_BYTES = Math.floor(1.5 * 1024 * 1024)
const DATA_URL_RE = /^data:(image\/(?:jpeg|jpg|png|webp));base64,([\s\S]+)$/i

function magicBytesMatch(buf: Buffer, mimeNorm: string): boolean {
  if (buf.length < 12) return false
  if (mimeNorm === "jpeg") return buf[0] === 0xff && buf[1] === 0xd8
  if (mimeNorm === "png") {
    const sig = Uint8Array.from([137, 80, 78, 71, 13, 10, 26, 10])
    return buf.slice(0, 8).equals(Buffer.from(sig))
  }
  if (mimeNorm === "webp") {
    return buf.slice(0, 4).toString("ascii") === "RIFF" && buf.slice(8, 12).toString("ascii") === "WEBP"
  }
  return false
}

export function parseStudentPhotoDataUrl(
  raw: string
): { ok: true; dataUrl: string } | { ok: false; error: string } {
  const s = raw.trim()
  if (!s) return { ok: false, error: "Photo vide." }

  const m = s.match(DATA_URL_RE)
  if (!m) {
    return {
      ok: false,
      error: "Photo invalide : envoyez une image JPEG, PNG ou WebP (fichier depuis votre ordinateur).",
    }
  }

  const mimeRaw = m[1].toLowerCase()
  const mimeNorm = mimeRaw === "image/jpg" || mimeRaw === "image/jpeg" ? "jpeg" : mimeRaw === "image/png" ? "png" : "webp"

  const b64 = m[2].replace(/\s/g, "")
  let buf: Buffer
  try {
    buf = Buffer.from(b64, "base64")
  } catch {
    return { ok: false, error: "Image illisible (encodage base64)." }
  }

  if (buf.length > MAX_BYTES) {
    return { ok: false, error: `Image trop volumineuse (maximum ${MAX_BYTES / (1024 * 1024)} Mo).` }
  }
  if (buf.length < 32) {
    return { ok: false, error: "Fichier image trop petit ou corrompu." }
  }

  if (!magicBytesMatch(buf, mimeNorm)) {
    return { ok: false, error: "Le fichier ne correspond pas à une image valide." }
  }

  const normalizedMime = mimeNorm === "jpeg" ? "image/jpeg" : mimeNorm === "png" ? "image/png" : "image/webp"
  const dataUrl = `data:${normalizedMime};base64,${b64}`

  return { ok: true, dataUrl }
}
