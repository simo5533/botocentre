"use client"

import { useState, useEffect, Suspense } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { Sidebar } from "@/frontend/components/sidebar"
import { ProtectedRoute } from "@/frontend/components/ProtectedRoute"
import { Navbar } from "@/frontend/components/navbar"
import { PortalConnectedFooter } from "@/frontend/components/portal/PortalConnectedFooter"
import { HeroCard, StatsRow, AttestationPanel, OrientationCard } from "@/frontend/components/dashboard"
import { ChatAssistant } from "@/frontend/components/chat-core"
import { isChatProUIEnabled } from "@/lib/chat-pro/featureFlags"
import { ChatProShell } from "@/frontend/components/chat-pro/ChatProShell"
import { motion, AnimatePresence } from "framer-motion"
import dynamic from "next/dynamic"
import type { DashboardSection } from "@/lib/types"
import { isDashboardV2Enabled } from "@/lib/featureFlags"
import { DashboardV2 } from "@/frontend/components/dashboard-v2/DashboardV2"
import { StudentMobileNav } from "@/frontend/components/StudentMobileNav"

// Lazy load heavy sections for code splitting
const AttestationsSectionLazy = dynamic(
  () => import("@/frontend/components/dashboard").then((mod) => ({ default: mod.AttestationsSection })),
  { ssr: false }
)

const DocumentsSectionLazy = dynamic(
  () => import("@/frontend/components/dashboard").then((mod) => ({ default: mod.DocumentsSection })),
  { ssr: false }
)

const InscriptionsSectionLazy = dynamic(
  () => import("@/frontend/components/dashboard").then((mod) => ({ default: mod.InscriptionsSection })),
  { ssr: false }
)

const CalendarSectionLazy = dynamic(
  () => import("@/frontend/components/dashboard").then((mod) => ({ default: mod.CalendarSection })),
  { ssr: false }
)

const ClassMessagesSectionLazy = dynamic(
  () => import("@/frontend/components/dashboard").then((mod) => ({ default: mod.ClassMessagesSection })),
  { ssr: false }
)

const SupportSectionLazy = dynamic(
  () => import("@/frontend/components/dashboard").then((mod) => ({ default: mod.SupportSection })),
  { ssr: false }
)
const AbsencesSectionLazy = dynamic(
  () => import("@/frontend/components/dashboard").then((mod) => ({ default: mod.AbsencesSection })),
  { ssr: false }
)
const GradesSectionLazy = dynamic(
  () => import("@/frontend/components/dashboard").then((mod) => ({ default: mod.GradesSection })),
  { ssr: false }
)
const CanteenSectionLazy = dynamic(
  () => import("@/frontend/components/dashboard").then((mod) => ({ default: mod.CanteenSection })),
  { ssr: false }
)

export default function DashboardPage() {
  return (
    <Suspense fallback={null}>
      <DashboardPageInner />
    </Suspense>
  )
}

function DashboardPageInner() {
  const useV2 = isDashboardV2Enabled()
  const router = useRouter()
  const searchParams = useSearchParams()

  const [activeSection, setActiveSection] = useState<DashboardSection>("overview")
  const [isChatFullscreen, setIsChatFullscreen] = useState(false)

  useEffect(() => {
    const section = searchParams.get("section")
    if (section === "inscriptions") {
      router.replace("/dashboard/inscriptions")
      return
    }
    const allowed: DashboardSection[] = [
      "overview",
      "attestations",
      "documents",
      "calendar",
      "class",
      "support",
      "absences",
      "notes",
      "canteen",
    ]
    if (section && allowed.includes(section as DashboardSection)) {
      setActiveSection(section as DashboardSection)
    } else {
      setActiveSection("overview")
    }
  }, [searchParams, router])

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
  // Render V2 dashboard if enabled (mobile + desktop)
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
      <div className="min-h-screen flex bg-gradient-to-br from-white/25 via-sky-50/20 to-blue-50/15">
        {/* Left Sidebar */}
        <Suspense fallback={null}>
          <Sidebar />
        </Suspense>

        {/* Main Content Area */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Top Navbar */}
          <Navbar />

          {/* Main Scrollable Content */}
          <main id="main-content" className="portal-connected-cards-scope portal-student-cards-scope flex-1 overflow-y-auto">
            <div className="max-w-7xl mx-auto p-6 lg:p-8 space-y-8">
              <Suspense fallback={null}>
                <StudentMobileNav sticky={false} />
              </Suspense>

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
              <AnimatePresence mode="sync" initial={false}>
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
                        <div className="portal-feather-card-no-feather h-[600px] overflow-hidden rounded-xl border border-blue-500/20 bg-white/70 backdrop-blur-xl dark:bg-slate-900/70">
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
                      <OrientationCard />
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

                {activeSection === "absences" && (
                  <motion.div
                    key="absences"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                    transition={{ duration: 0.3 }}
                  >
                    <AbsencesSectionLazy />
                  </motion.div>
                )}

                {activeSection === "notes" && (
                  <motion.div
                    key="notes"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                    transition={{ duration: 0.3 }}
                  >
                    <GradesSectionLazy />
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

                {activeSection === "class" && (
                  <motion.div
                    key="class"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                    transition={{ duration: 0.3 }}
                  >
                    <ClassMessagesSectionLazy />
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

                {activeSection === "canteen" && (
                  <motion.div
                    key="canteen"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                    transition={{ duration: 0.3 }}
                  >
                    <CanteenSectionLazy />
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </main>

          <PortalConnectedFooter />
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
