/**
 * Popular Topics Component
 * 
 * Grid of popular topic cards
 */

"use client"

import { memo } from 'react'
import { motion } from 'framer-motion'
import { cn } from '@/lib/utils'
import { shouldEnableAdvancedEffects } from '@/lib/chat-pro/featureFlags'

export interface Topic {
  id: string
  title: string
  description: string
  icon: string
  prompt: string
}

export interface PopularTopicsProps {
  topics: Topic[]
  onSelect: (topic: Topic) => void
  className?: string
}

export const PopularTopics = memo(function PopularTopics({
  topics,
  onSelect,
  className,
}: PopularTopicsProps) {
  const enableEffects = shouldEnableAdvancedEffects()

  return (
    <div className={cn('grid grid-cols-1 md:grid-cols-2 gap-4', className)}>
      {topics.map((topic, index) => (
        <motion.button
          key={topic.id}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: index * 0.1, duration: 0.3 }}
          whileHover={enableEffects ? { y: -4, scale: 1.02 } : {}}
          whileTap={{ scale: 0.98 }}
          onClick={() => onSelect(topic)}
          className={cn(
            'relative rounded-xl p-4 text-left',
            'bg-white/70 dark:bg-slate-900/70 backdrop-blur-xl',
            'border border-emerald-500/20',
            'shadow-md shadow-emerald-500/5',
            'transition-all duration-300',
            'hover:border-emerald-500/40 hover:shadow-lg hover:shadow-emerald-500/10',
            'focus:outline-none focus:ring-2 focus:ring-emerald-500/50'
          )}
        >
          <div className="flex items-start gap-3">
            <span className="text-3xl flex-shrink-0">{topic.icon}</span>
            <div className="flex-1 min-w-0">
              <h3 className="font-semibold text-slate-900 dark:text-white mb-1">
                {topic.title}
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                {topic.description}
              </p>
            </div>
          </div>
        </motion.button>
      ))}
    </div>
  )
})

