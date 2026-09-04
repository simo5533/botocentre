"use client"

import { Bell, ChevronDown, LogOut, Search } from "lucide-react"
import { useRouter } from "next/navigation"
import { Button } from "@/frontend/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/frontend/components/ui/dropdown-menu"
import { Settings as ParametresIcon } from "lucide-react"

type AdminNotif = {
  id: number
  title: string
  message: string | null
  readAt: string | null
}

type AdminHeaderToolbarProps = {
  adminInitials: string
  admin?: { firstName: string; lastName: string; email: string } | null
  notifOpen: boolean
  onNotifOpenChange: (open: boolean) => void
  notifications: AdminNotif[]
  unreadCount: number
  notifLoading: boolean
  notifError: string | null
  onMarkAllRead: () => void
  onOpenNotification: (n: AdminNotif) => void
  onLogout: () => void
  onOpenCommand: () => void
}

export function AdminHeaderToolbar({
  adminInitials,
  admin,
  notifOpen,
  onNotifOpenChange,
  notifications,
  unreadCount,
  notifLoading,
  notifError,
  onMarkAllRead,
  onOpenNotification,
  onLogout,
  onOpenCommand,
}: AdminHeaderToolbarProps) {
  const router = useRouter()

  return (
    <>
      <Button
        variant="ghost"
        size="icon"
        onClick={onOpenCommand}
        className="portal-header-action-btn inline-flex"
        aria-label="Rechercher"
      >
        <Search className="h-5 w-5" strokeWidth={2} />
      </Button>

      <DropdownMenu open={notifOpen} onOpenChange={onNotifOpenChange}>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" className="portal-header-action-btn" aria-label="Notifications">
            <Bell className="h-5 w-5" strokeWidth={2} />
            {unreadCount > 0 && (
              <span className="absolute right-0.5 top-0.5 flex h-[17px] min-w-[17px] items-center justify-center rounded-full bg-red-500 px-0.5 text-[10px] font-bold leading-none text-white">
                {unreadCount > 99 ? "99+" : unreadCount}
              </span>
            )}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="end"
          sideOffset={8}
          className="w-[min(calc(100vw-1.5rem),20rem)] max-h-[min(70vh,24rem)] overflow-hidden border-[var(--bs-border)] bg-[var(--bs-surface)] p-0 shadow-[var(--bs-shadow-modal)]"
        >
          <div className="sticky top-0 z-10 flex items-center justify-between gap-2 border-b border-[var(--bs-border)] bg-[var(--bs-nav-bg)] px-3 py-2.5">
            <span className="font-medium text-slate-900">Notifications</span>
            {unreadCount > 0 && (
              <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={onMarkAllRead}>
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
                  onClick={() => onOpenNotification(n)}
                  className={`w-full border-b border-slate-100 px-3 py-2.5 text-left text-sm last:border-0 hover:bg-slate-50 ${
                    !n.readAt ? "bg-blue-50/50" : ""
                  }`}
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
            className="portal-header-profile-trigger flex items-center gap-1 rounded-full py-0.5 pl-0.5 pr-1 transition-colors hover:bg-blue-50/80"
            aria-label="Menu profil"
          >
            <div className="admin-avatar-ring h-9 w-9 text-[11px]">{adminInitials.slice(0, 2)}</div>
            <ChevronDown className="h-4 w-4 shrink-0 text-[#0B3A67]/70" strokeWidth={2.25} />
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
          <DropdownMenuItem onClick={onLogout} className="text-red-600 focus:text-red-600">
            <LogOut className="mr-2 h-4 w-4" />
            Déconnexion
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  )
}
