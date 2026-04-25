/**
 * Tool Result Card Component
 * 
 * Displays tool calling results in rich cards
 */

"use client"

import { memo } from 'react'
import { motion } from 'framer-motion'
import { cn } from '@/lib/utils'
import { CheckCircle, AlertCircle, FileText, Calendar, User } from 'lucide-react'

export interface ToolResult {
  tool: string
  success: boolean
  data?: unknown
  error?: string
  timestamp: Date
}

export interface ToolResultCardProps {
  result: ToolResult
  className?: string
}

export const ToolResultCard = memo(function ToolResultCard({
  result,
  className,
}: ToolResultCardProps) {
  const icons: Record<string, typeof FileText> = {
    getStudentProfile: User,
    getAttestationRequests: FileText,
    createAttestationRequest: FileText,
    getCalendarEvents: Calendar,
    searchFAQ: FileText,
  }

  const Icon = icons[result.tool] || FileText

  const renderData = () => {
    if (!result.data) return null

    if (typeof result.data === 'object' && result.data !== null) {
      const data = result.data as Record<string, unknown>

      // Attestation requests
      if (result.tool === 'getAttestationRequests' && Array.isArray(data.requests)) {
        return (
          <div className="space-y-2">
            {data.requests.slice(0, 3).map((req: any, i: number) => (
              <div key={i} className="text-sm p-2 rounded bg-blue-500/10">
                <div className="font-medium">{req.type || 'Attestation'}</div>
                <div className="text-xs text-slate-600 dark:text-slate-400">
                  {req.status || 'En cours'}
                </div>
              </div>
            ))}
            {data.requests.length > 3 && (
              <div className="text-xs text-slate-500">
                +{data.requests.length - 3} autres
              </div>
            )}
          </div>
        )
      }

      // Calendar events
      if (result.tool === 'getCalendarEvents' && Array.isArray(data.events)) {
        return (
          <div className="space-y-2">
            {data.events.slice(0, 3).map((event: any, i: number) => (
              <div key={i} className="text-sm p-2 rounded bg-blue-500/10">
                <div className="font-medium">{event.title || 'Événement'}</div>
                <div className="text-xs text-slate-600 dark:text-slate-400">
                  {event.date || 'Date non spécifiée'}
                </div>
              </div>
            ))}
            {data.events.length > 3 && (
              <div className="text-xs text-slate-500">
                +{data.events.length - 3} autres
              </div>
            )}
          </div>
        )
      }

      // Student profile
      if (result.tool === 'getStudentProfile') {
        const firstName = data.firstName ? String(data.firstName) : null
        const filiere = data.filiere ? String(data.filiere) : null
        const annee = data.annee ? String(data.annee) : null
        return (
          <div className="text-sm space-y-1">
            {firstName && (
              <div>
                <span className="font-medium">Prénom:</span> <span>{firstName}</span>
              </div>
            )}
            {filiere && (
              <div>
                <span className="font-medium">Filière:</span> <span>{filiere}</span>
              </div>
            )}
            {annee && (
              <div>
                <span className="font-medium">Année:</span> <span>{annee}</span>
              </div>
            )}
          </div>
        )
      }

      // Generic object display
      return (
        <div className="text-sm">
          <pre className="whitespace-pre-wrap text-xs bg-slate-100 dark:bg-slate-800 p-2 rounded">
            {JSON.stringify(data, null, 2)}
          </pre>
        </div>
      )
    }

    return <div className="text-sm">{String(result.data)}</div>
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn(
        'rounded-xl p-4 border',
        result.success
          ? 'border-blue-500/30 bg-blue-500/5'
          : 'border-red-500/30 bg-red-500/5',
        className
      )}
    >
      <div className="flex items-start gap-3">
        <div
          className={cn(
            'p-2 rounded-lg flex-shrink-0',
            result.success
              ? 'bg-blue-500/10'
              : 'bg-red-500/10'
          )}
        >
          {result.success ? (
            <CheckCircle className="w-5 h-5 text-blue-600 dark:text-blue-400" />
          ) : (
            <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400" />
          )}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-2">
            <Icon className="w-4 h-4 text-slate-600 dark:text-slate-400" />
            <span className="font-semibold text-slate-900 dark:text-white text-sm">
              {result.tool}
            </span>
            {result.success ? (
              <span className="text-xs text-blue-600 dark:text-blue-400">✓ Réussi</span>
            ) : (
              <span className="text-xs text-red-600 dark:text-red-400">✗ Échoué</span>
            )}
          </div>
          {result.error ? (
            <div className="text-sm text-red-600 dark:text-red-400">{result.error}</div>
          ) : (
            renderData()
          )}
        </div>
      </div>
    </motion.div>
  )
})

