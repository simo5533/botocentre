"use client"

/** Fond carte Assistant IA — extrait maquette */
export function AdminAICardDecor() {
  return (
    <div className="admin-ai-card-decor pointer-events-none absolute inset-0 overflow-hidden rounded-3xl" aria-hidden>
      <img
        src="/admin-card-decor-ai.png"
        alt=""
        className="admin-kpi-decor-photo"
        decoding="async"
      />
      <div className="admin-kpi-decor-wash" />
    </div>
  )
}
