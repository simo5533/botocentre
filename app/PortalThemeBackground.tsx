/**
 * Fond BoToSchool — dégradé ciel + plume (maquette Tableau de bord IA)
 */
export function PortalThemeBackground() {
  return (
    <div className="portal-theme-bg pointer-events-none fixed inset-0 z-0" aria-hidden>
      <div className="portal-theme-sky absolute inset-0" />
      <img
        src="/portal-feather-bg.png"
        alt=""
        className="portal-feather-img"
        decoding="async"
        fetchPriority="low"
      />
      <div className="portal-theme-vignette absolute inset-0" aria-hidden />
    </div>
  )
}
