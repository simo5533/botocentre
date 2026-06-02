/**
 * Plume décorative — uniquement page /login
 */
export function LoginFeatherBackground() {
  return (
    <div className="login-feather-bg pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      <div className="login-feather-sky absolute inset-0" />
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
