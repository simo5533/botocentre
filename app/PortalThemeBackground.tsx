/**
 * Fond visuel global BoToSchool — plume claire (sync avec public/portal-theme-bg.svg)
 */
export function PortalThemeBackground() {
  return (
    <div className="portal-theme-bg pointer-events-none fixed inset-0 z-0" aria-hidden>
      <img
        src="/portal-theme-bg.svg"
        alt=""
        className="h-full w-full object-cover object-right-top"
        decoding="async"
      />
      <div
        className="absolute inset-0 bg-gradient-to-br from-white/25 via-sky-50/10 to-blue-100/20"
        aria-hidden
      />
    </div>
  )
}
