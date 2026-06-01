/**
 * Dashboard Shell Component
 * 
 * Premium dashboard layout with top bar, navigation, and content area
 */

"use client"

import Link from "next/link"
import Image from "next/image"
import { memo, useState, useEffect, Suspense } from 'react'
import { MobileBottomNav } from '@/frontend/components/mobile/MobileBottomNav'
import { useRouter, useSearchParams, usePathname } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import { PageEnter } from '@/frontend/components/motion/PageEnter'
import { Bell, Search, Menu, X, ChevronDown, Feather } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useAuth } from '@/context/AuthContext'
import { CommandPalette } from './CommandPalette'
import { AdminConstellationSvg, AdminContentFeatherBg, AdminFeatherSvg } from '@/frontend/components/admin-v2/AdminFeatherDecor'
import { SocialLinksBar } from '@/frontend/components/SocialLinksBar'
import * as DropdownMenu from '@radix-ui/react-dropdown-menu'

type StudentNotif = { id: number; type: string; title: string; message: string | null; linkUrl: string | null; readAt: string | null; createdAt: string }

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

  const isNavActive = (href: string) => {
    if (href.includes('?')) {
      const [path, query] = href.split('?')
      const params = new URLSearchParams(query)
      const wanted = params.get('section')
      return pathname === path && (wanted ? section === wanted : true)
    }
    return pathname === href || pathname.startsWith(`${href}/`)
  }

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

  const navItems = [
    { id: 'overview', label: 'Vue d\'ensemble', href: '/dashboard' },
    { id: 'notes', label: 'Mes notes', href: '/dashboard?section=notes' },
    { id: 'absences', label: 'Absences', href: '/dashboard?section=absences' },
    { id: 'calendar', label: 'Calendrier', href: '/dashboard?section=calendar' },
    { id: 'orientation', label: 'Orientation & Concours', href: '/dashboard/orientation' },
    { id: 'attestations', label: 'Attestations', href: '/dashboard?section=attestations' },
    { id: 'documents', label: 'Documents', href: '/dashboard?section=documents' },
    { id: 'canteen', label: 'Cantine', href: '/dashboard?section=canteen' },
    { id: 'transport', label: 'Transport', href: '/dashboard/transport' },
    { id: 'objets-perdus', label: 'Objets perdus', href: '/dashboard/objets-perdus' },
    { id: 'chat', label: 'Assistant', href: '/dashboard?section=chat' },
    { id: 'support', label: 'Support', href: '/dashboard?section=support' },
  ]

  return (
    <div className="admin-shell-bg min-h-dvh dark:from-slate-950 dark:via-blue-950/30 dark:to-slate-950">
      {/* Top Bar — style maquette BoToSchool */}
      <header className="admin-mobile-header dark:border-slate-800 dark:bg-slate-900/95">
        <div className="flex items-center gap-2 px-3 min-h-[52px] py-2 sm:px-4 lg:min-h-16 lg:px-6">
          <button
            type="button"
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="touch-target shrink-0 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 lg:hidden"
            aria-label={sidebarOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
          >
            {sidebarOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>

          <div className="flex min-w-0 flex-1 items-center justify-center lg:justify-start">
            <Link href="/dashboard" className="flex flex-col items-center lg:flex-row lg:gap-3">
              <Image
                src="/botoschool-logo-wide-v1.png"
                alt="BoToSchool"
                width={480}
                height={144}
                className="h-8 w-auto max-w-[148px] object-contain sm:h-9 lg:hidden"
              />
              <h1 className="portal-title-invert hidden truncate lg:block">{title}</h1>
              <span className="mt-0.5 text-[10px] font-medium text-slate-500 lg:hidden">
                L&apos;excellence en mouvement
              </span>
            </Link>
          </div>

          {/* Center: Search */}
          <button
            type="button"
            onClick={() => setCommandPaletteOpen(true)}
            className="touch-target rounded-xl border border-blue-200/60 bg-blue-50/50 text-blue-700 md:hidden"
            aria-label="Rechercher"
          >
            <Search className="h-5 w-5" />
          </button>
          <div className="hidden md:flex flex-1 max-w-md mx-8">
            <button
              onClick={() => setCommandPaletteOpen(true)}
              className={cn(
                'w-full flex items-center gap-3 px-4 py-2 rounded-lg',
                'border border-blue-500/20 bg-white/50 dark:bg-slate-800/50',
                'backdrop-blur-sm text-sm text-slate-600 dark:text-slate-400',
                'hover:border-blue-500/40 transition-colors'
              )}
            >
              <Search className="w-4 h-4" />
              <span>Rechercher...</span>
              <kbd className="ml-auto px-2 py-1 text-xs rounded bg-slate-100 dark:bg-slate-700">
                Ctrl+K
              </kbd>
            </button>
          </div>

          {/* Right: Social + Notifications + Profile */}
          <div className="flex items-center gap-2">
            <SocialLinksBar className="mr-1 hidden shrink-0 sm:flex" iconClassName="h-4 w-4" />

            <DropdownMenu.Root open={notifOpen} onOpenChange={(open) => { setNotifOpen(open); if (open) fetchNotifications() }}>
              <DropdownMenu.Trigger asChild>
                <button
                  type="button"
                  className="touch-target rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors relative"
                  aria-label="Notifications"
                >
                  <Bell className="w-5 h-5 text-slate-600 dark:text-slate-400" />
                  {unreadCount > 0 && (
                    <span className="absolute top-1 right-1 min-w-[18px] h-[18px] px-1 flex items-center justify-center text-[10px] font-bold text-white bg-red-500 rounded-full">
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
                  className="flex items-center gap-1 rounded-full py-1 pl-1 pr-1.5 hover:bg-slate-50 dark:hover:bg-slate-800"
                  aria-label="Profile menu"
                >
                  <div className="admin-avatar-ring">
                    {student?.firstName?.[0] || 'U'}
                  </div>
                  <ChevronDown className="hidden h-4 w-4 text-slate-400 sm:block" />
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
                      className="text-slate-600 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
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
      <main
        id="student-dashboard-main"
        className="portal-mobile-main relative container mx-auto px-3 pt-3 sm:px-4 sm:py-6 lg:px-6 lg:pb-6"
      >
        <AdminContentFeatherBg />
        <div className="relative z-10">
          <PageEnter key={`${pathname}-${section}`}>{children}</PageEnter>
        </div>
      </main>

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
            className="fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-sm lg:hidden"
            onClick={() => setSidebarOpen(false)}
            aria-hidden
          />
        )}
      </AnimatePresence>

      <motion.aside
        initial={false}
        animate={{ x: sidebarOpen ? 0 : '-100%' }}
        transition={{ type: 'spring', damping: 28, stiffness: 320 }}
        className={cn(
          'admin-sidebar-panel portal-mobile-drawer fixed inset-y-0 left-0 z-50 flex w-[min(88vw,20.5rem)] max-w-[328px] flex-col lg:hidden',
        )}
      >
        <AdminFeatherSvg className="admin-sidebar-feather" />
        <AdminConstellationSvg className="admin-sidebar-constellation" />
        <div className="relative z-10 flex items-start justify-between gap-2 border-b border-white/10 px-4 py-4">
          <div className="flex items-center gap-3">
            <div className="admin-sidebar-header-icon">
              <Feather className="h-5 w-5 text-white" strokeWidth={2} />
            </div>
            <div>
              <p className="text-base font-bold text-white">Espace étudiant</p>
              <p className="text-xs text-blue-200/75">Menu principal</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="touch-target rounded-lg text-slate-300 hover:bg-white/10 hover:text-white"
            aria-label="Fermer le menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <nav className="portal-scroll-y flex-1 space-y-0.5 p-3 safe-bottom">
            {navItems.map((item, idx) => {
              const active = isNavActive(item.href)
              return (
                <motion.a
                  key={item.id}
                  href={item.href}
                  onClick={() => setSidebarOpen(false)}
                  initial={{ opacity: 0, x: -12 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: idx * 0.03 }}
                  className={cn(
                    'admin-nav-link relative flex min-h-[48px] items-center rounded-xl px-3 py-3 text-sm font-medium transition-all active:scale-[0.98]',
                    active && 'admin-nav-link-active',
                  )}
                >
                  {item.label}
                </motion.a>
              )
            })}
          </nav>
      </motion.aside>

      <Suspense fallback={null}>
        <MobileBottomNav onOpenMenu={() => setSidebarOpen(true)} />
      </Suspense>
    </div>
  )
})

