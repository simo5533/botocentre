/**
 * Admin Shell — gabarit BotoSchool (mobile + desktop)
 */

"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { useRouter, usePathname } from "next/navigation"
import Link from "next/link"
import { PortalBrandLogo } from "@/frontend/components/portal/PortalBrandLogo"
import { ServiceMenuCard } from "@/frontend/components/portal/ServiceMenuCard"
import { resolveServiceMenuColor } from "@/lib/service-menu-card"
import {
  Users,
  FileText,
  BookOpen,
  Settings as ParametresIcon,
  LogOut,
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
  Database,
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
  Images,
  Bot,
  type LucideIcon,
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
import { PageEnter } from "@/frontend/components/motion/PageEnter"
import { PortalConnectedFooter } from "@/frontend/components/portal/PortalConnectedFooter"
import { PortalShellHeader } from "@/frontend/components/portal/PortalShellHeader"
import { AdminHeaderToolbar } from "@/frontend/components/admin-v2/AdminHeaderToolbar"
import { AdminMobileNav } from "@/frontend/components/admin-v2/AdminMobileNav"
import { AdminConstellationSvg } from "@/frontend/components/admin-v2/AdminFeatherDecor"
import { AICompanion } from "@/frontend/components/ai-companion/AICompanion"
import { AGENT_IA_LOGO_SRC } from "@/lib/agent-branding"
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

type AdminNavItem = {
  name: string
  href: string
  icon: LucideIcon
  iconSrc?: string
  iconSrcRounded?: boolean
}

const navigation: AdminNavItem[] = [
  { name: "Dashboard", href: "/admin/dashboard", icon: Shield },
  { name: "Agent IA", href: "/admin/agent", icon: Bot, iconSrc: AGENT_IA_LOGO_SRC, iconSrcRounded: true },
  { name: "Trésorerie", href: "/admin/payments", icon: Banknote },
  { name: "Élèves", href: "/admin/students", icon: Users },
  { name: "Demandes d'inscription", href: "/admin/inscriptions", icon: UserPlus },
  { name: "Classes", href: "/admin/classes", icon: GraduationCap },
  { name: "Archives effectifs", href: "/admin/archives", icon: Archive },
  { name: "Gestion des absences", href: "/admin/absences", icon: ClipboardList },
  { name: "Base de données", href: "/admin/base-donnees", icon: Database },
  { name: "Bulletin", href: "/admin/bulletin", icon: FileCheck },
  { name: "Communication & rapports", href: "/admin/parent-messages", icon: Mail },
  { name: "Association Parents", href: "/admin/association-parents", icon: Users },
  { name: "Modules par année", href: "/admin/modules-par-annee", icon: Library },
  { name: "Décisions", href: "/admin/decisions", icon: ClipboardCheck },
  { name: "Orientation & Concours", href: "/admin/orientation", icon: Compass },
  { name: "Attestations", href: "/admin/attestations", icon: FileText },
  { name: "MASSAR", href: "/admin/massar", icon: Link2 },
  { name: "Calendrier", href: "/admin/calendar", icon: Calendar },
  { name: "Galerie", href: "/admin/gallery", icon: Images },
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

/**
 * Regroupement de la sidebar. Les modules prioritaires restent visibles en
 * permanence ; les sections secondaires sont repliables pour réduire le scroll.
 */
const NAV_SECTIONS: { id: string; label: string; hrefs: string[]; collapsible: boolean }[] = [
  {
    id: "execution",
    label: "Exécution",
    hrefs: ["/admin/agent"],
    collapsible: false,
  },
  {
    id: "pilotage",
    label: "Pilotage",
    hrefs: ["/admin/dashboard", "/admin/payments"],
    collapsible: true,
  },
  {
    id: "eleves",
    label: "Élèves et inscriptions",
    hrefs: ["/admin/students", "/admin/inscriptions", "/admin/classes", "/admin/archives"],
    collapsible: true,
  },
  {
    id: "pedagogie",
    label: "Pédagogie",
    hrefs: [
      "/admin/absences",
      "/admin/base-donnees",
      "/admin/bulletin",
      "/admin/modules-par-annee",
      "/admin/decisions",
      "/admin/orientation",
      "/admin/attestations",
    ],
    collapsible: true,
  },
  {
    id: "communication",
    label: "Communication",
    hrefs: [
      "/admin/parent-messages",
      "/admin/association-parents",
      "/admin/gallery",
      "/admin/calendar",
    ],
    collapsible: true,
  },
  {
    id: "services",
    label: "Transport et services",
    hrefs: [
      "/admin/canteen",
      "/admin/garde-dejeuner",
      "/admin/transport",
      "/admin/transport-live",
      "/admin/objets-perdus",
    ],
    collapsible: true,
  },
  {
    id: "administration",
    label: "Administration",
    hrefs: ["/admin/massar", "/admin/personnel", "/admin/kb", "/admin/audit-logs"],
    collapsible: true,
  },
  {
    id: "systeme",
    label: "Paramètres système",
    hrefs: ["/admin/settings"],
    collapsible: true,
  },
]

function buildSections(items: AdminNavItem[]) {
  const byHref = new Map(items.map((item) => [item.href, item]))
  return NAV_SECTIONS.map((section) => ({
    ...section,
    items: section.hrefs
      .map((href) => byHref.get(href))
      .filter((item): item is AdminNavItem => Boolean(item)),
  })).filter((section) => section.items.length > 0)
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

const SECTION_STATE_KEY = "botoschool.admin.nav-sections"
const NAV_SCROLL_KEY = "botoschool.admin.nav-scroll"

export function AdminShell({ children, admin }: AdminShellProps) {
  const router = useRouter()
  const pathname = usePathname()
  const navScrollRef = useRef<HTMLElement>(null)
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({})
  const [commandOpen, setCommandOpen] = useState(false)
  const [notifications, setNotifications] = useState<AdminNotif[]>([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [notifOpen, setNotifOpen] = useState(false)
  const [notifLoading, setNotifLoading] = useState(false)
  const [notifError, setNotifError] = useState<string | null>(null)

  const navItems = getNavigationForRole(admin?.role ?? "")
  const navSections = useMemo(() => buildSections(navItems), [navItems])

  const toggleSection = (id: string) => {
    setOpenSections((prev) => {
      const next = { ...prev, [id]: prev[id] === false }
      try {
        sessionStorage.setItem(SECTION_STATE_KEY, JSON.stringify(next))
      } catch {
        // stockage indisponible : l'état reste valable pour la session en cours
      }
      return next
    })
  }

  // Restaure les sections repliées et la position de scroll de la sidebar.
  useEffect(() => {
    try {
      const stored = sessionStorage.getItem(SECTION_STATE_KEY)
      if (stored) setOpenSections(JSON.parse(stored))
      const scroll = sessionStorage.getItem(NAV_SCROLL_KEY)
      if (scroll && navScrollRef.current) navScrollRef.current.scrollTop = Number(scroll)
    } catch {
      // ignore
    }
  }, [])

  useEffect(() => {
    const node = navScrollRef.current
    if (!node) return
    const onScroll = () => {
      try {
        sessionStorage.setItem(NAV_SCROLL_KEY, String(node.scrollTop))
      } catch {
        // ignore
      }
    }
    node.addEventListener("scroll", onScroll, { passive: true })
    return () => node.removeEventListener("scroll", onScroll)
  }, [])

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
      {/* Sidebar desktop — la navigation mobile passe par AdminMobileNav */}
      <aside className="admin-sidebar-panel services-sidebar portal-sidebar-dark services-sidebar-admin hidden lg:flex lg:w-[272px] lg:max-w-none lg:translate-x-0 lg:rounded-none">
        <AdminConstellationSvg className="admin-sidebar-constellation" />

        <div className="portal-lateral-menu-logo portal-sidebar-brand relative z-10">
          <Link
            href="/admin/dashboard"
            className="portal-sidebar-brand-link"
            aria-label="BotoSchool — Tableau de bord administration"
          >
            <PortalBrandLogo className="portal-sidebar-brand-logo object-contain object-center" priority />
            <span className="portal-sidebar-brand-name">BotoSchool</span>
          </Link>
        </div>

        {/* Navigation groupée par domaine métier */}
        <nav
          ref={navScrollRef}
          className="service-menu-nav portal-scroll-y relative z-10 flex-1 px-3 py-2 safe-bottom sm:px-4"
          aria-label="Navigation administration"
        >
          {navSections.map((section) => {
            const expanded = section.collapsible === false || openSections[section.id] !== false
            const sectionId = `admin-nav-section-${section.id}`
            return (
              <div key={section.id} className="mb-0">
                <button
                  type="button"
                  onClick={() => section.collapsible !== false && toggleSection(section.id)}
                  className={cn(
                    "admin-nav-section-label",
                    section.collapsible === false && "admin-nav-section-label-static pointer-events-none",
                  )}
                  aria-expanded={expanded}
                  aria-controls={sectionId}
                  disabled={section.collapsible === false}
                >
                  <span>{section.label}</span>
                  {section.collapsible !== false && (
                    <ChevronDown
                      className={cn(
                        "h-3.5 w-3.5 shrink-0 transition-transform duration-200",
                        expanded ? "rotate-180" : "rotate-0",
                      )}
                      aria-hidden
                    />
                  )}
                </button>

                <div id={sectionId} className="space-y-0" hidden={!expanded}>
                  {section.items.map((item) => (
                    <ServiceMenuCard
                      key={item.href}
                      label={item.name}
                      icon={item.icon}
                      iconSrc={item.iconSrc}
                      iconSrcRounded={item.iconSrcRounded}
                      href={item.href}
                      active={pathname === item.href || pathname.startsWith(`${item.href}/`)}
                      color={resolveServiceMenuColor(item.name)}
                      variant="admin"
                    />
                  ))}
                </div>
              </div>
            )
          })}
        </nav>

        {/* Profil admin — bas de sidebar */}
        {admin && (
          <div className="relative z-10 border-t border-[var(--bs-border)] p-4">
            <div className="mb-3 flex items-center gap-3">
              <div className="admin-avatar-ring">{adminInitials.slice(0, 2)}</div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-[var(--bs-navy)]">
                  {admin.firstName} {admin.lastName}
                </p>
                <p className="truncate text-xs text-[var(--bs-text-muted)]">{admin.email}</p>
              </div>
            </div>
            <Button
              variant="outline"
              size="sm"
              className="w-full border-[var(--bs-border-strong)] bg-[var(--bs-surface)] text-[var(--bs-navy)] hover:bg-[var(--bs-surface-soft)]"
              onClick={handleLogout}
            >
              <LogOut className="mr-2 h-4 w-4" />
              Déconnexion
            </Button>
          </div>
        )}
      </aside>

      {/* Contenu principal */}
      <div className="flex min-h-dvh min-w-0 flex-col lg:pl-[272px]">
        <PortalShellHeader
          logoHref="/admin/dashboard"
          showLogo={false}
          showMenuButton={false}
          leading={
            <div className="portal-header-context min-w-0">
              <nav className="portal-header-page-nav portal-header-page-nav--leading" aria-label="Contexte de page">
                {navItems
                  .filter((item) => pathname.startsWith(item.href))
                  .map((item, idx, arr) => (
                    <div key={item.href} className="flex items-center gap-2">
                      {idx > 0 && <ChevronRight className="h-3.5 w-3.5 shrink-0 opacity-60" />}
                      <span
                        className={
                          idx === arr.length - 1
                            ? "portal-header-context-title"
                            : "portal-header-context-crumb"
                        }
                      >
                        {item.name}
                      </span>
                    </div>
                  ))}
              </nav>
              <p className="portal-header-context-subtitle">Administration</p>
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

        <AdminMobileNav
          items={navItems}
          sections={navSections}
          openSections={openSections}
          onToggleSection={toggleSection}
        />

        <main
          className="portal-connected-cards-scope portal-page-padding relative flex-1"
          id="admin-panel-main"
        >
          <div className="portal-content-shell relative z-10">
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

      {!pathname.startsWith("/admin/agent") && <AICompanion portal="admin" />}
    </div>
  )
}
