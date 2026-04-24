/**
 * Admin Dashboard Page
 * 
 * Main dashboard for administrators
 * 
 * Note: This is a client component. Dynamic rendering control is handled
 * by middleware which checks cookies on every request.
 */

"use client"

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import { 
  Users, 
  FileText, 
  MessageSquare, 
  Clock,
  ChevronRight
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { KPICard } from '@/components/admin-v2/KPICard'

interface AdminStats {
  totalStudents: number
  totalAttestations: number
  pendingAttestations: number
  completedAttestations: number
  totalMessages: number
}

export default function AdminDashboardPage() {
  const router = useRouter()
  const [stats, setStats] = useState<AdminStats>({
    totalStudents: 0,
    totalAttestations: 0,
    pendingAttestations: 0,
    completedAttestations: 0,
    totalMessages: 0,
  })
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    // Fetch stats
    fetch('/api/admin/stats', { credentials: 'include' })
      .then(async (res) => {
        if (!res.ok) {
          if (process.env.NODE_ENV !== 'production') {
            console.error('[admin/dashboard] Stats fetch failed', { status: res.status })
          }
          // Don't redirect here - middleware will handle it
          setIsLoading(false)
          return
        }
        const data = await res.json()
        if (data.success) {
          setStats(data.data)
        }
      })
      .catch((err) => {
        if (process.env.NODE_ENV !== 'production') {
          console.error('[admin/dashboard] Stats fetch error', err)
        }
        // Don't redirect here - middleware will handle it
      })
      .finally(() => setIsLoading(false))
  }, [])

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-slate-600">Chargement...</div>
      </div>
    )
  }

  return (
    <>
      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <KPICard
          title="Étudiants"
          value={stats.totalStudents}
          icon={Users}
          iconColor="text-emerald-600"
          description="Total inscrits"
        />
        <KPICard
          title="Attestations"
          value={stats.totalAttestations}
          icon={FileText}
          iconColor="text-blue-600"
          description="Total demandes"
        />
        <KPICard
          title="En attente"
          value={stats.pendingAttestations}
          icon={Clock}
          iconColor="text-amber-600"
          description="À traiter"
          change={{
            value: stats.pendingAttestations > 0 ? 12 : 0,
            label: 'vs hier',
            trend: stats.pendingAttestations > 0 ? 'up' : 'neutral',
          }}
        />
        <KPICard
          title="Messages"
          value={stats.totalMessages}
          icon={MessageSquare}
          iconColor="text-purple-600"
          description="Total conversations"
        />
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <motion.div
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
        >
          <Card className="cursor-pointer hover:shadow-lg transition-shadow border-slate-200/50 bg-white/80 backdrop-blur-sm" onClick={() => router.push('/admin/students')}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="w-5 h-5 text-emerald-600" />
                Gérer les étudiants
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-slate-600">
                Consulter, modifier et gérer les comptes étudiants
              </p>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
        >
          <Card className="cursor-pointer hover:shadow-lg transition-shadow border-slate-200/50 bg-white/80 backdrop-blur-sm" onClick={() => router.push('/admin/attestations')}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-blue-600" />
                Gérer les attestations
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-slate-600">
                Traiter et valider les demandes d'attestations
              </p>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
        >
          <Card className="cursor-pointer hover:shadow-lg transition-shadow border-slate-200/50 bg-white/80 backdrop-blur-sm" onClick={() => router.push('/admin/messages')}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MessageSquare className="w-5 h-5 text-purple-600" />
                Voir les messages
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-slate-600">
                Consulter les conversations avec l'assistant IA
              </p>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        {/* Attestations Status Chart */}
        <Card className="border-slate-200/50 bg-white/80 backdrop-blur-sm">
          <CardHeader>
            <CardTitle>Statut des Attestations</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {/* Simple bar chart using CSS */}
              <div className="space-y-3">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-slate-600">En cours</span>
                  <span className="font-medium text-slate-900">{stats.pendingAttestations}</span>
                </div>
                <div className="w-full bg-slate-200 rounded-full h-3 overflow-hidden">
                  <div
                    className="bg-amber-500 h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${stats.totalAttestations > 0 ? (stats.pendingAttestations / stats.totalAttestations) * 100 : 0}%`,
                    }}
                  />
                </div>
              </div>
              <div className="space-y-3">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-slate-600">Terminées</span>
                  <span className="font-medium text-slate-900">{stats.completedAttestations}</span>
                </div>
                <div className="w-full bg-slate-200 rounded-full h-3 overflow-hidden">
                  <div
                    className="bg-emerald-500 h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${stats.totalAttestations > 0 ? (stats.completedAttestations / stats.totalAttestations) * 100 : 0}%`,
                    }}
                  />
                </div>
              </div>
              <div className="pt-2 border-t border-slate-200">
                <div className="flex items-center justify-between text-sm font-medium">
                  <span className="text-slate-600">Total</span>
                  <span className="text-slate-900">{stats.totalAttestations}</span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Activity Overview */}
        <Card className="border-slate-200/50 bg-white/80 backdrop-blur-sm">
          <CardHeader>
            <CardTitle>Vue d'ensemble</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center justify-between p-3 rounded-lg bg-emerald-50 border border-emerald-100">
                <div className="flex items-center gap-3">
                  <Users className="w-5 h-5 text-emerald-600" />
                  <div>
                    <p className="text-sm font-medium text-emerald-900">Étudiants</p>
                    <p className="text-xs text-emerald-700">Comptes actifs</p>
                  </div>
                </div>
                <span className="text-2xl font-bold text-emerald-600">{stats.totalStudents}</span>
              </div>
              <div className="flex items-center justify-between p-3 rounded-lg bg-amber-50 border border-amber-100">
                <div className="flex items-center gap-3">
                  <Clock className="w-5 h-5 text-amber-600" />
                  <div>
                    <p className="text-sm font-medium text-amber-900">En attente</p>
                    <p className="text-xs text-amber-700">Action requise</p>
                  </div>
                </div>
                <span className="text-2xl font-bold text-amber-600">{stats.pendingAttestations}</span>
              </div>
              <div className="flex items-center justify-between p-3 rounded-lg bg-blue-50 border border-blue-100">
                <div className="flex items-center gap-3">
                  <MessageSquare className="w-5 h-5 text-blue-600" />
                  <div>
                    <p className="text-sm font-medium text-blue-900">Messages</p>
                    <p className="text-xs text-blue-700">Conversations</p>
                  </div>
                </div>
                <span className="text-2xl font-bold text-blue-600">{stats.totalMessages}</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recent Activity */}
      <Card className="border-slate-200/50 bg-white/80 backdrop-blur-sm">
        <CardHeader>
          <CardTitle>Activité récente</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex items-center gap-4 p-3 rounded-lg bg-slate-50 hover:bg-slate-100 transition-colors cursor-pointer" onClick={() => router.push('/admin/students')}>
              <div className="w-2 h-2 rounded-full bg-emerald-500"></div>
              <div className="flex-1">
                <p className="text-sm font-medium text-slate-900">
                  {stats.totalStudents} étudiant{stats.totalStudents > 1 ? 's' : ''} inscrit{stats.totalStudents > 1 ? 's' : ''}
                </p>
                <p className="text-xs text-slate-500">Total des comptes étudiants</p>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-400" />
            </div>
            <div className="flex items-center gap-4 p-3 rounded-lg bg-slate-50 hover:bg-slate-100 transition-colors cursor-pointer" onClick={() => router.push('/admin/attestations')}>
              <div className="w-2 h-2 rounded-full bg-amber-500"></div>
              <div className="flex-1">
                <p className="text-sm font-medium text-slate-900">
                  {stats.pendingAttestations} attestation{stats.pendingAttestations > 1 ? 's' : ''} en attente
                </p>
                <p className="text-xs text-slate-500">Nécessitent votre attention</p>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-400" />
            </div>
            <div className="flex items-center gap-4 p-3 rounded-lg bg-slate-50 hover:bg-slate-100 transition-colors cursor-pointer" onClick={() => router.push('/admin/messages')}>
              <div className="w-2 h-2 rounded-full bg-blue-500"></div>
              <div className="flex-1">
                <p className="text-sm font-medium text-slate-900">
                  {stats.totalMessages} conversation{stats.totalMessages > 1 ? 's' : ''} active{stats.totalMessages > 1 ? 's' : ''}
                </p>
                <p className="text-xs text-slate-500">Avec l'assistant IA</p>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-400" />
            </div>
          </div>
        </CardContent>
      </Card>
    </>
  )
}

