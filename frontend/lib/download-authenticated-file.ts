"use client"

function filenameFromDisposition(header: string | null): string | null {
  if (!header) return null
  const star = /filename\*=UTF-8''([^;]+)/i.exec(header)
  if (star?.[1]) {
    try {
      return decodeURIComponent(star[1])
    } catch {
      return star[1]
    }
  }
  const quoted = /filename="([^"]+)"/i.exec(header)
  return quoted?.[1] ?? null
}

function fallbackFilename(url: string): string {
  try {
    const path = url.startsWith("/") ? url : new URL(url).pathname
    const tail = path.split("/").filter(Boolean).pop()
    if (tail && /\.[a-z0-9]+$/i.test(tail)) return tail
  } catch {
    // ignore
  }
  return "document.pdf"
}

/** Télécharge un fichier protégé (session cookie) sans quitter la page. */
export async function downloadAuthenticatedFile(url: string): Promise<void> {
  const res = await fetch(url, { credentials: "include" })
  if (!res.ok) {
    let message = `Téléchargement impossible (${res.status})`
    try {
      const data = (await res.json()) as { error?: string }
      if (typeof data.error === "string" && data.error.trim()) message = data.error
    } catch {
      // binaire ou HTML d’erreur
    }
    throw new Error(message)
  }

  const blob = await res.blob()
  const filename = filenameFromDisposition(res.headers.get("Content-Disposition")) ?? fallbackFilename(url)
  const objectUrl = URL.createObjectURL(blob)
  try {
    const anchor = document.createElement("a")
    anchor.href = objectUrl
    anchor.download = filename
    anchor.rel = "noopener"
    document.body.appendChild(anchor)
    anchor.click()
    anchor.remove()
  } finally {
    URL.revokeObjectURL(objectUrl)
  }
}
