/**
 * Voice Assistant Page
 * 
 * Minimal full-screen voice-only assistant experience
 */

"use client"

import { ProtectedRoute } from "@/frontend/components/ProtectedRoute"
import { ErrorBoundary } from "@/frontend/components/ErrorBoundary"
import { VoiceAssistantPage } from "./VoiceAssistantPage"

export default function AssistantPage() {
  return (
    <ErrorBoundary>
      <ProtectedRoute>
        <VoiceAssistantPage />
      </ProtectedRoute>
    </ErrorBoundary>
  )
}

