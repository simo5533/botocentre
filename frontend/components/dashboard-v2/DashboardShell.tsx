/**
 * Dashboard Shell Component
 * 
 * Premium dashboard layout with top bar, navigation, and content area
 */

"use client"

import { memo, useState, useEffect } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams, usePathname } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import { PageEnter } from '@/frontend/components/motion/PageEnter'
import { Bell, ChevronDown, Menu, Search, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useAuth } from '@/context/AuthContext'
import { CommandPalette } from './CommandPalette'
import { PortalConnectedFooter } from '@/frontend/components/portal/PortalConnectedFooter'
import { PortalShellHeader } from '@/frontend/components/portal/PortalShellHeader'
import { MessagesClasseNavLabel } from '@/frontend/components/MessagesClasseNavLabel'
import { STUDENT_DASHBOARD_NAV, isStudentNavEntryActive, studentNavHref } from '@/lib/student-dashboard-nav'
import * as DropdownMenu from '@radix-ui/react-dropdown-menu'

type StudentNotif = { id: number; type: string; title: string; message: string | null; linkUrl: string | null; readAt: string | null; createdAt: string }

export interface DashboardShellProps {
  children: React.ReactNode
  title?: string
  breadcrumbs?: Array<{ label: string; href?: string }>
  /** Barre « Tous les services » fixe sous l’en-tête (sous-pages /dashboard/*) */
  showMobileServicesBar?: boolean
}

export const DashboardShell = memo(function DashboardShell({
  children,
  title = 'Tableau de bord',
  breadcrumbs,
  showMobileServicesBar = false,
}: DashboardShellProps) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const { student } = useAuth()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false)
  const [notifOpen, setNotifOpen] = useState(false)
  const [notifications, setNotifications] = useState<StudentNotif[]>([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [notifLoading, setNotifLoading] = useState(false)
  const [notifError, setNotifError] = useState<string | null>(null)

  const section = searchParams.get('section') || 'overview'

  useEffect(() => {
    setSidebarOpen(false)
  }, [pathname, section])

  useEffect(() => {
    if (typeof window === 'undefined') return
    const prev = document.body.style.overflow
    if (sidebarOpen) document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prev || ''
    }
  }, [sidebarOpen])

  const fetchNotifications = async () => {
    setNotifError(null)
    setNotifLoading(true)
    try {
      const res = await fetch('/api/student/notifications', { credentials: 'include' })
      const data = await res.json()
      if (res.ok && data?.success && data?.data) {
        setNotifications(data.data.notifications ?? [])
        setUnreadCount(data.data.unreadCount ?? 0)
      } else {
        setNotifError(res.status === 401 ? 'Session expirée. Reconnectez-vous.' : 'Impossible de charger les notifications.')
      }
    } catch {
      setNotifError('Impossible de charger les notifications.')
    } finally {
      setNotifLoading(false)
    }
  }

  useEffect(() => {
    if (student) fetchNotifications()
  }, [student])

  const markAllRead = async () => {
    try {
      await fetch('/api/student/notifications', {
        method: 'PATCH',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ markAllRead: true }),
      })
      setUnreadCount(0)
      setNotifications((prev) => prev.map((n) => ({ ...n, readAt: n.readAt ?? new Date().toISOString() })))
    } catch {
      // ignore
    }
  }

  const openNotif = (n: StudentNotif) => {
    if (n.linkUrl) router.push(n.linkUrl)
    setNotifOpen(false)
  }

  return (
    <div className="flex min-h-dvh flex-col bg-gradient-to-b from-[#F4F8FF] to-[#EAF4FF] dark:from-slate-950 dark:via-blue-950/20 dark:to-slate-950">
      <PortalShellHeader
        logoHref="/dashboard"
        onMenuClick={() => setSidebarOpen(true)}
        center={
          <button
            type="button"
            onClick={() => setCommandPaletteOpen(true)}
            className={cn(
              'flex w-full max-w-md items-center gap-3 rounded-lg border border-blue-500/20',
              'bg-white/50 px-4 py-2 text-sm text-slate-600 backdrop-blur-sm transition-colors hover:border-blue-500/40',
            )}
          >
            <Search className="h-4 w-4" />
            <span>Rechercher...</span>
            <kbd className="ml-auto rounded bg-slate-100 px-2 py-1 text-xs">Ctrl+K</kbd>
          </button>
        }
        actions={
          <>
            <button
              type="button"
              onClick={() => setCommandPaletteOpen(true)}
              className="portal-header-action-btn md:hidden"
              aria-label="Ouvrir la recherche"
            >
              <Search className="h-5 w-5" strokeWidth={2} />
            </button>
            <DropdownMenu.Root open={notifOpen} onOpenChange={(open) => { setNotifOpen(open); if (open) fetchNotifications() }}>
              <DropdownMenu.Trigger asChild>
                <button
                  type="button"
                  className="portal-header-action-btn"
                  aria-label="Notifications"
                >
                  <Bell className="h-5 w-5" strokeWidth={2} />
                  {unreadCount > 0 && (
                    <span className="absolute right-0.5 top-0.5 flex h-[17px] min-w-[17px] items-center justify-center rounded-full bg-red-500 px-0.5 text-[10px] font-bold leading-none text-white">
                      {unreadCount > 99 ? '99+' : unreadCount}
                    </span>
                  )}
                </button>
              </DropdownMenu.Trigger>
              <DropdownMenu.Portal>
                <DropdownMenu.Content
                  className={cn(
                    'w-80 max-h-[70vh] overflow-y-auto rounded-lg border border-blue-500/20',
                    'bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl shadow-xl z-50'
                  )}
                  align="end"
                  sideOffset={8}
                >
                  <div className="px-3 py-2 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
                    <span className="font-medium text-slate-900 dark:text-white">Notifications</span>
                    {unreadCount > 0 && (
                      <button type="button" onClick={markAllRead} className="text-xs text-blue-600 dark:text-blue-400 hover:underline">
                        Tout marquer lu
                      </button>
                    )}
                  </div>
                  {notifLoading ? (
                    <div className="px-3 py-6 text-center text-sm text-slate-500">Chargement…</div>
                  ) : notifError ? (
                    <div className="px-3 py-6 text-center text-sm text-amber-600 dark:text-amber-400">{notifError}</div>
                  ) : notifications.length === 0 ? (
                    <div className="px-3 py-6 text-center text-sm text-slate-500">Aucune notification</div>
                  ) : (
                    <div className="py-1">
                      {notifications.slice(0, 15).map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => openNotif(n)}
                          className={cn(
                            'w-full text-left px-3 py-2.5 text-sm hover:bg-slate-50 dark:hover:bg-slate-800/50 border-b border-slate-100 dark:border-slate-800 last:border-0',
                            !n.readAt && 'bg-blue-50/50 dark:bg-blue-900/10'
                          )}
                        >
                          <p className="font-medium text-slate-900 dark:text-white truncate">{n.title}</p>
                          {n.message && <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-2">{n.message}</p>}
                        </button>
                      ))}
                    </div>
                  )}
                </DropdownMenu.Content>
              </DropdownMenu.Portal>
            </DropdownMenu.Root>

            <DropdownMenu.Root>
              <DropdownMenu.Trigger asChild>
                <button
                  className="flex items-center gap-0.5 rounded-full py-0.5 pl-0.5 pr-1 transition-colors hover:bg-blue-50/80"
                  aria-label="Profile menu"
                >
                  <div className="admin-avatar-ring h-9 w-9 text-[11px]">
                    {student?.firstName?.[0] || 'U'}
                  </div>
                  <ChevronDown className="h-4 w-4 text-[#0B3A67]/70" strokeWidth={2.25} />
                </button>
              </DropdownMenu.Trigger>
              <DropdownMenu.Portal>
                <DropdownMenu.Content
                  className={cn(
                    'min-w-[200px] rounded-lg border border-blue-500/20',
                    'bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl',
                    'shadow-lg shadow-blue-500/10 p-2',
                    'z-50'
                  )}
                >
                  <DropdownMenu.Item
                    className="px-3 py-2 rounded-md hover:bg-blue-500/10 cursor-pointer text-sm"
                    onClick={() => router.push('/dashboard')}
                  >
                    Mon profil
                  </DropdownMenu.Item>
                  <DropdownMenu.Item
                    className="px-3 py-2 rounded-md hover:bg-blue-500/10 cursor-pointer text-sm"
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
          </>
        }
      />

      {breadcrumbs && breadcrumbs.length > 0 && (
        <div className="border-b border-blue-500/10 bg-white/80 px-4 py-2 lg:px-6">
          <nav className="flex items-center gap-2 text-sm">
            {breadcrumbs.map((crumb, index) => (
              <div key={index} className="flex items-center gap-2">
                {index > 0 && <span className="text-slate-400">/</span>}
                {crumb.href ? (
                  <a
                    href={crumb.href}
                    className="text-slate-600 transition-colors hover:text-blue-600"
                  >
                    {crumb.label}
                  </a>
                ) : (
                  <span className="font-medium text-slate-900">{crumb.label}</span>
                )}
              </div>
            ))}
          </nav>
        </div>
      )}

      {showMobileServicesBar && (
        <div className="sticky top-[calc(env(safe-area-inset-top,0px)+4.5rem)] z-30 w-full border-b border-blue-100/80 bg-white/95 px-3 py-2 backdrop-blur-xl lg:hidden">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            className="touch-target flex w-full items-center justify-center gap-2 rounded-xl border border-blue-200/80 bg-white/90 px-4 py-3 text-sm font-semibold text-blue-900 shadow-sm"
            aria-label="Ouvrir tous les services"
          >
            <Menu className="h-5 w-5" />
            Tous les services
          </button>
        </div>
      )}

      {/* Main Content */}
      <main
        id="student-dashboard-main"
        className="portal-connected-cards-scope portal-student-cards-scope container mx-auto flex-1 px-3 pt-4 sm:px-4 sm:py-6 lg:px-6"
      >
        <PageEnter key={`${pathname}-${section}`}>{children}</PageEnter>
      </main>

      <PortalConnectedFooter />

      {/* Command Palette */}
      <CommandPalette
        open={commandPaletteOpen}
        onOpenChange={setCommandPaletteOpen}
      />

      <AnimatePresence>
        {sidebarOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[80] bg-slate-900/40 backdrop-blur-sm lg:hidden"
            onClick={() => setSidebarOpen(false)}
            aria-hidden
          />
        )}
      </AnimatePresence>

      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-[90] flex h-dvh w-full max-w-[min(100vw,20rem)] flex-col bg-white services-sidebar border-r border-[rgba(29,111,255,0.16)] shadow-2xl transform transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] safe-top safe-bottom sm:max-w-xs lg:hidden",
          sidebarOpen ? "translate-x-0" : "-translate-x-full pointer-events-none",
        )}
        aria-hidden={!sidebarOpen}
      >
        <div className="flex h-full min-h-0 flex-col">
          <div className="flex shrink-0 items-center justify-between border-b border-blue-100 px-4 py-3">
            <p className="text-sm font-semibold text-slate-900">Services</p>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="touch-target rounded-lg hover:bg-slate-100"
              aria-label="Fermer le menu"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          <nav className="portal-scroll-y min-h-0 flex-1 space-y-0.5 p-3 safe-bottom">
            {STUDENT_DASHBOARD_NAV.map((entry) => {
              const Icon = entry.icon
              const href = studentNavHref(entry)
              const active = isStudentNavEntryActive(entry, pathname, section)
              return (
                <Link
                  key={entry.id}
                  href={href}
                  onClick={() => setSidebarOpen(false)}
                  className={cn(
                    'relative flex min-h-[44px] items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition-all active:scale-[0.98]',
                    active
                      ? 'bg-gradient-to-r from-blue-600 to-blue-700 text-white shadow-md'
                      : 'text-slate-700 hover:bg-blue-50'
                  )}
                >
                  <Icon className={cn('h-5 w-5 shrink-0', active ? 'text-white' : 'text-blue-600')} />
                  {entry.section === 'class' ? (
                    <MessagesClasseNavLabel
                      isActive={active}
                      className={
                        active
                          ? 'text-sm font-semibold text-white'
                          : 'text-sm font-semibold text-slate-700'
                      }
                    />
                  ) : (
                    <span>{entry.label}</span>
                  )}
                </Link>
              )
            })}
          </nav>
        </div>
      </aside>
    </div>
  )
})

