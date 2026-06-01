import { ParentChrome } from "@/frontend/components/parent/ParentChrome"

export default function ParentLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="portal-shell-bg min-h-dvh">
      <ParentChrome>{children}</ParentChrome>
    </div>
  )
}
