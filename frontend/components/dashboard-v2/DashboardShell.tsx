/**
 * Dashboard Shell Component
 * 
 * Premium dashboard layout with top bar, navigation, and content area
 */

"use client"

import { memo, useState, useEffect } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams, usePathname } from 'next/navigation'
import { PageEnter } from '@/frontend/components/motion/PageEnter'
import { Bell, ChevronDown, Search } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useAuth } from '@/context/AuthContext'
import { CommandPalette } from './CommandPalette'
import { PortalConnectedFooter } from '@/frontend/components/portal/PortalConnectedFooter'
import { PortalShellHeader } from '@/frontend/components/portal/PortalShellHeader'
import { StudentMobileNav } from '@/frontend/components/StudentMobileNav'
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
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false)
  const [notifOpen, setNotifOpen] = useState(false)
  const [notifications, setNotifications] = useState<StudentNotif[]>([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [notifLoading, setNotifLoading] = useState(false)
  const [notifError, setNotifError] = useState<string | null>(null)

  const section = searchParams.get('section') || 'overview'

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
    <div className="flex min-h-dvh min-w-0 flex-col bg-transparent">
      <PortalShellHeader
        logoHref="/dashboard"
        showMenuButton={false}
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

      {showMobileServicesBar && <StudentMobileNav />}

      {/* Main Content */}
      <main
        id="student-dashboard-main"
        className="portal-connected-cards-scope portal-student-cards-scope portal-page-padding flex-1"
      >
        <div className="portal-content-shell">
          <PageEnter key={`${pathname}-${section}`}>{children}</PageEnter>
        </div>
      </main>

      <PortalConnectedFooter />

      {/* Command Palette */}
      <CommandPalette
        open={commandPaletteOpen}
        onOpenChange={setCommandPaletteOpen}
      />

    </div>
  )
})

