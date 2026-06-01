/**
 * Admin Shell Component
 * 
 * Main layout shell for admin v2 with sidebar, topbar, and command palette
 */

"use client"

import { useState, useEffect } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import Link from 'next/link'
import Image from 'next/image'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Users,
  FileText,
  BookOpen,
  Settings as ParametresIcon,
  LogOut,
  Menu,
  X,
  Search,
  Bell,
  Shield,
  ChevronRight,
  FileSearch,
  Calendar,
  GraduationCap,
  UserCog,
  ClipboardList,
  ClipboardCheck,
  Library,
  FileCheck,
  Bus,
  UtensilsCrossed,
  Archive,
  Banknote,
  Mail,
  PackageSearch,
  Link2,
  UserPlus,
  Compass,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
// Input not used directly - CommandInput is used instead
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { MobileBrandBar } from '@/frontend/components/MobileBrandBar'
import { SocialLinksBar } from '@/frontend/components/SocialLinksBar'
import { PageEnter } from '@/frontend/components/motion/PageEnter'

interface AdminShellProps {
  children: React.ReactNode
  admin?: {
    firstName: string
    lastName: string
    email: string
    role: string
  }
}

/**
 * Ordre du menu : importance métier (quotidien → pédagogie → familles → services → admin).
 */
const navigation = [
  { name: 'Dashboard', href: '/admin/dashboard', icon: Shield },
  // Effectifs & structure
  { name: 'Étudiants', href: '/admin/students', icon: Users },
  { name: 'Inscriptions', href: '/admin/inscriptions', icon: UserPlus },
  { name: 'Classes', href: '/admin/classes', icon: GraduationCap },
  { name: 'Archives effectifs', href: '/admin/archives', icon: Archive },
  // Suivi scolaire quotidien
  { name: 'Gestion des absences', href: '/admin/absences', icon: ClipboardList },
  { name: 'Bulletin', href: '/admin/bulletin', icon: FileCheck },
  { name: 'Paiements', href: '/admin/payments', icon: Banknote },
  // Échanges avec les familles
  { name: 'Communication & rapports', href: '/admin/parent-messages', icon: Mail },
  { name: 'Association Parents', href: '/admin/association-parents', icon: Users },
  // Parcours & documents scolaires
  { name: 'Modules par année', href: '/admin/modules-par-annee', icon: Library },
  { name: 'Décisions', href: '/admin/decisions', icon: ClipboardCheck },
  { name: 'Orientation & Concours', href: '/admin/orientation', icon: Compass },
  { name: 'Attestations', href: '/admin/attestations', icon: FileText },
  { name: 'MASSAR', href: '/admin/massar', icon: Link2 },
  // Vie scolaire & planning
  { name: 'Calendrier', href: '/admin/calendar', icon: Calendar },
  { name: 'Cantine', href: '/admin/canteen', icon: UtensilsCrossed },
  { name: 'Transport', href: '/admin/transport', icon: Bus },
  { name: 'Transport live', href: '/admin/transport-live', icon: Bus },
  { name: 'Objets perdus', href: '/admin/objets-perdus', icon: PackageSearch },
  // Administration système
  { name: 'Personnel', href: '/admin/personnel', icon: UserCog },
  { name: 'Knowledge Base', href: '/admin/kb', icon: BookOpen },
  { name: 'Audit Logs', href: '/admin/audit-logs', icon: FileSearch },
  { name: 'Paramètres', href: '/admin/settings', icon: ParametresIcon },
]

/** Routes réservées au super admin (secrétaire SCOLARITE ne les voit pas). */
const SUPER_ADMIN_ONLY_HREFS = ['/admin/personnel', '/admin/settings', '/admin/audit-logs']

function getNavigationForRole(role: string) {
  const r = (role ?? '').toUpperCase()
  if (r === 'SCOLARITE') {
    return navigation.filter((item) => !SUPER_ADMIN_ONLY_HREFS.includes(item.href))
  }
  return navigation
}

interface AdminNotif {
  id: number
  type: string
  title: string
  message: string | null
  linkUrl: string | null
  readAt: string | null
  createdAt: string
}

export function AdminShell({ children, admin }: AdminShellProps) {
  const router = useRouter()
  const pathname = usePathname()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [commandOpen, setCommandOpen] = useState(false)
  const [notifications, setNotifications] = useState<AdminNotif[]>([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [notifOpen, setNotifOpen] = useState(false)
  const [notifLoading, setNotifLoading] = useState(false)
  const [notifError, setNotifError] = useState<string | null>(null)

  const fetchNotifications = async () => {
    setNotifError(null)
    setNotifLoading(true)
    try {
      const res = await fetch('/api/admin/notifications', { credentials: 'include' })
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
    fetchNotifications()
  }, [])

  const markAllNotificationsRead = async () => {
    try {
      await fetch('/api/admin/notifications', {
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

  const openNotification = (n: AdminNotif) => {
    if (n.linkUrl) router.push(n.linkUrl)
    setNotifOpen(false)
  }

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ctrl+K or Cmd+K for command palette
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault()
        setCommandOpen(true)
      }
      // Escape to close command palette
      if (e.key === 'Escape' && commandOpen) {
        setCommandOpen(false)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [commandOpen])

  const navItems = getNavigationForRole(admin?.role ?? '')

  const handleLogout = async () => {
    try {
      await fetch('/api/admin/auth/logout', {
        method: 'POST',
        credentials: 'include',
      })
      // Hard redirect to login after logout
      window.location.replace('/admin/login')
    } catch (err) {
      console.error('Logout error:', err)
    }
    // Always redirect to login (hard redirect for reliability)
    window.location.assign('/admin/login')
  }

  return (
    <div className="min-h-dvh bg-gradient-to-br from-slate-50 via-blue-50/30 to-slate-50">
      {/* Sidebar */}
      <aside
        className={`
          fixed inset-y-0 left-0 z-50 w-[min(85vw,16rem)] max-w-xs bg-white/95 backdrop-blur-xl border-r border-slate-200/80
          shadow-2xl shadow-blue-900/10 transform transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]
          lg:w-64 lg:shadow-none lg:bg-white
          ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}
          lg:translate-x-0
        `}
      >
        <div className="flex flex-col h-full">
          <div className="flex h-14 lg:h-20 w-full shrink-0 items-center justify-between gap-1.5 border-b border-slate-200 px-2 lg:px-1.5">
            <div className="min-w-0 flex-1 flex h-full items-center overflow-hidden py-1 lg:py-0">
              <Image
                src="/botoschool-logo-wide-v1.png"
                alt="BoToSchool"
                width={960}
                height={288}
                className="h-9 w-auto max-w-full object-contain object-left lg:h-full lg:w-full lg:object-cover drop-shadow-[0_1px_2px_rgba(15,23,42,0.08)]"
                priority
                sizes="(max-width: 1023px) calc(100vw - 2.2rem), 16rem"
              />
            </div>
            <Button
              variant="ghost"
              size="icon"
              className="shrink-0 lg:hidden"
              onClick={() => setSidebarOpen(false)}
            >
              <X className="w-5 h-5" />
            </Button>
          </div>

          {/* Navigation */}
          <nav className="portal-scroll-y flex-1 p-3 space-y-0.5 sm:p-4 safe-bottom">
            {navItems.map((item, idx) => {
              const Icon = item.icon
              const isActive = pathname === item.href
              return (
                <motion.div
                  key={item.href}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: Math.min(idx * 0.02, 0.4), duration: 0.25 }}
                >
                  <Link
                    href={item.href}
                    prefetch
                    onClick={() => setSidebarOpen(false)}
                    className={`
                      group relative w-full flex items-center gap-3 px-3 py-3 min-h-[44px] rounded-xl text-sm font-medium
                      transition-all duration-200 active:scale-[0.98]
                      ${
                        isActive
                          ? 'border border-blue-200/90 bg-gradient-to-r from-blue-50 to-blue-100/80 text-blue-900 shadow-sm'
                          : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 hover:pl-4'
                      }
                    `}
                  >
                    <Icon className={`w-5 h-5 shrink-0 ${isActive ? 'text-blue-600' : ''}`} />
                    <span className="leading-snug">{item.name}</span>
                    {isActive && (
                      <motion.span
                        layoutId="admin-nav-active"
                        className="absolute left-0 top-1/2 h-8 w-1 -translate-y-1/2 rounded-r-full bg-blue-600"
                        aria-hidden
                      />
                    )}
                  </Link>
                </motion.div>
              )
            })}
          </nav>

          {/* Admin Info */}
          {admin && (
            <div className="p-4 border-t border-slate-200">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
                  <Shield className="w-5 h-5 text-blue-600" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-slate-900 truncate">
                    {admin.firstName} {admin.lastName}
                  </p>
                  <p className="text-xs text-slate-500 truncate">{admin.email}</p>
                </div>
              </div>
              <Button
                variant="outline"
                size="sm"
                className="w-full"
                onClick={handleLogout}
              >
                <LogOut className="w-4 h-4 mr-2" />
                Déconnexion
              </Button>
            </div>
          )}
        </div>
      </aside>

      {/* Overlay for mobile */}
      <AnimatePresence>
        {sidebarOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-sm lg:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}
      </AnimatePresence>

      {/* Main Content : défilement dans main (évite la page qui remonte en haut à l’ouverture des Select Radix). */}
      <div className="flex min-h-dvh flex-col lg:pl-64">
        {/* Topbar */}
        <header className="sticky top-0 z-40 overflow-hidden bg-white border-b border-slate-200">
          <div className="lg:hidden border-b border-slate-100 bg-[#EFF6FF]/70 px-3 py-2">
            <div className="flex items-center justify-between gap-2">
              <MobileBrandBar className="min-w-0 flex-1 text-left" />
              <SocialLinksBar compact iconClassName="h-3.5 w-3.5" className="shrink-0" />
            </div>
          </div>
          <div className="flex items-center justify-between gap-2 px-3 min-h-11 py-1.5 sm:px-4 sm:min-h-12 lg:min-h-16">
            <div className="flex min-w-0 items-center gap-1 sm:gap-2">
              <Button
                variant="ghost"
                size="icon"
                className="h-9 w-9 shrink-0 lg:hidden"
                onClick={() => setSidebarOpen(true)}
                aria-label="Ouvrir le menu"
              >
                <Menu className="w-5 h-5" />
              </Button>

              <nav className="hidden md:flex items-center gap-2 text-sm text-slate-600 min-w-0">
                {navItems
                  .filter((item) => pathname.startsWith(item.href))
                  .map((item, idx, arr) => (
                    <div key={item.href} className="flex items-center gap-2 min-w-0">
                      {idx > 0 && <ChevronRight className="w-4 h-4 shrink-0" />}
                      <span
                        className={
                          idx === arr.length - 1
                            ? 'truncate text-slate-900 font-medium'
                            : 'truncate'
                        }
                      >
                        {item.name}
                      </span>
                    </div>
                  ))}
              </nav>
            </div>

            <div className="hidden md:flex min-w-0 flex-1 items-center justify-center px-2">
              <SocialLinksBar compact iconClassName="h-3.5 w-3.5" className="shrink-0" />
            </div>

            <div className="flex shrink-0 items-center gap-0.5 sm:gap-1 ml-auto">
              {/* Search */}
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setCommandOpen(true)}
                className="relative hidden h-9 w-9 sm:inline-flex sm:h-10 sm:w-10"
                aria-label="Rechercher"
              >
                <Search className="w-5 h-5" />
                <kbd className="absolute -top-1 -right-1 hidden md:flex items-center gap-1 px-1.5 py-0.5 text-xs font-semibold text-slate-500 bg-slate-100 border border-slate-200 rounded">
                  <span className="text-xs">⌘</span>K
                </kbd>
              </Button>

              {/* Notifications */}
              <DropdownMenu open={notifOpen} onOpenChange={(open) => { setNotifOpen(open); if (open) fetchNotifications() }}>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" className="relative h-9 w-9 sm:h-10 sm:w-10" aria-label="Notifications">
                    <Bell className="w-5 h-5" />
                    {unreadCount > 0 && (
                      <span className="absolute top-1 right-1 min-w-[18px] h-[18px] px-1 flex items-center justify-center text-[10px] font-bold text-white bg-red-500 rounded-full">
                        {unreadCount > 99 ? '99+' : unreadCount}
                      </span>
                    )}
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  align="end"
                  sideOffset={8}
                  className="w-[min(calc(100vw-1.5rem),20rem)] max-h-[min(70vh,24rem)] overflow-hidden border-slate-200 bg-white p-0 shadow-xl"
                >
                  <div className="sticky top-0 z-10 flex items-center justify-between gap-2 border-b border-slate-200 bg-white px-3 py-2.5">
                    <span className="font-medium text-slate-900">Notifications</span>
                    {unreadCount > 0 && (
                      <Button variant="ghost" size="sm" className="text-xs h-7" onClick={markAllNotificationsRead}>
                        Tout marquer lu
                      </Button>
                    )}
                  </div>
                  {notifLoading ? (
                    <div className="bg-white px-3 py-6 text-center text-sm text-slate-500">Chargement…</div>
                  ) : notifError ? (
                    <div className="bg-white px-3 py-6 text-center text-sm text-amber-600">{notifError}</div>
                  ) : notifications.length === 0 ? (
                    <div className="bg-white px-3 py-6 text-center text-sm text-slate-500">Aucune notification</div>
                  ) : (
                    <div className="max-h-[min(60vh,20rem)] overflow-y-auto bg-white py-1">
                      {notifications.slice(0, 15).map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => openNotification(n)}
                          className={`w-full text-left px-3 py-2.5 text-sm hover:bg-slate-50 border-b border-slate-100 last:border-0 ${!n.readAt ? 'bg-blue-50/50' : ''}`}
                        >
                          <p className="font-medium text-slate-900 truncate">{n.title}</p>
                          {n.message && <p className="text-xs text-slate-500 mt-0.5 line-clamp-2">{n.message}</p>}
                        </button>
                      ))}
                    </div>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </header>

        {/* key=pathname : force le remontage du segment page (évite un contenu “figé” sans F5) */}
        <main
          className="portal-scroll-y flex-1 min-h-0 overflow-x-hidden p-3 pb-[max(1rem,env(safe-area-inset-bottom))] sm:p-4 lg:p-6"
          id="admin-panel-main"
        >
          <PageEnter key={pathname}>{children}</PageEnter>
        </main>
      </div>

      {/* Command Palette */}
      <CommandDialog open={commandOpen} onOpenChange={setCommandOpen}>
        <CommandInput placeholder="Rechercher une action..." />
        <CommandList>
          <CommandEmpty>Aucun résultat trouvé.</CommandEmpty>
          <CommandGroup heading="Navigation">
            {navItems.map((item) => {
              const Icon = item.icon
              return (
                <CommandItem
                  key={item.href}
                  onSelect={() => {
                    router.push(item.href)
                    setCommandOpen(false)
                  }}
                >
                  <Icon className="w-4 h-4 mr-2" />
                  {item.name}
                </CommandItem>
              )
            })}
          </CommandGroup>
          <CommandGroup heading="Actions">
            <CommandItem onSelect={handleLogout}>
              <LogOut className="w-4 h-4 mr-2" />
              Déconnexion
            </CommandItem>
          </CommandGroup>
        </CommandList>
      </CommandDialog>
    </div>
  )
}



