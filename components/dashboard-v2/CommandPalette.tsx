/**
 * Command Palette Component
 * 
 * Ctrl+K command palette for quick navigation and actions
 */

"use client"

import { memo, useEffect, useState } from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import { motion, AnimatePresence } from 'framer-motion'
import { useRouter } from 'next/navigation'
import { cn } from '@/lib/utils'
import { X, Search } from 'lucide-react'
import { quickActions } from '@/lib/dashboard/mockData'

export interface CommandPaletteProps {
  open?: boolean
  onOpenChange?: (open: boolean) => void
}

export const CommandPalette = memo(function CommandPalette({
  open: controlledOpen,
  onOpenChange,
}: CommandPaletteProps) {
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState('')
  const router = useRouter()

  const isControlled = controlledOpen !== undefined
  const isOpen = isControlled ? controlledOpen : open
  const setIsOpen = isControlled ? onOpenChange || (() => {}) : setOpen

  // Keyboard shortcut: Ctrl+K or Cmd+K
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault()
        setIsOpen(true)
      }
      if (e.key === 'Escape' && isOpen) {
        setIsOpen(false)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, setIsOpen])

  const filteredActions = quickActions.filter(
    (action) =>
      action.label.toLowerCase().includes(search.toLowerCase()) ||
      action.description.toLowerCase().includes(search.toLowerCase())
  )

  const handleSelect = (action: typeof quickActions[0]) => {
    router.push(action.href)
    setIsOpen(false)
    setSearch('')
  }

  return (
    <Dialog.Root open={isOpen} onOpenChange={setIsOpen}>
      <AnimatePresence>
        {isOpen && (
          <>
            <Dialog.Overlay asChild>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50"
              />
            </Dialog.Overlay>
            <Dialog.Content asChild>
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: -20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: -20 }}
                className={cn(
                  'fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2',
                  'w-full max-w-2xl rounded-2xl border border-emerald-500/20',
                  'bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl',
                  'shadow-2xl shadow-emerald-500/10 z-50',
                  'p-6'
                )}
              >
                {/* Search Input */}
                <div className="flex items-center gap-3 mb-6">
                  <Search className="w-5 h-5 text-slate-400" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Rechercher une action ou naviguer..."
                    className="flex-1 bg-transparent border-none outline-none text-slate-900 dark:text-white placeholder:text-slate-400"
                    autoFocus
                  />
                  <button
                    onClick={() => setIsOpen(false)}
                    className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                  >
                    <X className="w-5 h-5 text-slate-400" />
                  </button>
                </div>

                {/* Results */}
                <div className="max-h-96 overflow-y-auto space-y-1">
                  {filteredActions.length === 0 ? (
                    <div className="text-center py-8 text-slate-500">
                      Aucun résultat trouvé
                    </div>
                  ) : (
                    filteredActions.map((action) => (
                      <button
                        key={action.id}
                        onClick={() => handleSelect(action)}
                        className={cn(
                          'w-full flex items-center gap-3 p-3 rounded-lg',
                          'hover:bg-emerald-500/10 transition-colors',
                          'text-left'
                        )}
                      >
                        <span className="text-2xl">{action.icon}</span>
                        <div className="flex-1">
                          <div className="font-medium text-slate-900 dark:text-white">
                            {action.label}
                          </div>
                          <div className="text-sm text-slate-500 dark:text-slate-400">
                            {action.description}
                          </div>
                        </div>
                      </button>
                    ))
                  )}
                </div>

                {/* Hint */}
                <div className="mt-4 pt-4 border-t border-slate-200 dark:border-slate-700 text-xs text-slate-500 text-center">
                  Appuyez sur <kbd className="px-2 py-1 rounded bg-slate-100 dark:bg-slate-800">Esc</kbd> pour fermer
                </div>
              </motion.div>
            </Dialog.Content>
          </>
        )}
      </AnimatePresence>
    </Dialog.Root>
  )
})

