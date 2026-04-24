/**
 * Dashboard Shell Component
 * 
 * Premium dashboard layout with top bar, navigation, and content area
 */

"use client"

import { memo, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { motion } from 'framer-motion'
import { Bell, Search, User, Menu, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useAuth } from '@/context/AuthContext'
import { CommandPalette } from './CommandPalette'
import * as DropdownMenu from '@radix-ui/react-dropdown-menu'

export interface DashboardShellProps {
  children: React.ReactNode
  title?: string
  breadcrumbs?: Array<{ label: string; href?: string }>
}

export const DashboardShell = memo(function DashboardShell({
  children,
  title = 'Tableau de bord',
  breadcrumbs,
}: DashboardShellProps) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { student } = useAuth()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false)

  const section = searchParams.get('section') || 'overview'

  const navItems = [
    { id: 'overview', label: 'Vue d\'ensemble', href: '/dashboard' },
    { id: 'attestations', label: 'Attestations', href: '/dashboard?section=attestations' },
    { id: 'chat', label: 'Assistant', href: '/dashboard?section=chat' },
    { id: 'documents', label: 'Documents', href: '/dashboard?section=documents' },
    { id: 'calendar', label: 'Calendrier', href: '/dashboard?section=calendar' },
    { id: 'support', label: 'Support', href: '/dashboard?section=support' },
  ]

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-emerald-50/30 to-slate-50 dark:from-slate-950 dark:via-emerald-950/20 dark:to-slate-950">
      {/* Top Bar */}
      <header
        className={cn(
          'sticky top-0 z-40 border-b border-emerald-500/20',
          'bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl',
          'shadow-sm shadow-emerald-500/5'
        )}
      >
        <div className="flex items-center justify-between px-4 lg:px-6 h-16">
          {/* Left: Menu + Title */}
          <div className="flex items-center gap-4">
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="lg:hidden p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              {sidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
            <h1 className="text-xl font-bold text-slate-900 dark:text-white">{title}</h1>
          </div>

          {/* Center: Search */}
          <div className="hidden md:flex flex-1 max-w-md mx-8">
            <button
              onClick={() => setCommandPaletteOpen(true)}
              className={cn(
                'w-full flex items-center gap-3 px-4 py-2 rounded-lg',
                'border border-emerald-500/20 bg-white/50 dark:bg-slate-800/50',
                'backdrop-blur-sm text-sm text-slate-600 dark:text-slate-400',
                'hover:border-emerald-500/40 transition-colors'
              )}
            >
              <Search className="w-4 h-4" />
              <span>Rechercher...</span>
              <kbd className="ml-auto px-2 py-1 text-xs rounded bg-slate-100 dark:bg-slate-700">
                Ctrl+K
              </kbd>
            </button>
          </div>

          {/* Right: Notifications + Profile */}
          <div className="flex items-center gap-2">
            <button
              className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors relative"
              aria-label="Notifications"
            >
              <Bell className="w-5 h-5 text-slate-600 dark:text-slate-400" />
              {/* Notification badge placeholder */}
            </button>

            <DropdownMenu.Root>
              <DropdownMenu.Trigger asChild>
                <button
                  className="flex items-center gap-2 p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                  aria-label="Profile menu"
                >
                  <div className="w-8 h-8 rounded-full bg-emerald-500 flex items-center justify-center text-white font-semibold">
                    {student?.firstName?.[0] || 'U'}
                  </div>
                  <span className="hidden md:block text-sm font-medium text-slate-900 dark:text-white">
                    {student?.firstName} {student?.lastName}
                  </span>
                  <User className="w-4 h-4 text-slate-600 dark:text-slate-400" />
                </button>
              </DropdownMenu.Trigger>
              <DropdownMenu.Portal>
                <DropdownMenu.Content
                  className={cn(
                    'min-w-[200px] rounded-lg border border-emerald-500/20',
                    'bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl',
                    'shadow-lg shadow-emerald-500/10 p-2',
                    'z-50'
                  )}
                >
                  <DropdownMenu.Item
                    className="px-3 py-2 rounded-md hover:bg-emerald-500/10 cursor-pointer text-sm"
                    onClick={() => router.push('/dashboard')}
                  >
                    Mon profil
                  </DropdownMenu.Item>
                  <DropdownMenu.Item
                    className="px-3 py-2 rounded-md hover:bg-emerald-500/10 cursor-pointer text-sm"
                    onClick={() => router.push('/settings/appearance')}
                  >
                    Paramètres
                  </DropdownMenu.Item>
                  <DropdownMenu.Separator className="my-1 h-px bg-slate-200 dark:bg-slate-700" />
                  <DropdownMenu.Item
                    className="px-3 py-2 rounded-md hover:bg-red-500/10 cursor-pointer text-sm text-red-600 dark:text-red-400"
                    onClick={async () => {
                      await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' })
                      router.push('/login')
                    }}
                  >
                    Déconnexion
                  </DropdownMenu.Item>
                </DropdownMenu.Content>
              </DropdownMenu.Portal>
            </DropdownMenu.Root>
          </div>
        </div>

        {/* Breadcrumbs */}
        {breadcrumbs && breadcrumbs.length > 0 && (
          <div className="px-4 lg:px-6 pb-3">
            <nav className="flex items-center gap-2 text-sm">
              {breadcrumbs.map((crumb, index) => (
                <div key={index} className="flex items-center gap-2">
                  {index > 0 && <span className="text-slate-400">/</span>}
                  {crumb.href ? (
                    <a
                      href={crumb.href}
                      className="text-slate-600 dark:text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"
                    >
                      {crumb.label}
                    </a>
                  ) : (
                    <span className="text-slate-900 dark:text-white font-medium">
                      {crumb.label}
                    </span>
                  )}
                </div>
              ))}
            </nav>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 lg:px-6 py-6">
        {children}
      </main>

      {/* Command Palette */}
      <CommandPalette
        open={commandPaletteOpen}
        onOpenChange={setCommandPaletteOpen}
      />

      {/* Mobile Sidebar */}
      {sidebarOpen && (
        <motion.div
          initial={{ x: -300 }}
          animate={{ x: 0 }}
          exit={{ x: -300 }}
          className={cn(
            'fixed inset-y-0 left-0 w-64 z-50',
            'bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl',
            'border-r border-emerald-500/20 shadow-xl',
            'lg:hidden'
          )}
        >
          <nav className="p-4 space-y-2">
            {navItems.map((item) => (
              <a
                key={item.id}
                href={item.href}
                className={cn(
                  'block px-4 py-2 rounded-lg transition-colors',
                  section === item.id
                    ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 font-medium'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                )}
              >
                {item.label}
              </a>
            ))}
          </nav>
        </motion.div>
      )}
    </div>
  )
})

