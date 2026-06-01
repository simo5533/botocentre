import { ParentChrome } from "@/frontend/components/parent/ParentChrome"
import { ParentMobileBar } from "@/frontend/components/mobile/ParentMobileBar"
import { PortalPageShell } from "@/frontend/components/portal/PortalPageShell"

export default function ParentLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <PortalPageShell>
      <ParentChrome>{children}</ParentChrome>
      <ParentMobileBar />
    </PortalPageShell>
  )
}
