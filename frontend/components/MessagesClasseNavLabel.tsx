"use client"

type MessagesClasseNavLabelProps = {
  isActive?: boolean
  className?: string
}

/** Libellé menu : « Messages de la » + « classe » + badge EDT (emploi du temps). */
export function MessagesClasseNavLabel({ isActive, className }: MessagesClasseNavLabelProps) {
  return (
    <span
      className={
        className ??
        `text-sm font-semibold flex flex-wrap items-center gap-x-0.5 ${
          isActive ? "text-blue-900" : "text-slate-700 group-hover:text-blue-700"
        }`
      }
    >
      <span>Messages de la</span>{" "}
      <span className="inline-flex items-center gap-1">
        <span>classe</span>
        <span
          className="text-[9px] font-bold uppercase tracking-wide text-blue-700 bg-blue-50/90 border border-blue-200/80 rounded px-1 py-px shrink-0"
          title="Emploi du temps (EDT) : voir aussi la section Calendrier"
        >
          EDT
        </span>
      </span>
    </span>
  )
}
