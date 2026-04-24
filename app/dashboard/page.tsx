"use client"

import { useState, useEffect } from "react"
import { Sidebar } from "@/components/sidebar"
import { ProtectedRoute } from "@/components/protected-route"
import { Navbar } from "@/components/navbar"
import { HeroCard } from "@/components/hero-card"
import { StatsRow } from "@/components/stats-row"
import { AttestationPanel } from "@/components/attestation-panel"
import { ChatAssistant } from "@/components/ChatAssistant"
import { isChatProUIEnabled } from "@/lib/chat-pro/featureFlags"
import { ChatProShell } from "@/components/chat-pro/ChatProShell"
import { motion, AnimatePresence } from "framer-motion"
import dynamic from "next/dynamic"
import type { DashboardSection } from "@/lib/types"
import { isDashboardV2Enabled } from "@/lib/featureFlags"
import { DashboardV2 } from "@/components/dashboard-v2/DashboardV2"

// Lazy load heavy sections for code splitting
const AttestationsSectionLazy = dynamic(
  () => import("@/components/AttestationsSection").then((mod) => ({ default: mod.AttestationsSection })),
  { ssr: false }
)

const DocumentsSectionLazy = dynamic(
  () => import("@/components/DocumentsSection").then((mod) => ({ default: mod.DocumentsSection })),
  { ssr: false }
)

const InscriptionsSectionLazy = dynamic(
  () => import("@/components/InscriptionsSection").then((mod) => ({ default: mod.InscriptionsSection })),
  { ssr: false }
)

const CalendarSectionLazy = dynamic(
  () => import("@/components/CalendarSection").then((mod) => ({ default: mod.CalendarSection })),
  { ssr: false }
)

const SupportSectionLazy = dynamic(
  () => import("@/components/SupportSection").then((mod) => ({ default: mod.SupportSection })),
  { ssr: false }
)

export default function DashboardPage() {
  // Feature flag: Use V2 dashboard if enabled
  const useV2 = isDashboardV2Enabled()

  const [activeSection, setActiveSection] = useState<DashboardSection>("overview")
  const [isChatFullscreen, setIsChatFullscreen] = useState(false)

  useEffect(() => {
    if (!isChatFullscreen) return
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsChatFullscreen(false)
      }
    }
    window.addEventListener("keydown", handleEscape)
    return () => window.removeEventListener("keydown", handleEscape)
  }, [isChatFullscreen])

  const handleOpenFullscreen = () => setIsChatFullscreen(true)
  const handleCloseFullscreen = () => setIsChatFullscreen(false)
  const handleChangeSection = (section: DashboardSection) => setActiveSection(section)

  // Render V2 dashboard if enabled
  if (useV2) {
    return (
      <ProtectedRoute>
        <DashboardV2 />
      </ProtectedRoute>
    )
  }

  // Original dashboard (V1)
  return (
    <ProtectedRoute>
      <div className="min-h-screen flex bg-gradient-to-br from-slate-50 via-emerald-50/30 to-slate-50">
        {/* Left Sidebar */}
        <Sidebar activeSection={activeSection} onChangeSection={handleChangeSection} />

        {/* Main Content Area */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Top Navbar */}
          <Navbar />

          {/* Main Scrollable Content */}
          <main id="main-content" className="flex-1 overflow-y-auto">
            <div className="max-w-7xl mx-auto p-6 lg:p-8 space-y-8">
              {/* Hero Welcome Section */}
              {activeSection === "overview" && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4 }}
                >
                  <HeroCard onStartChat={handleOpenFullscreen} />
                </motion.div>
              )}

              {/* Statistics Row */}
              {activeSection === "overview" && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4, delay: 0.1 }}
                >
                  <StatsRow />
                </motion.div>
              )}

              {/* Main Content Grid - 3 Column Layout */}
              <AnimatePresence mode="wait">
                {activeSection === "overview" && (
                  <motion.div
                    key="overview"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                    transition={{ duration: 0.3 }}
                    className="grid grid-cols-1 lg:grid-cols-12 gap-6"
                  >
                    {/* Center: Main Content (8 columns) */}
                    <div className="lg:col-span-8 space-y-6">
                      {isChatProUIEnabled() ? (
                        <div className="h-[600px] rounded-xl overflow-hidden border border-emerald-500/20 bg-white/70 dark:bg-slate-900/70 backdrop-blur-xl">
                          <ChatProShell />
                        </div>
                      ) : (
                        <ChatAssistant
                          isFullscreen={isChatFullscreen}
                          onOpenFullscreen={handleOpenFullscreen}
                          onCloseFullscreen={handleCloseFullscreen}
                        />
                      )}
                    </div>

                    {/* Right: Summary Panel (4 columns) */}
                    <div className="lg:col-span-4 space-y-6">
                      <AttestationPanel />
                    </div>
                  </motion.div>
                )}

                {activeSection === "attestations" && (
                  <motion.div
                    key="attestations"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                    transition={{ duration: 0.3 }}
                  >
                    <AttestationsSectionLazy />
                  </motion.div>
                )}

                {activeSection === "documents" && (
                  <motion.div
                    key="documents"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                    transition={{ duration: 0.3 }}
                  >
                    <DocumentsSectionLazy />
                  </motion.div>
                )}

                {activeSection === "inscriptions" && (
                  <motion.div
                    key="inscriptions"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                    transition={{ duration: 0.3 }}
                  >
                    <InscriptionsSectionLazy onOpenChat={handleOpenFullscreen} />
                  </motion.div>
                )}

                {activeSection === "calendar" && (
                  <motion.div
                    key="calendar"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                    transition={{ duration: 0.3 }}
                  >
                    <CalendarSectionLazy />
                  </motion.div>
                )}

                {activeSection === "support" && (
                  <motion.div
                    key="support"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                    transition={{ duration: 0.3 }}
                  >
                    <SupportSectionLazy onOpenChat={handleOpenFullscreen} />
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </main>
        </div>

        {/* Fullscreen Chat Modal */}
        {isChatFullscreen && (
          <>
            {isChatProUIEnabled() ? (
              <div className="fixed inset-0 z-50">
                <ChatProShell onClose={handleCloseFullscreen} />
              </div>
            ) : (
              <ChatAssistant
                isFullscreen={isChatFullscreen}
                onOpenFullscreen={handleOpenFullscreen}
                onCloseFullscreen={handleCloseFullscreen}
              />
            )}
          </>
        )}
      </div>
    </ProtectedRoute>
  )
}
