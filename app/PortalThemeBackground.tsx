/**
 * Fond visuel global — SVG inclus dans le bundle (pas de requête /public, pas de 404 possible).
 * Si tu remplaces l’illustration, mets à jour ce fichier (ou re-synchronise avec public/portal-theme-bg.svg).
 */
export function PortalThemeBackground() {
  return (
    <div
      className="pointer-events-none fixed inset-0 z-0 h-[100dvh] w-full overflow-hidden"
      aria-hidden
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 1920 1080"
        preserveAspectRatio="xMidYMid slice"
        className="h-full w-full min-h-[100dvh] block"
        aria-hidden
        focusable="false"
      >
        <defs>
          <linearGradient id="portalBgLin" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#E8F0FE" />
            <stop offset="45%" stopColor="#DBEAFE" />
            <stop offset="100%" stopColor="#BFDBFE" />
          </linearGradient>
          <radialGradient id="portalBgR1" cx="78%" cy="18%" r="0.55" fx="78%" fy="18%">
            <stop offset="0%" stopColor="#fff" stopOpacity="0.95" />
            <stop offset="45%" stopColor="#EFF6FF" stopOpacity="0.4" />
            <stop offset="100%" stopColor="#BFDBFE" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="portalBgR2" cx="20%" cy="75%" r="0.5" fx="20%" fy="75%">
            <stop offset="0%" stopColor="#F8FAFC" stopOpacity="0.7" />
            <stop offset="60%" stopColor="#DBEAFE" stopOpacity="0.25" />
            <stop offset="100%" stopColor="#93C5FD" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="100%" height="100%" fill="url(#portalBgLin)" />
        <g opacity={0.55}>
          <path
            fill="#60A5FA"
            d="M1240 80c180 40 320 200 300 400-20 200-200 360-400 400s-400-40-500-200c-100-160-80-360 40-500 120-140 360-200 560-100z"
            opacity="0.35"
          />
          <path
            fill="#93C5FD"
            d="M1580 420c100 80 120 240 0 360s-300 100-420 0-140-300-40-420 200-200 460 60z"
            opacity="0.4"
          />
          <path
            fill="#E0E7FF"
            d="M200 200c-80 100-100 240 0 360s260 120 400 40 200-200 100-360-200-200-500-40z"
            opacity="0.5"
          />
        </g>
        <rect width="100%" height="100%" fill="url(#portalBgR1)" />
        <rect width="100%" height="100%" fill="url(#portalBgR2)" />
      </svg>
      <div
        className="absolute inset-0 bg-gradient-to-br from-white/30 via-sky-50/20 to-indigo-100/15"
        aria-hidden
      />
    </div>
  )
}
