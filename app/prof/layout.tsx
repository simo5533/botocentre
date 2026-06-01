import { ProfChrome } from "@/frontend/components/prof/ProfChrome"

export default function ProfLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="portal-shell-bg min-h-dvh">
      <ProfChrome>{children}</ProfChrome>
    </div>
  )
}
