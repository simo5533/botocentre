/**
 * Assistant Layout Component
 * 
 * 3-panel organized layout: Sidebar | Main Chat | Right Voice Panel
 */

"use client"

import { ReactNode } from "react"
import { AssistantSidebar } from "./AssistantSidebar"
import { AssistantMainPanel } from "./AssistantMainPanel"
import { AssistantRightPanel } from "./AssistantRightPanel"

export interface AssistantLayoutProps {
  children?: ReactNode
}

export function AssistantLayout({ children }: AssistantLayoutProps) {
  return (
    <div className="assistant-theme relative z-10">
      <div className="container mx-auto px-4 py-6 h-screen flex gap-6">
        {/* Left Sidebar */}
        <div className="hidden lg:block w-80 flex-shrink-0">
          <AssistantSidebar />
        </div>

        {/* Main Chat Panel */}
        <div className="flex-1 min-w-0">
          <AssistantMainPanel>{children}</AssistantMainPanel>
        </div>

        {/* Right Voice Panel */}
        <div className="hidden xl:block w-96 flex-shrink-0">
          <AssistantRightPanel />
        </div>
      </div>
    </div>
  )
}

