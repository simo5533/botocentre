/**
 * Fond global BoToSchool — dégradé ciel uniquement (sans plume)
 */
export function PortalThemeBackground() {
  return (
    <div className="portal-theme-bg pointer-events-none fixed inset-0 z-0" aria-hidden>
      <div className="portal-theme-sky absolute inset-0" />
    </div>
  )
}
