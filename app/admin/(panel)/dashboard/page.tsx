/**
 * Admin Dashboard — maquette « Tableau de bord IA »
 */

"use client"

import { useState, useEffect } from "react"
import { motion } from "framer-motion"
import { KPICard } from "@/frontend/components/admin-v2/KPICard"
import {
  AdminDashboardPageBg,
  AdminDashboardTitleDecor,
} from "@/frontend/components/admin-v2/KPICardDecor"
import { AdminAIAssistantCard } from "@/frontend/components/admin-v2/AdminAIAssistantCard"
import { AdminChatAssistant } from "@/frontend/components/admin-v2/AdminChatAssistant"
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
    <>
      <AdminDashboardPageBg />
      <div className="relative z-[2] mx-auto max-w-lg space-y-5 sm:max-w-2xl lg:max-w-4xl">
      {/* Titre page — maquette */}
      <motion.header
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="relative pb-2"
      >
        <AdminDashboardTitleDecor />
        <h1 className="admin-dashboard-title relative z-10">
          Tableau de bord <span className="text-blue-600">IA</span>
        </h1>
        <p className="admin-dashboard-subtitle relative z-10">
          Résumé intelligent de votre établissement
        </p>
      </motion.header>

      {/* Carte Assistant IA glassmorphism */}
      <AdminAIAssistantCard
        guideOpen={chatOpen}
        onOpenGuide={() => setChatOpen((v) => !v)}
      />

      <AdminChatAssistant open={chatOpen} onClose={() => setChatOpen(false)} />

      {/* 3 cartes KPI — exactement comme la maquette */}
      <StaggerChildren className="flex flex-col gap-3">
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
            description="Total demandes"
            href="/admin/attestations"
            index={1}
          />
        </StaggerItem>
        <StaggerItem>
          <KPICard
            variant="orange"
            title="En attente"
            value={stats.pendingAttestations}
            change={{
              value: stats.pendingAttestations > 0 ? 12 : 0,
              label: "vs hier",
            }}
            statusLabel="À traiter"
            href="/admin/attestations"
            index={2}
          />
        </StaggerItem>
      </StaggerChildren>

      {/* Détail desktop uniquement */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.4 }}
        className="hidden sm:block"
      >
        <div className="rounded-2xl border border-slate-100 bg-white/90 p-5 shadow-[0_8px_32px_rgba(37,99,235,0.08)]">
          <h3 className="mb-4 text-sm font-semibold text-slate-900">Statut des attestations</h3>
          <div className="space-y-4">
            <div>
              <div className="mb-1 flex justify-between text-sm">
                <span className="text-slate-600">En cours</span>
                <span className="font-medium">{stats.pendingAttestations}</span>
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
                <span className="text-slate-600">Terminées</span>
                <span className="font-medium">{stats.completedAttestations}</span>
              </div>
              <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-blue-500 transition-all duration-500"
                  style={{
                    width: `${stats.totalAttestations > 0 ? (stats.completedAttestations / stats.totalAttestations) * 100 : 0}%`,
                  }}
                />
              </div>
            </div>
          </div>
        </div>
      </motion.div>
      </div>
    </>
  )
}
