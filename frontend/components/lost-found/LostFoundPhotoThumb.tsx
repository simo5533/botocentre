"use client"

type Props = {
  imageUrl: string | null | undefined
  alt?: string
  className?: string
}

/** Miniature photo objet (liste / détail). */
export function LostFoundPhotoThumb({ imageUrl, alt = "Photo de l'objet", className = "" }: Props) {
  if (!imageUrl?.trim()) return null
  return (
    <img
      src={imageUrl}
      alt={alt}
      className={`rounded-lg border border-slate-200 object-cover bg-slate-50 ${className || "h-20 w-20"}`}
    />
  )
}
