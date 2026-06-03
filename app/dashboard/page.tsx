"use client"

import { useState, useEffect } from "react"
import { Sidebar } from "@/frontend/components/sidebar"
import { ProtectedRoute } from "@/frontend/components/ProtectedRoute"
import { Navbar } from "@/frontend/components/navbar"
import { SocialLinksBar } from "@/frontend/components/SocialLinksBar"
import { HeroCard, StatsRow, AttestationPanel, OrientationCard } from "@/frontend/components/dashboard"
import { ChatAssistant } from "@/frontend/components/chat-core"
import { isChatProUIEnabled } from "@/lib/chat-pro/featureFlags"
import { ChatProShell } from "@/frontend/components/chat-pro/ChatProShell"
import { motion, AnimatePresence } from "framer-motion"
import dynamic from "next/dynamic"
import type { DashboardSection } from "@/lib/types"
import { isDashboardV2Enabled } from "@/lib/featureFlags"
import { DashboardV2 } from "@/frontend/components/dashboard-v2/DashboardV2"
import {
  LayoutDashboard,
  FileCheck,
  ClipboardList,
  Calendar,
  FileText,
  MessageCircle,
} from "lucide-react"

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
  // Feature flag: Use V2 dashboard if enabled
  const useV2 = isDashboardV2Enabled()
  const [isMobile, setIsMobile] = useState(false)

  const [activeSection, setActiveSection] = useState<DashboardSection>("overview")
  const [isChatFullscreen, setIsChatFullscreen] = useState(false)

  useEffect(() => {
    if (typeof window === "undefined") return
    const media = window.matchMedia("(max-width: 1023px)")
    const apply = () => setIsMobile(media.matches)
    apply()
    media.addEventListener("change", apply)
    return () => media.removeEventListener("change", apply)
  }, [])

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
  const mobileNavItems: Array<{ key: DashboardSection; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { key: "overview", label: "Dashboard", icon: LayoutDashboard },
    { key: "notes", label: "Notes", icon: FileCheck },
    { key: "absences", label: "Absences", icon: ClipboardList },
    { key: "calendar", label: "Calendrier", icon: Calendar },
    { key: "attestations", label: "Attestations", icon: FileText },
    { key: "support", label: "Support", icon: MessageCircle },
  ]

  // Render V2 dashboard if enabled
  // Keep mobile on V1 layout for reliability and performance.
  if (useV2 && !isMobile) {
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
        <Sidebar activeSection={activeSection} onChangeSection={handleChangeSection} />

        {/* Main Content Area */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Top Navbar */}
          <Navbar />

          {/* Main Scrollable Content */}
          <main id="main-content" className="flex-1 overflow-y-auto">
            <div className="max-w-7xl mx-auto p-6 lg:p-8 space-y-8">
              <div className="flex gap-2 overflow-x-auto rounded-2xl border border-blue-100/80 bg-white/80 p-2 lg:hidden">
                {mobileNavItems.map((item) => {
                  const Icon = item.icon
                  const active = activeSection === item.key
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => handleChangeSection(item.key)}
                      className={`flex min-w-[88px] shrink-0 flex-col items-center gap-1 rounded-xl px-3 py-2 text-xs font-medium transition ${
                        active
                          ? "bg-blue-600 text-white shadow-md"
                          : "bg-blue-50/70 text-blue-800 hover:bg-blue-100"
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                      <span>{item.label}</span>
                    </button>
                  )
                })}
              </div>

              <div className="flex flex-col items-center gap-2 rounded-2xl border border-blue-100/80 bg-white/80 p-4 lg:hidden">
                <p className="text-xs font-medium text-slate-500">Réseaux sociaux</p>
                <SocialLinksBar iconClassName="h-4 w-4" />
              </div>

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
                        <div className="h-[600px] rounded-xl overflow-hidden border border-blue-500/20 bg-white/70 dark:bg-slate-900/70 backdrop-blur-xl">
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
