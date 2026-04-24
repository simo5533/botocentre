/**
 * Admin Auth Layout
 * 
 * Minimal layout for authentication pages (login)
 * No sidebar, no protected content
 */

export default function AdminAuthLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return <>{children}</>
}

