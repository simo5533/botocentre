import { overlaps } from "@/lib/centre/rules"
import type { PersonalScheduleSlot } from "@/lib/subjects/groups"

const DAYS = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi"] as const

export function PersonalSchedule({ slots }: { slots: PersonalScheduleSlot[] }) {
  if (slots.length === 0) {
    return <p className="py-2 text-sm text-slate-500">Aucune séance programmée.</p>
  }

  return (
    <div className="mt-3 grid gap-4 md:grid-cols-2">
      {DAYS.map((day, index) => {
        const sessions = slots
          .filter((slot) => slot.dayOfWeek === index)
          .sort((a, b) => a.startTime.localeCompare(b.startTime) || a.id - b.id)
        if (sessions.length === 0) return null

        return (
          <section key={day} className="min-w-0 rounded-xl border border-slate-200">
            <h4 className="rounded-t-xl bg-slate-50 px-4 py-2 text-sm font-semibold text-slate-800">{day}</h4>
            <ul aria-label={day} className="divide-y divide-slate-100">
              {sessions.map((slot) => {
                const conflict = sessions.some((other) => other.id !== slot.id && overlaps(slot, other))
                return (
                  <li key={slot.id} className="flex flex-wrap items-baseline gap-x-4 gap-y-1 px-4 py-3 text-sm">
                    <span className="whitespace-nowrap font-medium tabular-nums text-slate-600">
                      {slot.startTime} – {slot.endTime}
                    </span>
                    <div className="min-w-0 flex-1 basis-32">
                      <p className="break-words font-semibold text-slate-900">{slot.subject}</p>
                      <p className="break-words text-slate-600">{[slot.className, slot.room].filter(Boolean).join(" · ")}</p>
                      {conflict && <p className="text-xs font-medium text-amber-800">Chevauchement horaire</p>}
                    </div>
                  </li>
                )
              })}
            </ul>
          </section>
        )
      })}
    </div>
  )
}
