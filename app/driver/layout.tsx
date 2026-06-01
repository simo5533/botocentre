import { PortalPageShell } from "@/frontend/components/portal/PortalPageShell"
import { DriverChrome } from "@/frontend/components/driver/DriverChrome"

export default function DriverLayout({ children }: { children: React.ReactNode }) {
  return (
    <PortalPageShell>
      <DriverChrome>{children}</DriverChrome>
    </PortalPageShell>
  )
}
