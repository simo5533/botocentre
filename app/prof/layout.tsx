import { ProfShell } from "@/frontend/components/prof/ProfShell"

export default function ProfLayout({ children }: { children: React.ReactNode }) {
  return <ProfShell>{children}</ProfShell>
}
