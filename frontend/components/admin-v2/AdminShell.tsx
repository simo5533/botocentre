/**
 * Admin Shell — layout maquette BoToSchool (mobile + desktop)
 */

"use client"

import { useState, useEffect } from "react"
import { useRouter, usePathname } from "next/navigation"
import Link from "next/link"
import Image from "next/image"
import { motion, AnimatePresence } from "framer-motion"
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
  ChevronDown,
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
  Feather,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { SocialLinksBar } from "@/frontend/components/SocialLinksBar"
import { MobileBrandBar } from "@/frontend/components/MobileBrandBar"
import { PageEnter } from "@/frontend/components/motion/PageEnter"
import {
  AdminConstellationSvg,
  AdminFeatherSvg,
} from "@/frontend/components/admin-v2/AdminFeatherDecor"
import { cn } from "@/lib/utils"

interface AdminShellProps {
  children: React.ReactNode
  admin?: {
    firstName: string
    lastName: string
    email: string
    role: string
  }
}

const navigation = [
  { name: "Dashboard", href: "/admin/dashboard", icon: Shield },
  { name: "Étudiants", href: "/admin/students", icon: Users },
  { name: "Inscriptions", href: "/admin/inscriptions", icon: UserPlus },
  { name: "Classes", href: "/admin/classes", icon: GraduationCap },
  { name: "Archives effectifs", href: "/admin/archives", icon: Archive },
  { name: "Gestion des absences", href: "/admin/absences", icon: ClipboardList },
  { name: "Bulletin", href: "/admin/bulletin", icon: FileCheck },
  { name: "Paiements", href: "/admin/payments", icon: Banknote },
  { name: "Communication & rapports", href: "/admin/parent-messages", icon: Mail },
  { name: "Association Parents", href: "/admin/association-parents", icon: Users },
  { name: "Modules par année", href: "/admin/modules-par-annee", icon: Library },
  { name: "Décisions", href: "/admin/decisions", icon: ClipboardCheck },
  { name: "Orientation & Concours", href: "/admin/orientation", icon: Compass },
  { name: "Attestations", href: "/admin/attestations", icon: FileText },
  { name: "MASSAR", href: "/admin/massar", icon: Link2 },
  { name: "Calendrier", href: "/admin/calendar", icon: Calendar },
  { name: "Cantine", href: "/admin/canteen", icon: UtensilsCrossed },
  { name: "Transport", href: "/admin/transport", icon: Bus },
  { name: "Transport live", href: "/admin/transport-live", icon: Bus },
  { name: "Objets perdus", href: "/admin/objets-perdus", icon: PackageSearch },
  { name: "Personnel", href: "/admin/personnel", icon: UserCog },
  { name: "Knowledge Base", href: "/admin/kb", icon: BookOpen },
  { name: "Audit Logs", href: "/admin/audit-logs", icon: FileSearch },
  { name: "Paramètres", href: "/admin/settings", icon: ParametresIcon },
]

const SUPER_ADMIN_ONLY_HREFS = ["/admin/personnel", "/admin/settings", "/admin/audit-logs"]

function getNavigationForRole(role: string) {
  const r = (role ?? "").toUpperCase()
  if (r === "SCOLARITE") {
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

  const navItems = getNavigationForRole(admin?.role ?? "")

  const adminInitials = admin
    ? `${admin.firstName?.[0] ?? ""}${admin.lastName?.[0] ?? admin.email?.[0] ?? "A"}`.toUpperCase()
    : "A"

  const fetchNotifications = async () => {
    setNotifError(null)
    setNotifLoading(true)
    try {
      const res = await fetch("/api/admin/notifications", { credentials: "include" })
      const data = await res.json()
      if (res.ok && data?.success && data?.data) {
        setNotifications(data.data.notifications ?? [])
        setUnreadCount(data.data.unreadCount ?? 0)
      } else {
        setNotifError(
          res.status === 401 ? "Session expirée. Reconnectez-vous." : "Impossible de charger les notifications.",
        )
      }
    } catch {
      setNotifError("Impossible de charger les notifications.")
    } finally {
      setNotifLoading(false)
    }
  }

  useEffect(() => {
    fetchNotifications()
  }, [])

  useEffect(() => {
    setSidebarOpen(false)
  }, [pathname])

  useEffect(() => {
    if (typeof window === "undefined") return
    const prev = document.body.style.overflow
    if (sidebarOpen) document.body.style.overflow = "hidden"
    return () => {
      document.body.style.overflow = prev || ""
    }
  }, [sidebarOpen])

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "k") {
        e.preventDefault()
        setCommandOpen(true)
      }
      if (e.key === "Escape" && commandOpen) setCommandOpen(false)
    }
    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [commandOpen])

  const markAllNotificationsRead = async () => {
    try {
      await fetch("/api/admin/notifications", {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ markAllRead: true }),
      })
      setUnreadCount(0)
      setNotifications((prev) =>
        prev.map((n) => ({ ...n, readAt: n.readAt ?? new Date().toISOString() })),
      )
    } catch {
      // ignore
    }
  }

  const openNotification = (n: AdminNotif) => {
    if (n.linkUrl) router.push(n.linkUrl)
    setNotifOpen(false)
  }

  const handleLogout = async () => {
    try {
      await fetch("/api/admin/auth/logout", { method: "POST", credentials: "include" })
    } catch {
      // ignore
    }
    window.location.assign("/admin/login")
  }

  return (
    <div className="admin-shell-bg min-h-dvh">
      {/* Sidebar — slide mobile ; fixe desktop */}
      <aside
        className={cn(
          "admin-sidebar-panel transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
          "lg:rounded-none lg:w-64 lg:max-w-none lg:translate-x-0",
          sidebarOpen ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <AdminFeatherSvg className="admin-sidebar-feather" />
        <AdminConstellationSvg className="admin-sidebar-constellation" />

        {/* En-tête mobile — Administration / Menu principal */}
        <div className="relative z-10 flex items-start justify-between gap-2 border-b border-white/10 px-4 py-4 lg:hidden">
          <div className="flex items-center gap-3">
            <div className="admin-sidebar-header-icon">
              <Feather className="h-5 w-5 text-white" strokeWidth={2} />
            </div>
            <div>
              <p className="text-base font-bold text-white">Administration</p>
              <p className="text-xs text-blue-200/75">Menu principal</p>
            </div>
          </div>
          <Button
            variant="ghost"
            size="icon"
            className="shrink-0 text-slate-300 hover:bg-white/10 hover:text-white"
            onClick={() => setSidebarOpen(false)}
            aria-label="Fermer le menu"
          >
            <X className="h-5 w-5" />
          </Button>
        </div>

        {/* Logo desktop */}
        <div className="relative z-10 hidden border-b border-white/10 px-3 py-4 lg:block">
          <Image
            src="/botoschool-logo-wide-v1.png"
            alt="BoToSchool"
            width={960}
            height={288}
            className="h-10 w-auto max-w-full object-contain object-left drop-shadow-sm"
            priority
          />
        </div>

        {/* Navigation */}
        <nav className="portal-scroll-y relative z-10 flex-1 space-y-0.5 px-3 py-3 sm:px-4 safe-bottom">
          {navItems.map((item, idx) => {
            const Icon = item.icon
            const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`)
            return (
              <motion.div
                key={item.href}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: Math.min(idx * 0.025, 0.35), duration: 0.25 }}
              >
                <Link
                  href={item.href}
                  prefetch
                  onClick={() => setSidebarOpen(false)}
                  className={cn("admin-nav-link", isActive && "admin-nav-link-active")}
                >
                  <Icon
                    className={cn(
                      "h-5 w-5 shrink-0",
                      isActive ? "text-white" : "text-blue-200/80",
                    )}
                    strokeWidth={isActive ? 2.25 : 2}
                  />
                  <span className="leading-snug">{item.name}</span>
                </Link>
              </motion.div>
            )
          })}
        </nav>

        {/* Profil admin — bas sidebar desktop */}
        {admin && (
          <div className="relative z-10 hidden border-t border-white/10 p-4 lg:block">
            <div className="mb-3 flex items-center gap-3">
              <div className="admin-avatar-ring">{adminInitials.slice(0, 2)}</div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-white">
                  {admin.firstName} {admin.lastName}
                </p>
                <p className="truncate text-xs text-slate-400">{admin.email}</p>
              </div>
            </div>
            <Button
              variant="outline"
              size="sm"
              className="w-full border-white/20 bg-white/5 text-white hover:bg-white/10"
              onClick={handleLogout}
            >
              <LogOut className="mr-2 h-4 w-4" />
              Déconnexion
            </Button>
          </div>
        )}
      </aside>

      {/* Overlay mobile */}
      <AnimatePresence>
        {sidebarOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-40 bg-slate-900/45 backdrop-blur-[2px] lg:hidden"
            onClick={() => setSidebarOpen(false)}
            aria-hidden
          />
        )}
      </AnimatePresence>

      {/* Contenu principal */}
      <div className="flex min-h-dvh flex-col lg:pl-64 lg:min-h-screen">
        {/* Header mobile — maquette : menu | logo centre | cloche + avatar */}
        <header className="admin-mobile-header">
          <div className="admin-mobile-nav-row lg:hidden">
            <Button
              variant="ghost"
              size="icon"
              className="h-10 w-10 shrink-0"
              onClick={() => setSidebarOpen(true)}
              aria-label="Ouvrir le menu"
            >
              <Menu className="h-5 w-5 text-slate-700" />
            </Button>

            <Link href="/admin/dashboard" className="admin-mobile-nav-brand min-w-0 flex-1">
              <Image
                src="/botoschool-logo-wide-v1.png"
                alt="BoToSchool"
                width={360}
                height={108}
                className="mx-auto h-9 w-auto max-w-[148px] object-contain sm:h-10 sm:max-w-[168px]"
                priority
              />
              <MobileBrandBar
                className="mt-0.5 text-center text-[10px] leading-tight text-blue-600 sm:text-xs"
                as="span"
              />
            </Link>

            <div className="flex shrink-0 items-center gap-0.5">
              <DropdownMenu
                open={notifOpen}
                onOpenChange={(open) => {
                  setNotifOpen(open)
                  if (open) fetchNotifications()
                }}
              >
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" className="relative h-10 w-10" aria-label="Notifications">
                    <Bell className="h-5 w-5 text-slate-600" />
                    {unreadCount > 0 && (
                      <span className="absolute right-1 top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
                        {unreadCount > 99 ? "99+" : unreadCount}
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
                      <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={markAllNotificationsRead}>
                        Tout marquer lu
                      </Button>
                    )}
                  </div>
                  {notifLoading ? (
                    <div className="px-3 py-6 text-center text-sm text-slate-500">Chargement…</div>
                  ) : notifError ? (
                    <div className="px-3 py-6 text-center text-sm text-amber-600">{notifError}</div>
                  ) : notifications.length === 0 ? (
                    <div className="px-3 py-6 text-center text-sm text-slate-500">Aucune notification</div>
                  ) : (
                    <div className="max-h-[min(60vh,20rem)] overflow-y-auto py-1">
                      {notifications.slice(0, 15).map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => openNotification(n)}
                          className={cn(
                            "w-full border-b border-slate-100 px-3 py-2.5 text-left text-sm last:border-0 hover:bg-slate-50",
                            !n.readAt && "bg-blue-50/50",
                          )}
                        >
                          <p className="truncate font-medium text-slate-900">{n.title}</p>
                          {n.message && (
                            <p className="mt-0.5 line-clamp-2 text-xs text-slate-500">{n.message}</p>
                          )}
                        </button>
                      ))}
                    </div>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    className="rounded-full p-0.5 transition-colors hover:bg-slate-50"
                    aria-label="Menu profil"
                  >
                    <div className="admin-avatar-ring">{adminInitials.slice(0, 2)}</div>
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  {admin && (
                    <div className="border-b border-slate-100 px-3 py-2.5">
                      <p className="truncate text-sm font-medium text-slate-900">
                        {admin.firstName} {admin.lastName}
                      </p>
                      <p className="truncate text-xs text-slate-500">{admin.email}</p>
                    </div>
                  )}
                  <DropdownMenuItem onClick={() => router.push("/admin/settings")}>
                    <ParametresIcon className="mr-2 h-4 w-4" />
                    Paramètres
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={handleLogout} className="text-red-600 focus:text-red-600">
                    <LogOut className="mr-2 h-4 w-4" />
                    Déconnexion
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>

          {/* Header desktop */}
          <div className="hidden items-center gap-2 px-3 min-h-[48px] py-2 sm:px-4 lg:flex lg:min-h-14">
            <Link href="/admin/dashboard" className="flex items-center gap-3">
              <Image
                src="/botoschool-logo-wide-v1.png"
                alt="BoToSchool"
                width={480}
                height={144}
                className="h-9 w-auto max-w-[160px] object-contain"
                priority
              />
            </Link>

            <nav className="mx-4 hidden min-w-0 flex-1 items-center gap-2 text-sm text-slate-600 xl:flex">
              {navItems
                .filter((item) => pathname.startsWith(item.href))
                .map((item, idx, arr) => (
                  <div key={item.href} className="flex min-w-0 items-center gap-2">
                    {idx > 0 && <ChevronRight className="h-4 w-4 shrink-0" />}
                    <span
                      className={
                        idx === arr.length - 1 ? "truncate font-medium text-slate-900" : "truncate"
                      }
                    >
                      {item.name}
                    </span>
                  </div>
                ))}
            </nav>

            <div className="ml-auto flex shrink-0 items-center gap-0.5 sm:gap-1">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setCommandOpen(true)}
                className="hidden h-10 w-10 md:inline-flex"
                aria-label="Rechercher"
              >
                <Search className="h-5 w-5" />
              </Button>

              <SocialLinksBar compact iconClassName="h-3.5 w-3.5" className="mr-1 hidden lg:flex" />

              <DropdownMenu
                open={notifOpen}
                onOpenChange={(open) => {
                  setNotifOpen(open)
                  if (open) fetchNotifications()
                }}
              >
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" className="relative h-10 w-10" aria-label="Notifications">
                    <Bell className="h-5 w-5 text-slate-600" />
                    {unreadCount > 0 && (
                      <span className="absolute right-1 top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
                        {unreadCount > 99 ? "99+" : unreadCount}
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
                      <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={markAllNotificationsRead}>
                        Tout marquer lu
                      </Button>
                    )}
                  </div>
                  {notifLoading ? (
                    <div className="px-3 py-6 text-center text-sm text-slate-500">Chargement…</div>
                  ) : notifError ? (
                    <div className="px-3 py-6 text-center text-sm text-amber-600">{notifError}</div>
                  ) : notifications.length === 0 ? (
                    <div className="px-3 py-6 text-center text-sm text-slate-500">Aucune notification</div>
                  ) : (
                    <div className="max-h-[min(60vh,20rem)] overflow-y-auto py-1">
                      {notifications.slice(0, 15).map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => openNotification(n)}
                          className={cn(
                            "w-full border-b border-slate-100 px-3 py-2.5 text-left text-sm last:border-0 hover:bg-slate-50",
                            !n.readAt && "bg-blue-50/50",
                          )}
                        >
                          <p className="truncate font-medium text-slate-900">{n.title}</p>
                          {n.message && (
                            <p className="mt-0.5 line-clamp-2 text-xs text-slate-500">{n.message}</p>
                          )}
                        </button>
                      ))}
                    </div>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>

              {/* Avatar + chevron — maquette */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    className="flex items-center gap-1 rounded-full py-1 pl-1 pr-1.5 transition-colors hover:bg-slate-50"
                    aria-label="Menu profil"
                  >
                    <div className="admin-avatar-ring">{adminInitials.slice(0, 2)}</div>
                    <ChevronDown className="hidden h-4 w-4 text-slate-400 sm:block" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  {admin && (
                    <>
                      <div className="border-b border-slate-100 px-3 py-2.5">
                        <p className="truncate text-sm font-medium text-slate-900">
                          {admin.firstName} {admin.lastName}
                        </p>
                        <p className="truncate text-xs text-slate-500">{admin.email}</p>
                      </div>
                    </>
                  )}
                  <DropdownMenuItem onClick={() => router.push("/admin/settings")}>
                    <ParametresIcon className="mr-2 h-4 w-4" />
                    Paramètres
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={handleLogout} className="text-red-600 focus:text-red-600">
                    <LogOut className="mr-2 h-4 w-4" />
                    Déconnexion
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </header>

        <main
          className="relative flex-1 overflow-x-hidden p-3 pb-[max(1rem,env(safe-area-inset-bottom))] sm:p-4 lg:p-6"
          id="admin-panel-main"
        >
          <div className="relative z-10">
            <PageEnter key={pathname}>{children}</PageEnter>
          </div>
        </main>
      </div>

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
                  <Icon className="mr-2 h-4 w-4" />
                  {item.name}
                </CommandItem>
              )
            })}
          </CommandGroup>
          <CommandGroup heading="Actions">
            <CommandItem onSelect={handleLogout}>
              <LogOut className="mr-2 h-4 w-4" />
              Déconnexion
            </CommandItem>
          </CommandGroup>
        </CommandList>
      </CommandDialog>
    </div>
  )
}
