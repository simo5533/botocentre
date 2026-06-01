"use client"

import { RotateCcw, Search } from "lucide-react"
import { cn } from "@/lib/utils"

interface AdminFilterPanelProps {
  children: React.ReactNode
  onReset?: () => void
  resetLabel?: string
  className?: string
}

/** Panneau filtres glassmorphism — maquette services admin */
export function AdminFilterPanel({
  children,
  onReset,
  resetLabel = "Réinitialiser",
  className,
}: AdminFilterPanelProps) {
  return (
    <div className={cn("admin-glass-filters", className)}>
      <div className="admin-glass-filters-inner space-y-3">{children}</div>
      {onReset && (
        <button type="button" onClick={onReset} className="admin-filter-reset-btn mt-4 w-full">
          <RotateCcw className="h-4 w-4" />
          {resetLabel}
        </button>
      )}
    </div>
  )
}

export function AdminFilterField({
  label,
  children,
  className,
}: {
  label: string
  children: React.ReactNode
  className?: string
}) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <span className="text-xs font-semibold text-slate-600">{label}</span>
      {children}
    </div>
  )
}

export function AdminSearchInput({
  value,
  onChange,
  placeholder = "Rechercher...",
  className,
}: {
  value: string
  onChange: (v: string) => void
  placeholder?: string
  className?: string
}) {
  return (
    <div className={cn("admin-filter-search relative", className)}>
      <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="admin-filter-input w-full pl-10"
      />
    </div>
  )
}
