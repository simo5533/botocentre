/**
 * Chat Sidebar Component
 * 
 * Conversation list with search, pinned, and recent
 */

"use client"

import { memo, useState } from 'react'
import { motion } from 'framer-motion'
import { Search, Plus, Pin, Trash2, MessageSquare } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { Conversation } from '@/lib/chat-pro/types'

export interface ChatSidebarProps {
  conversations: Conversation[]
  activeConversationId?: string
  onSelectConversation: (id: string) => void
  onNewConversation: () => void
  onDeleteConversation: (id: string) => void
  className?: string
}

export const ChatSidebar = memo(function ChatSidebar({
  conversations,
  activeConversationId,
  onSelectConversation,
  onNewConversation,
  onDeleteConversation,
  className,
}: ChatSidebarProps) {
  const [search, setSearch] = useState('')

  const filtered = conversations.filter((conv) =>
    conv.title.toLowerCase().includes(search.toLowerCase())
  )

  const pinned = filtered.filter((conv) => conv.pinned)
  const recent = filtered.filter((conv) => !conv.pinned)

  return (
    <div
      className={cn(
        'w-64 border-r border-emerald-500/20',
        'bg-white/50 dark:bg-slate-900/50 backdrop-blur-xl',
        'flex flex-col',
        className
      )}
    >
      {/* Header */}
      <div className="p-4 border-b border-emerald-500/20">
        <button
          onClick={onNewConversation}
          className={cn(
            'w-full flex items-center gap-2 px-4 py-2 rounded-lg',
            'bg-emerald-500 text-white font-medium',
            'hover:bg-emerald-600 transition-colors',
            'focus:outline-none focus:ring-2 focus:ring-emerald-500/50'
          )}
        >
          <Plus className="w-4 h-4" />
          Nouvelle conversation
        </button>
      </div>

      {/* Search */}
      <div className="p-4 border-b border-emerald-500/20">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher..."
            className={cn(
              'w-full pl-10 pr-4 py-2 rounded-lg',
              'bg-white/70 dark:bg-slate-800/70',
              'border border-emerald-500/20',
              'text-sm text-slate-900 dark:text-white',
              'focus:outline-none focus:ring-2 focus:ring-emerald-500/50'
            )}
          />
        </div>
      </div>

      {/* Conversations */}
      <div className="flex-1 overflow-y-auto p-2 space-y-2">
        {/* Pinned */}
        {pinned.length > 0 && (
          <div>
            <div className="px-2 py-1 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide">
              Épinglées
            </div>
            {pinned.map((conv) => (
              <ConversationItem
                key={conv.id}
                conversation={conv}
                isActive={conv.id === activeConversationId}
                onSelect={() => onSelectConversation(conv.id)}
                onDelete={() => onDeleteConversation(conv.id)}
              />
            ))}
          </div>
        )}

        {/* Recent */}
        {recent.length > 0 && (
          <div>
            {pinned.length > 0 && (
              <div className="px-2 py-1 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide">
                Récentes
              </div>
            )}
            {recent.map((conv) => (
              <ConversationItem
                key={conv.id}
                conversation={conv}
                isActive={conv.id === activeConversationId}
                onSelect={() => onSelectConversation(conv.id)}
                onDelete={() => onDeleteConversation(conv.id)}
              />
            ))}
          </div>
        )}

        {/* Empty state */}
        {filtered.length === 0 && (
          <div className="flex flex-col items-center justify-center p-8 text-center">
            <MessageSquare className="w-12 h-12 text-slate-400 mb-2" />
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {search ? 'Aucune conversation trouvée' : 'Aucune conversation'}
            </p>
          </div>
        )}
      </div>
    </div>
  )
})

function ConversationItem({
  conversation,
  isActive,
  onSelect,
  onDelete,
}: {
  conversation: Conversation
  isActive: boolean
  onSelect: () => void
  onDelete: () => void
}) {
  return (
    <motion.button
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      onClick={onSelect}
      className={cn(
        'w-full flex items-center gap-2 px-3 py-2 rounded-lg',
        'text-left transition-colors group',
        isActive
          ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-400'
          : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
      )}
    >
      {conversation.pinned && <Pin className="w-3 h-3 flex-shrink-0" />}
      <div className="flex-1 min-w-0">
        <div className="text-sm font-medium truncate">{conversation.title}</div>
        <div className="text-xs text-slate-500 dark:text-slate-400">
          {conversation.messageCount} messages
        </div>
      </div>
      <button
        onClick={(e) => {
          e.stopPropagation()
          if (confirm('Supprimer cette conversation ?')) {
            onDelete()
          }
        }}
        className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-red-500/10 text-red-500 transition-opacity"
        aria-label="Delete"
      >
        <Trash2 className="w-3 h-3" />
      </button>
    </motion.button>
  )
}

