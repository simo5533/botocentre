"use client"

import { useEffect, useState } from "react"
import { Facebook, Globe, Instagram } from "lucide-react"
import type { SocialLinks } from "@/lib/social-links/constants"

type Props = {
  className?: string
  iconClassName?: string
  /** Version compacte pour barres d'en-tête (admin, etc.) */
  compact?: boolean
  /** Liens statiques (évite un fetch si déjà connus) */
  links?: SocialLinks
}

const iconBtn =
  "inline-flex items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 shadow-sm transition-colors hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"

export function SocialLinksBar({
  className = "",
  iconClassName = "h-4 w-4",
  compact = false,
  links: initialLinks,
}: Props) {
  const [links, setLinks] = useState<SocialLinks | null>(initialLinks ?? null)

  useEffect(() => {
    if (initialLinks) return
    fetch("/api/public/social-links")
      .then((r) => r.json())
      .then((d) => {
        if (d.success && d.data) setLinks(d.data as SocialLinks)
      })
      .catch(() => setLinks({ websiteUrl: null, facebookUrl: null, instagramUrl: null }))
  }, [initialLinks])

  if (!links) return null

  const items = [
    links.websiteUrl && {
      href: links.websiteUrl,
      label: "Site web de l'établissement",
      Icon: Globe,
    },
    links.facebookUrl && {
      href: links.facebookUrl,
      label: "Facebook",
      Icon: Facebook,
    },
    links.instagramUrl && {
      href: links.instagramUrl,
      label: "Instagram",
      Icon: Instagram,
    },
  ].filter(Boolean) as { href: string; label: string; Icon: typeof Globe }[]

  if (items.length === 0) return null

  const btnSize = compact ? "h-7 w-7" : "h-9 w-9"
  const gap = compact ? "gap-1" : "gap-2"

  return (
    <div className={`flex items-center justify-center ${gap} ${className}`}>
      {items.map(({ href, label, Icon }) => (
        <a
          key={label}
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={label}
          title={label}
          className={`${iconBtn} ${btnSize} shrink-0`}
        >
          <Icon className={iconClassName} />
        </a>
      ))}
    </div>
  )
}
