/**
 * Admin Dashboard — maquette « Tableau de bord IA »
 */

"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { motion } from "framer-motion"
import { AppWindow, ArrowRight } from "lucide-react"
import { AdminDashboardHero } from "@/frontend/components/admin-v2/AdminDashboardHero"
import { KPICard } from "@/frontend/components/admin-v2/KPICard"
import { AdminAIAssistantCard } from "@/frontend/components/admin-v2/AdminAIAssistantCard"
import { AdminChatAssistant } from "@/frontend/components/admin-v2/AdminChatAssistant"
import { PortalPageWrapper } from "@/frontend/components/portal/design"
import { PortalFeatherCard } from "@/frontend/components/portal/design/PortalFeatherCard"
import { StaggerChildren, StaggerItem } from "@/frontend/components/motion/StaggerChildren"

interface AdminStats {
  totalStudents: number
  totalAttestations: number
  pendingAttestations: number
  completedAttestations: number
  totalMessages: number
  yearMonth?: string
  paidThisMonth?: number
  unpaidThisMonth?: number
}

function formatYearMonthFr(ym: string | undefined): string {
  if (!ym) return "ce mois"
  const m = ym.match(/^(\d{4})-(\d{2})$/)
  if (!m) return ym
  const months = [
    "janvier", "février", "mars", "avril", "mai", "juin",
    "juillet", "août", "septembre", "octobre", "novembre", "décembre",
  ]
  const idx = parseInt(m[2], 10) - 1
  return idx >= 0 && idx < 12 ? `${months[idx]} ${m[1]}` : ym
}

export default function AdminDashboardPage() {
  const [chatOpen, setChatOpen] = useState(false)
  const [stats, setStats] = useState<AdminStats>({
    totalStudents: 0,
    totalAttestations: 0,
    pendingAttestations: 0,
    completedAttestations: 0,
    totalMessages: 0,
    yearMonth: "",
    paidThisMonth: 0,
    unpaidThisMonth: 0,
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
    <PortalPageWrapper
      data-visual-lock="ai-dashboard"
      className="admin-dashboard-page !px-0"
    >
      <AdminDashboardHero onAnalyze={() => setChatOpen(true)} />

      <AdminAIAssistantCard
        guideOpen={chatOpen}
        onOpenGuide={() => setChatOpen((v) => !v)}
      />

      <AdminChatAssistant open={chatOpen} onClose={() => setChatOpen(false)} />

      <StaggerChildren className="portal-kpi-grid">
        <StaggerItem>
          <KPICard
            variant="blue"
            title="Élèves"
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
            variant="green"
            title="Trésorerie"
            value={stats.paidThisMonth ?? 0}
            splitStats={{
              paid: stats.paidThisMonth ?? 0,
              unpaid: stats.unpaidThisMonth ?? 0,
              paidLabel: "payés",
              unpaidLabel: "non payés",
            }}
            description={`Scolarité — ${formatYearMonthFr(stats.yearMonth)}`}
            href="/admin/payments"
            index={2}
          />
        </StaggerItem>
      </StaggerChildren>

      <motion.section
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.28 }}
        aria-labelledby="admin-quick-actions-heading"
        className="space-y-3"
      >
        <h2 id="admin-quick-actions-heading" className="px-1 text-sm font-semibold tracking-tight text-[#102A43] sm:text-base">
          Actions rapides
        </h2>
        <Link
          href="/admin/inscription-application"
          className="group flex min-h-[150px] w-full flex-col justify-between rounded-2xl border border-blue-200/70 bg-gradient-to-br from-white to-blue-50/80 p-5 shadow-[0_8px_24px_rgba(16,42,67,0.06)] transition-[transform,border-color,box-shadow] duration-200 hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-[0_14px_32px_rgba(30,99,233,0.12)] active:scale-[0.99] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-500/15"
        >
          <div className="flex items-start gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#E9F1FF] text-[#1E63E9]">
              <AppWindow className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-base font-semibold text-[#102A43]">Inscription dans l&apos;application</p>
              <p className="mt-1 text-sm leading-6 text-slate-600">
                Créez directement le compte BotoSchool d&apos;un élève déjà admis dans l&apos;établissement.
              </p>
            </div>
          </div>
          <span className="mt-4 inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-[#1E63E9]">
            Créer un compte
            <ArrowRight
              className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </span>
        </Link>
      </motion.section>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.4 }}
        className="space-y-5"
      >
        <PortalFeatherCard variant="horizontal" kpiTone="green" className="overflow-hidden">
          <h3 className="portal-feather-card-title mb-4 px-1 text-sm sm:text-base">
            Statut trésorerie — {formatYearMonthFr(stats.yearMonth)}
          </h3>
          <div className="space-y-4">
            <div>
              <div className="mb-1 flex justify-between text-sm">
                <span className="text-[#64748B]">Payés</span>
                <span className="font-medium text-emerald-700">{stats.paidThisMonth ?? 0}</span>
              </div>
              <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-emerald-500 transition-all duration-500"
                  style={{
                    width: `${
                      stats.totalStudents > 0
                        ? ((stats.paidThisMonth ?? 0) / stats.totalStudents) * 100
                        : 0
                    }%`,
                  }}
                />
              </div>
            </div>
            <div>
              <div className="mb-1 flex justify-between text-sm">
                <span className="text-[#64748B]">Non payés</span>
                <span className="font-medium text-red-600">{stats.unpaidThisMonth ?? 0}</span>
              </div>
              <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-red-500 transition-all duration-500"
                  style={{
                    width: `${
                      stats.totalStudents > 0
                        ? ((stats.unpaidThisMonth ?? 0) / stats.totalStudents) * 100
                        : 0
                    }%`,
                  }}
                />
              </div>
            </div>
          </div>
        </PortalFeatherCard>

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
