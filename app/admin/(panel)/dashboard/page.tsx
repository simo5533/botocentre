/**
 * Admin Dashboard — maquette « Tableau de bord IA »
 */

"use client"

import { useState, useEffect } from "react"
import { motion } from "framer-motion"
import { AdminDashboardHero } from "@/frontend/components/admin-v2/AdminDashboardHero"
import { KPICard } from "@/frontend/components/admin-v2/KPICard"
import { AdminAIAssistantCard } from "@/frontend/components/admin-v2/AdminAIAssistantCard"
import { AdminChatAssistant } from "@/frontend/components/admin-v2/AdminChatAssistant"
import { PortalPageWrapper } from "@/frontend/components/portal/design"
import { PortalEnvelopeBanner } from "@/frontend/components/portal/PortalEnvelopeBanner"
import { PORTAL_MOBILE_TAGLINE } from "@/lib/portal-brand"
import { PortalFeatherCard } from "@/frontend/components/portal/design/PortalFeatherCard"
import { StaggerChildren, StaggerItem } from "@/frontend/components/motion/StaggerChildren"

interface AdminStats {
  totalStudents: number
  totalAttestations: number
  pendingAttestations: number
  completedAttestations: number
  totalMessages: number
}

export default function AdminDashboardPage() {
  const [chatOpen, setChatOpen] = useState(false)
  const [stats, setStats] = useState<AdminStats>({
    totalStudents: 0,
    totalAttestations: 0,
    pendingAttestations: 0,
    completedAttestations: 0,
    totalMessages: 0,
  })
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    fetch("/api/admin/stats", { credentials: "include" })
      .then(async (res) => {
        if (!res.ok) {
          setIsLoading(false)
          return
        }
        const data = await res.json()
        if (data.success) setStats(data.data)
      })
      .catch(() => {})
      .finally(() => setIsLoading(false))
  }, [])

  if (isLoading) {
    return (
      <div className="flex min-h-[50vh] flex-col items-center justify-center gap-3">
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-blue-200 border-t-blue-600" />
        <p className="text-sm text-slate-500">Chargement du tableau de bord…</p>
      </div>
    )
  }

  return (
    <PortalPageWrapper className="admin-dashboard-page !px-0">
      <div className="overflow-hidden rounded-[24px] shadow-[0_20px_50px_rgba(8,43,80,0.22)]">
        <AdminDashboardHero onAnalyze={() => setChatOpen(true)} className="rounded-none shadow-none" />
        <PortalEnvelopeBanner variant="compact" className="rounded-none border-t border-white/50 px-4 py-3 sm:px-5">
          <p className="text-center text-xs font-medium text-slate-600 sm:text-sm">{PORTAL_MOBILE_TAGLINE}</p>
        </PortalEnvelopeBanner>
      </div>

      <AdminAIAssistantCard
        guideOpen={chatOpen}
        onOpenGuide={() => setChatOpen((v) => !v)}
      />

      <AdminChatAssistant open={chatOpen} onClose={() => setChatOpen(false)} />

      <StaggerChildren className="flex flex-col gap-[18px] sm:gap-5">
        <StaggerItem>
          <KPICard
            variant="blue"
            title="Étudiants"
            value={stats.totalStudents}
            description="Total inscrits"
            href="/admin/students"
            index={0}
          />
        </StaggerItem>
        <StaggerItem>
          <KPICard
            variant="purple"
            title="Attestations"
            value={stats.totalAttestations}
            description="Demandes reçues"
            href="/admin/attestations"
            index={1}
          />
        </StaggerItem>
        <StaggerItem>
          <KPICard
            variant="orange"
            title="Demandes en attente"
            value={stats.pendingAttestations}
            description="À traiter aujourd'hui"
            statusLabel="Priorité du jour"
            href="/admin/attestations"
            index={2}
          />
        </StaggerItem>
      </StaggerChildren>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.4 }}
        className="hidden sm:block"
      >
        <PortalFeatherCard variant="horizontal" kpiTone="purple" className="overflow-hidden">
            <h3 className="portal-feather-card-title mb-4 px-1 text-sm sm:text-base">Statut des attestations</h3>
          <div className="space-y-4">
            <div>
              <div className="mb-1 flex justify-between text-sm">
                <span className="text-[#64748B]">En cours</span>
                <span className="font-medium text-[#102A43]">{stats.pendingAttestations}</span>
              </div>
              <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-orange-500 transition-all duration-500"
                  style={{
                    width: `${stats.totalAttestations > 0 ? (stats.pendingAttestations / stats.totalAttestations) * 100 : 0}%`,
                  }}
                />
              </div>
            </div>
            <div>
              <div className="mb-1 flex justify-between text-sm">
                <span className="text-[#64748B]">Terminées</span>
                <span className="font-medium text-[#102A43]">{stats.completedAttestations}</span>
              </div>
              <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-[#1D6FFF] transition-all duration-500"
                  style={{
                    width: `${stats.totalAttestations > 0 ? (stats.completedAttestations / stats.totalAttestations) * 100 : 0}%`,
                  }}
                />
              </div>
            </div>
          </div>
        </PortalFeatherCard>
      </motion.div>
    </PortalPageWrapper>
  )
}
