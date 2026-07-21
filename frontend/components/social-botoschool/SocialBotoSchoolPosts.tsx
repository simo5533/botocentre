"use client"

import { SOCIAL_POSTS, getSocialPost, type SocialPostId } from "@/lib/social-botoschool/posts"
import { SOCIAL_FORMATS, type SocialFormat } from "@/lib/social-botoschool/dimensions"
import { SocialPostCard } from "./SocialPostCard"
import { cn } from "@/lib/utils"
import { useCallback, useState } from "react"
import { Copy, Check, Grid3X3, Maximize2, Camera } from "lucide-react"

type ViewMode = "grid" | "single"

/**
 * Page principale — 4 posts social media BotoSchool
 * Grille preview + mode single post + guide export
 */
export function SocialBotoSchoolPosts() {
  const [viewMode, setViewMode] = useState<ViewMode>("single")
  const [activePost, setActivePost] = useState<SocialPostId>(1)
  const [format, setFormat] = useState<SocialFormat>("feed")
  const [copiedId, setCopiedId] = useState<SocialPostId | null>(null)

  const active = getSocialPost(activePost)

  const copyCaption = useCallback(async (id: SocialPostId) => {
    const post = getSocialPost(id)
    await navigator.clipboard.writeText(post.caption)
    setCopiedId(id)
    setTimeout(() => setCopiedId(null), 2000)
  }, [])

  return (
    <div className="min-h-dvh bg-gradient-to-br from-[#f4f8ff] via-white to-[#eaf4ff] px-4 py-8 sm:px-6">
      {/* Header outil */}
      <header className="mx-auto mb-8 max-w-6xl">
        <h1 className="text-2xl font-bold text-[#102A43] sm:text-3xl">BotoSchool — Posts Social Media</h1>
        <p className="mt-2 text-[#64748B]">
          4 visuels premium · Instagram & Facebook · {SOCIAL_FORMATS[format].label}
        </p>
      </header>

      {/* Contrôles */}
      <div className="mx-auto mb-8 flex max-w-6xl flex-wrap items-center gap-3">
        <div className="flex rounded-full border border-[#2563EB]/20 bg-white p-1 shadow-sm">
          <button
            type="button"
            onClick={() => setViewMode("single")}
            className={cn(
              "flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition",
              viewMode === "single" ? "bg-[#2563EB] text-white" : "text-[#64748B] hover:text-[#102A43]",
            )}
          >
            <Maximize2 className="h-4 w-4" />
            Aperçu grand
          </button>
          <button
            type="button"
            onClick={() => setViewMode("grid")}
            className={cn(
              "flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition",
              viewMode === "grid" ? "bg-[#2563EB] text-white" : "text-[#64748B] hover:text-[#102A43]",
            )}
          >
            <Grid3X3 className="h-4 w-4" />
            Grille 4 posts
          </button>
        </div>

        <div className="flex rounded-full border border-[#2563EB]/20 bg-white p-1 shadow-sm">
          {(Object.keys(SOCIAL_FORMATS) as SocialFormat[]).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFormat(f)}
              className={cn(
                "rounded-full px-4 py-2 text-sm font-semibold transition",
                format === f ? "bg-[#0B3A67] text-white" : "text-[#64748B] hover:text-[#102A43]",
              )}
            >
              {SOCIAL_FORMATS[f].label}
            </button>
          ))}
        </div>
      </div>

      {/* Sélecteur posts (mode single) */}
      {viewMode === "single" && (
        <div className="mx-auto mb-6 flex max-w-6xl flex-wrap gap-2">
          {SOCIAL_POSTS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setActivePost(p.id)}
              className={cn(
                "rounded-xl border px-4 py-2.5 text-sm font-semibold transition",
                activePost === p.id
                  ? "border-[#2563EB] bg-[#2563EB] text-white shadow-md"
                  : "border-[#2563EB]/20 bg-white text-[#102A43] hover:border-[#2563EB]/40",
              )}
            >
              {p.label}
            </button>
          ))}
        </div>
      )}

      {/* Zone visuels */}
      {viewMode === "single" ? (
        <div className="mx-auto flex max-w-6xl flex-col items-center gap-8 lg:flex-row lg:items-start lg:justify-center">
          <div className="flex flex-col items-center">
            <SocialPostCard post={active} format={format} />
            <p className="mt-3 text-center text-xs text-[#64748B]">
              Cadre {SOCIAL_FORMATS[format].label} — capturez la zone avec bordure
            </p>
          </div>

          {/* Caption panel */}
          <aside className="w-full max-w-md rounded-2xl border border-[#2563EB]/15 bg-white/90 p-6 shadow-lg backdrop-blur-sm">
            <h2 className="text-lg font-bold text-[#102A43]">{active.label}</h2>
            <p className="mt-1 text-sm text-[#64748B]">Caption Facebook / Instagram</p>
            <pre className="mt-4 max-h-[360px] overflow-y-auto whitespace-pre-wrap rounded-xl bg-[#f4f8ff] p-4 text-sm leading-relaxed text-[#334155]">
              {active.caption}
            </pre>
            <button
              type="button"
              onClick={() => copyCaption(active.id)}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-[#2563EB] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#1D4ED8]"
            >
              {copiedId === active.id ? (
                <>
                  <Check className="h-4 w-4" /> Copié !
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" /> Copier la caption
                </>
              )}
            </button>
          </aside>
        </div>
      ) : (
        <div className="mx-auto grid max-w-[1200px] grid-cols-1 gap-10 sm:grid-cols-2">
          {SOCIAL_POSTS.map((post) => (
            <div key={post.id} className="flex flex-col items-center">
              <SocialPostCard post={post} format={format} />
              <div className="mt-4 flex w-full max-w-[400px] items-center justify-between gap-2">
                <span className="text-sm font-semibold text-[#102A43]">{post.label}</span>
                <button
                  type="button"
                  onClick={() => copyCaption(post.id)}
                  className="flex items-center gap-1 rounded-lg border border-[#2563EB]/20 px-3 py-1.5 text-xs font-medium text-[#2563EB] hover:bg-[#2563EB]/5"
                >
                  {copiedId === post.id ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                  Caption
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Guide export / screenshot */}
      <section className="mx-auto mt-14 max-w-3xl rounded-2xl border border-[#2563EB]/15 bg-white/95 p-8 shadow-lg">
        <div className="flex items-center gap-3">
          <Camera className="h-6 w-6 text-[#2563EB]" />
          <h2 className="text-xl font-bold text-[#102A43]">Export / Screenshot guide</h2>
        </div>
        <ol className="mt-6 space-y-4 text-[#475569]">
          <li className="flex gap-3">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#2563EB] text-sm font-bold text-white">
              1
            </span>
            <span>
              Choisissez le format <strong>1080×1350</strong> (feed) ou <strong>1080×1080</strong> (carré).
            </span>
          </li>
          <li className="flex gap-3">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#2563EB] text-sm font-bold text-white">
              2
            </span>
            <span>
              Mode <strong>Aperçu grand</strong> → sélectionnez Post 1 à 4. Zoomez le navigateur à <strong>100 %</strong>.
            </span>
          </li>
          <li className="flex gap-3">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#2563EB] text-sm font-bold text-white">
              3
            </span>
            <span>
              Capturez uniquement le cadre du visuel (outil capture Windows <kbd className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">Win+Shift+S</kbd>, Snipping Tool, ou extension navigateur).
            </span>
          </li>
          <li className="flex gap-3">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#2563EB] text-sm font-bold text-white">
              4
            </span>
            <span>
              Exportez en <strong>PNG</strong> à la taille native. Copiez la caption avec le bouton dédié.
            </span>
          </li>
          <li className="flex gap-3">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#2563EB] text-sm font-bold text-white">
              5
            </span>
            <span>
              Publiez sur Facebook / Instagram dans l&apos;ordre : Problème → Solution → Fonctions → Démo.
            </span>
          </li>
        </ol>
        <p className="mt-6 rounded-xl bg-[#f4f8ff] p-4 text-sm text-[#64748B]">
          <strong className="text-[#102A43]">Export PNG automatique :</strong> lancez{" "}
          <code className="rounded bg-white px-1.5 py-0.5 text-xs">npm run social:export</code> — génère 8
          fichiers PNG dans <code className="text-xs">deliverables/social-posts/</code>.
        </p>
        <p className="mt-3 rounded-xl bg-[#f4f8ff] p-4 text-sm text-[#64748B]">
          Astuce capture manuelle : source « Capture de fenêtre » sur le cadre visuel, résolution{" "}
          {SOCIAL_FORMATS[format].label}.
        </p>
      </section>
    </div>
  )
}
