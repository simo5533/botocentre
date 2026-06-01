import { PortalPageShell } from "@/frontend/components/portal/PortalPageShell"

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return <PortalPageShell>{children}</PortalPageShell>
}
