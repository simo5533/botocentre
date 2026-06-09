/**
 * Admin Shell — layout maquette BoToSchool (mobile + desktop)
 */

"use client"

import { useState, useEffect } from "react"
import { useRouter, usePathname } from "next/navigation"
import Link from "next/link"
import Image from "next/image"
import {
  PORTAL_DASHBOARD_DECO_SRC,
  PORTAL_HEADER_ENVELOPE_SRC,
  PORTAL_SIDEBAR_LOGO_SRC,
} from "@/lib/portal-brand"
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
  Sandwich,
  Archive,
  Banknote,
  Mail,
  PackageSearch,
  Link2,
  UserPlus,
  Compass,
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
import { PageEnter } from "@/frontend/components/motion/PageEnter"
import { PortalConnectedFooter } from "@/frontend/components/portal/PortalConnectedFooter"
import { PortalShellHeader } from "@/frontend/components/portal/PortalShellHeader"
import { AdminHeaderToolbar } from "@/frontend/components/admin-v2/AdminHeaderToolbar"
import { AdminConstellationSvg } from "@/frontend/components/admin-v2/AdminFeatherDecor"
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
  { name: "Garde Déjeuner", href: "/admin/garde-dejeuner", icon: Sandwich },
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
          "admin-sidebar-panel portal-feather-sidebar transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
          "lg:rounded-none lg:w-64 lg:max-w-none lg:translate-x-0",
          sidebarOpen ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <AdminConstellationSvg className="admin-sidebar-constellation" />

        {/* En-tête mobile */}
        <div className="relative z-10 flex items-start justify-between gap-2 border-b border-[rgba(29,111,255,0.12)] px-4 py-4 lg:hidden">
          <div className="flex items-center gap-3">
            <div className="admin-sidebar-header-icon relative overflow-hidden">
              <Image
                src={PORTAL_DASHBOARD_DECO_SRC}
                alt=""
                fill
                unoptimized
                className="object-cover object-center"
                sizes="40px"
              />
            </div>
            <div>
              <p className="text-base font-bold text-[#102A43]">Administration</p>
              <p className="text-xs text-[#64748B]">Menu principal</p>
            </div>
          </div>
          <Button
            variant="ghost"
            size="icon"
            className="shrink-0 text-[#64748B] hover:bg-white/80 hover:text-[#0B3A67]"
            onClick={() => setSidebarOpen(false)}
            aria-label="Fermer le menu"
          >
            <X className="h-5 w-5" />
          </Button>
        </div>

        {/* Logo — haut sidebar desktop */}
        <div className="relative z-10 hidden border-b border-[rgba(29,111,255,0.12)] px-3 py-3 lg:block">
          <Link href="/admin/dashboard" className="block w-full" aria-label="BoTo School — Tableau de bord admin">
            <Image
              src={PORTAL_SIDEBAR_LOGO_SRC}
              alt="BoTo School"
              width={512}
              height={168}
              priority
              unoptimized
              className="h-auto w-full max-w-full object-contain object-center"
            />
          </Link>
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
                      isActive ? "text-[#1D6FFF]" : "text-[#0B3A67]/70",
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
          <div className="relative z-10 hidden border-t border-[rgba(29,111,255,0.12)] p-4 lg:block">
            <div className="mb-3 flex items-center gap-3">
              <div className="admin-avatar-ring">{adminInitials.slice(0, 2)}</div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-[#102A43]">
                  {admin.firstName} {admin.lastName}
                </p>
                <p className="truncate text-xs text-[#64748B]">{admin.email}</p>
              </div>
            </div>
            <Button
              variant="outline"
              size="sm"
              className="w-full border-[rgba(29,111,255,0.2)] bg-white/80 text-[#0B3A67] hover:bg-white"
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
        <PortalShellHeader
          logoHref="/admin/dashboard"
          showLogo={false}
          onMenuClick={() => setSidebarOpen(true)}
          center={
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="portal-header-service-deco relative shrink-0" aria-hidden>
                <Image
                  src={PORTAL_HEADER_ENVELOPE_SRC}
                  alt=""
                  width={40}
                  height={40}
                  unoptimized
                  className="h-9 w-9 rounded-lg object-cover object-center sm:h-10 sm:w-10"
                />
              </div>
              <nav className="flex min-w-0 items-center gap-2 text-sm text-slate-600">
                {navItems
                  .filter((item) => pathname.startsWith(item.href))
                  .map((item, idx, arr) => (
                    <div key={item.href} className="flex min-w-0 items-center gap-2">
                      {idx > 0 && <ChevronRight className="h-4 w-4 shrink-0" />}
                      <span
                        className={
                          idx === arr.length - 1 ? "truncate font-semibold text-slate-900" : "truncate"
                        }
                      >
                        {item.name}
                      </span>
                    </div>
                  ))}
              </nav>
            </div>
          }
          actions={
            <AdminHeaderToolbar
              adminInitials={adminInitials}
              admin={admin}
              notifOpen={notifOpen}
              onNotifOpenChange={(open) => {
                setNotifOpen(open)
                if (open) fetchNotifications()
              }}
              notifications={notifications}
              unreadCount={unreadCount}
              notifLoading={notifLoading}
              notifError={notifError}
              onMarkAllRead={markAllNotificationsRead}
              onOpenNotification={openNotification}
              onLogout={handleLogout}
              onOpenCommand={() => setCommandOpen(true)}
            />
          }
        />

        <main
          className="portal-connected-cards-scope relative flex-1 overflow-x-hidden p-3 sm:p-4 lg:p-6"
          id="admin-panel-main"
        >
          <div className="relative z-10">
            <PageEnter key={pathname}>{children}</PageEnter>
          </div>
        </main>

        <PortalConnectedFooter />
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
