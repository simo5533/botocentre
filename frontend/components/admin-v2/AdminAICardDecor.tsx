"use client"

/** Fond carte Assistant IA — dégradé bleu + points lumineux (maquette) */
export function AdminAICardDecor() {
  return (
    <div className="admin-ai-card-decor pointer-events-none absolute inset-0 overflow-hidden rounded-3xl" aria-hidden>
      <div className="admin-ai-card-gradient" />
      <span className="admin-bokeh-dot absolute left-[18%] top-[22%] h-1.5 w-1.5" />
      <span className="admin-bokeh-dot absolute right-[30%] top-[35%] h-2 w-2 opacity-70" />
      <span className="admin-bokeh-dot absolute left-[42%] bottom-[18%] h-1.5 w-1.5 opacity-50" />
    </div>
  )
}
