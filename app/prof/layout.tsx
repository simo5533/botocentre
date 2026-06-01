import { ProfChrome } from "@/frontend/components/prof/ProfChrome"
import { ProfMobileBar } from "@/frontend/components/mobile/ProfMobileBar"
import { PortalPageShell } from "@/frontend/components/portal/PortalPageShell"

export default function ProfLayout({ children }: { children: React.ReactNode }) {
  return (
    <PortalPageShell>
      <ProfChrome>{children}</ProfChrome>
      <ProfMobileBar />
    </PortalPageShell>
  )
}