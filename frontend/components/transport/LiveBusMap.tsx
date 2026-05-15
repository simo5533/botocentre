"use client"

import Link from "next/link"
import { ExternalLink, MapPin } from "lucide-react"
import { osmEmbedUrl, osmExternalMapUrl } from "@/lib/geo/osm-embed"
import { cn } from "@/lib/utils"

export function LiveBusMap({
  lat,
  lng,
  lastUpdatedAt,
  subtitle,
  className,
  iframeClassName,
}: {
  lat: number | null
  lng: number | null
  lastUpdatedAt?: string | null
  subtitle?: string
  className?: string
  iframeClassName?: string
}) {
  const hasPosition = lat != null && lng != null && Number.isFinite(lat) && Number.isFinite(lng)

  return (
    <div className={cn("space-y-3", className)}>
      {subtitle && <p className="text-sm text-slate-600">{subtitle}</p>}
      {lastUpdatedAt && (
        <p className="text-xs text-slate-500">
          Dernière position GPS : {new Date(lastUpdatedAt).toLocaleString("fr-FR")}
        </p>
      )}
      {hasPosition ? (
        <>
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-100 shadow-inner">
            <iframe
              title="Carte — position du bus (chauffeur)"
              className={cn(
                "block h-[min(420px,55vh)] w-full min-h-[240px] bg-white",
                iframeClassName
              )}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              src={osmEmbedUrl(lat!, lng!)}
            />
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
            <span className="font-mono tabular-nums">
              {lat!.toFixed(5)}, {lng!.toFixed(5)}
            </span>
            <Link
              href={osmExternalMapUrl(lat!, lng!)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-blue-600 hover:text-blue-800 underline underline-offset-2"
            >
              <ExternalLink className="h-3.5 w-3.5 shrink-0" />
              Agrandir la carte (OpenStreetMap)
            </Link>
          </div>
        </>
      ) : (
        <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-slate-200 bg-slate-50 px-4 py-12 text-center text-sm text-slate-500">
          <MapPin className="h-8 w-8 text-slate-400" aria-hidden />
          <p>En attente de la première position GPS du chauffeur…</p>
          <p className="text-xs text-slate-400 max-w-sm">
            La carte s’affichera dès que le trajet est démarré et que le téléphone du chauffeur envoie la localisation.
          </p>
        </div>
      )}
    </div>
  )
}
