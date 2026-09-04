"use client"

import { AgentSidebar } from "@/frontend/components/agent-ui"
import { AICompanion } from "@/frontend/components/ai-companion/AICompanion"

export function AdminAgentWorkspace() {
  return (
    <div className="agent-workspace-grid lg:grid lg:grid-cols-[minmax(0,280px)_minmax(0,1fr)] lg:gap-4">
      <AgentSidebar portal="admin" />
      <section className="flex min-h-0 min-w-0 flex-1 flex-col">
        <AICompanion
          portal="admin"
          variant="page"
          pageContext={{ pageModule: "agent", contextLabel: "Administration" }}
        />
      </section>
    </div>
  )
}
