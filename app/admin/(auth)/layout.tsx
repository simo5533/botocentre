import { PortalPageShell } from "@/frontend/components/portal/PortalPageShell"

export default function AdminAuthLayout({ children }: { children: React.ReactNode }) {
  return <PortalPageShell>{children}</PortalPageShell>
}
