/**
 * Widgets Panel Component
 * 
 * Two-column layout with calendar, deadlines, attestation status, and support widgets
 */

"use client"

import { memo } from 'react'
import { motion } from 'framer-motion'
import { cn } from '@/lib/utils'
import { EmptyListState } from '@/components/ui/empty-state'

export interface WidgetsPanelProps {
  className?: string
}

export const WidgetsPanel = memo(function WidgetsPanel({ className }: WidgetsPanelProps) {
  return (
    <div className={cn('grid grid-cols-1 lg:grid-cols-2 gap-6', className)}>
      {/* Left Column */}
      <div className="space-y-6">
        {/* Calendar Mini View */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className={cn(
            'rounded-2xl border border-emerald-500/20 bg-white/70 dark:bg-slate-900/70',
            'backdrop-blur-xl p-6 shadow-lg shadow-emerald-500/5'
          )}
        >
          <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-4">
            Calendrier
          </h3>
          <EmptyListState
            title="Calendrier à venir"
            description="Les événements du calendrier apparaîtront ici"
          />
        </motion.div>

        {/* Next Deadlines */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.1 }}
          className={cn(
            'rounded-2xl border border-emerald-500/20 bg-white/70 dark:bg-slate-900/70',
            'backdrop-blur-xl p-6 shadow-lg shadow-emerald-500/5'
          )}
        >
          <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-4">
            Prochains délais
          </h3>
          <EmptyListState
            title="Aucun délai à venir"
            description="Les délais importants apparaîtront ici"
          />
        </motion.div>
      </div>

      {/* Right Column */}
      <div className="space-y-6">
        {/* Attestation Status Widget */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.2 }}
          className={cn(
            'rounded-2xl border border-emerald-500/20 bg-white/70 dark:bg-slate-900/70',
            'backdrop-blur-xl p-6 shadow-lg shadow-emerald-500/5'
          )}
        >
          <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-4">
            Statut des attestations
          </h3>
          <EmptyListState
            title="Aucune attestation"
            description="Générez votre première attestation pour commencer"
          />
        </motion.div>

        {/* Support Widget */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.3 }}
          className={cn(
            'rounded-2xl border border-emerald-500/20 bg-white/70 dark:bg-slate-900/70',
            'backdrop-blur-xl p-6 shadow-lg shadow-emerald-500/5'
          )}
        >
          <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-4">
            Support & FAQ
          </h3>
          <div className="space-y-2">
            <a
              href="/dashboard?section=support"
              className="block p-3 rounded-lg hover:bg-emerald-500/10 transition-colors text-sm text-slate-700 dark:text-slate-300"
            >
              📚 Centre d'aide
            </a>
            <a
              href="/dashboard?section=chat"
              className="block p-3 rounded-lg hover:bg-emerald-500/10 transition-colors text-sm text-slate-700 dark:text-slate-300"
            >
              💬 Contacter l'assistant
            </a>
            <a
              href="/dashboard?section=support"
              className="block p-3 rounded-lg hover:bg-emerald-500/10 transition-colors text-sm text-slate-700 dark:text-slate-300"
            >
              🆘 Support technique
            </a>
          </div>
        </motion.div>
      </div>
    </div>
  )
})

