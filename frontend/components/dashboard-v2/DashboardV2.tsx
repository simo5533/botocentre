/**
 * Dashboard V2 - Premium Layout
 * 
 * Main dashboard component with all sections
 */

"use client"

import { memo, useEffect } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { DashboardShell } from './DashboardShell'
import { KpiCard } from './KpiCard'
import { QuickActions } from './QuickActions'
import { ActivityFeed } from './ActivityFeed'
import { WidgetsPanel } from './WidgetsPanel'
import { quickActions } from '@/lib/dashboard/mockData'
import { useKpis, useActivities } from '@/lib/dashboard/hooks'
import { ChatAssistant } from '@/components/chat-core'
import { AttestationsSection, AbsencesSection, GradesSection, CanteenSection } from '@/components/dashboard'

export const DashboardV2 = memo(function DashboardV2() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const section = searchParams.get('section') || 'overview'

  useEffect(() => {
    if (section === 'inscriptions') {
      router.replace('/dashboard/inscriptions')
    }
  }, [section, router])

  // Load data with safe hooks
  const { kpis, isLoading: kpisLoading } = useKpis()
  const { activities, isLoading: activitiesLoading } = useActivities()
  const isLoading = kpisLoading || activitiesLoading

  // Render section content
  const renderSection = () => {
    switch (section) {
      case 'attestations':
        return <AttestationsSection />
      case 'absences':
        return <AbsencesSection />
      case 'notes':
        return <GradesSection />
      case 'canteen':
        return <CanteenSection />
      case 'chat':
        return (
          <div className="max-w-4xl mx-auto">
            <div className="portal-feather-card-no-feather">
              <ChatAssistant />
            </div>
          </div>
        )
      case 'overview':
      default:
        return (
          <div className="space-y-8">
            {/* KPI Cards */}
            <section>
              <h2 className="portal-title-invert mb-6">
                Vue d'ensemble
              </h2>
              <div className="flex flex-col gap-[18px] sm:gap-5">
                {kpis.map((kpi, index) => (
                  <KpiCard key={index} {...kpi} isLoading={isLoading} index={index} />
                ))}
              </div>
            </section>

            {/* Quick Actions */}
            <section>
              <h2 className="portal-title-invert mb-6">
                Actions rapides
              </h2>
              <QuickActions actions={quickActions} isLoading={isLoading} />
            </section>

            {/* Activity Feed & Widgets */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-1">
                <h2 className="portal-title-invert mb-6">
                  Activité récente
                </h2>
                <ActivityFeed activities={activities} isLoading={activitiesLoading} />
              </div>
              <div className="lg:col-span-2">
                <WidgetsPanel />
              </div>
            </div>
          </div>
        )
    }
  }

  return (
    <DashboardShell
      title={
        section === 'attestations'
          ? 'Attestations'
          : section === 'absences'
            ? 'Mes absences'
            :         section === 'notes'
              ? 'Mes notes'
              : section === 'canteen'
                ? 'Cantine'
                : section === 'chat'
                ? 'Assistant IA'
                : 'Tableau de bord'
      }
    >
      {renderSection()}
    </DashboardShell>
  )
})

