/** Télécharge / enregistre une photo de galerie (data URL ou URL distante). */
export async function saveGalleryPhoto(imageUrl: string, filename: string): Promise<boolean> {
  if (typeof window === "undefined" || !imageUrl) return false

  const safeName = filename.replace(/[^\w\-àâäéèêëïîôùûüç .]/gi, "").trim() || "photo.jpg"
  const withExt = safeName.includes(".") ? safeName : `${safeName}.jpg`

  try {
    let blob: Blob
    if (imageUrl.startsWith("data:")) {
      const res = await fetch(imageUrl)
      blob = await res.blob()
    } else {
      const res = await fetch(imageUrl, { credentials: "include" })
      if (!res.ok) throw new Error("fetch failed")
      blob = await res.blob()
    }

    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url
    link.download = withExt
    link.rel = "noopener"
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
    return true
  } catch {
    try {
      window.open(imageUrl, "_blank", "noopener,noreferrer")
      return true
    } catch {
      return false
    }
  }
}
