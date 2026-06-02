/**
 * Plume décorative — uniquement page /login (plein écran)
 */
export function LoginFeatherBackground() {
  return (
    <div className="login-feather-bg pointer-events-none fixed inset-0 z-0" aria-hidden>
      <img
        src="/login-feather-bg.png"
        alt=""
        className="login-feather-img"
        decoding="async"
        fetchPriority="high"
      />
    </div>
  )
}
