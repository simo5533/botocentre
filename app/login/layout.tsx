import { PortalPageShell } from "@/frontend/components/portal/PortalPageShell"

export default function LoginLayout({ children }: { children: React.ReactNode }) {
  return <PortalPageShell>{children}</PortalPageShell>
}
