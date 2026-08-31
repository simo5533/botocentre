"use client"

import Link from "next/link"
import { useState, type ReactNode } from "react"
import { isDirectDownloadUrl } from "@/lib/app-base-url"
import { downloadAuthenticatedFile } from "@/frontend/lib/download-authenticated-file"
import { cn } from "@/lib/utils"

type ChatLinkProps = {
  href: string
  className?: string
  children: ReactNode
}

function isInAppPagePath(pathname: string): boolean {
  return !pathname.startsWith("/api/")
}

function resolveHrefParts(href: string): { pathname: string; isAbsolute: boolean } {
  if (href.startsWith("/")) return { pathname: href.split("?")[0] ?? href, isAbsolute: false }
  try {
    const u = new URL(href)
    return { pathname: u.pathname, isAbsolute: true }
  } catch {
    return { pathname: href, isAbsolute: false }
  }
}

export function ChatLink({ href, className, children }: ChatLinkProps) {
  const [loading, setLoading] = useState(false)
  const isDownload = isDirectDownloadUrl(href)
  const { pathname, isAbsolute } = resolveHrefParts(href)
  const sameOriginPage =
    !isDownload &&
    isInAppPagePath(pathname) &&
    (!isAbsolute || (typeof window !== "undefined" && href.startsWith(window.location.origin)))

  if (isDownload) {
    return (
      <button
        type="button"
        disabled={loading}
        onClick={async () => {
          setLoading(true)
          try {
            await downloadAuthenticatedFile(href)
          } catch (err) {
            window.alert(err instanceof Error ? err.message : "Erreur de téléchargement")
          } finally {
            setLoading(false)
          }
        }}
        className={cn(
          "inline text-left underline underline-offset-2 font-medium disabled:opacity-60",
          className ?? "text-blue-600 hover:text-blue-800",
        )}
      >
        {loading ? "Téléchargement…" : children}
      </button>
    )
  }

  if (sameOriginPage && href.startsWith("/")) {
    return (
      <Link href={href} className={cn("underline underline-offset-2 break-all font-medium", className)}>
        {children}
      </Link>
    )
  }

  if (sameOriginPage && isAbsolute) {
    return (
      <a href={href} className={cn("underline underline-offset-2 break-all font-medium", className)}>
        {children}
      </a>
    )
  }

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={cn("underline underline-offset-2 break-all font-medium", className)}
    >
      {children}
    </a>
  )
}
