/**
 * Fond visuel global BoToSchool — plume (image fournie par la maquette)
 */
export function PortalThemeBackground() {
  return (
    <div className="portal-theme-bg pointer-events-none fixed inset-0 z-0" aria-hidden>
      <img
        src="/portal-feather-bg.png"
        alt=""
        className="h-full w-full object-cover object-[72%_28%] sm:object-[75%_25%]"
        decoding="async"
      />
      <div
        className="absolute inset-0 bg-gradient-to-br from-white/15 via-sky-50/5 to-blue-50/20"
        aria-hidden
      />
    </div>
  )
}
