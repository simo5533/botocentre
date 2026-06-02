"use client"

/** Fond carte Assistant IA — verre + plume discrète à droite */
export function AdminAICardDecor() {
  return (
    <div className="admin-ai-card-decor pointer-events-none absolute inset-0 overflow-hidden rounded-3xl" aria-hidden>
      <div className="admin-ai-card-gradient" />
      <div className="admin-kpi-card-feather admin-kpi-card-feather-ai" />
    </div>
  )
}
