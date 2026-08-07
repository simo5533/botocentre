"use client"

import * as React from "react"
import { ChevronDown } from "lucide-react"
import { cn } from "@/lib/utils"

type CardCollapseContextValue = {
  open: boolean
  toggle: () => void
  enabled: boolean
}

const CardCollapseContext = React.createContext<CardCollapseContextValue | null>(null)

function useCardCollapse() {
  return React.useContext(CardCollapseContext)
}

function shouldAutoCollapse(className?: string, collapsible?: boolean): boolean {
  if (collapsible === false) return false
  if (collapsible === true) return true
  if (!className) return true
  const excluded = [
    "bs-glass",
    "portal-card-split-layout",
    "portal-student-primary-banner",
    "portal-feather-card-no-feather",
    "portal-card-fixed",
    "no-collapse",
  ]
  return !excluded.some((token) => className.includes(token))
}

type CardProps = React.ComponentProps<"div"> & {
  /** Repli / dépli par flèche (défaut : activé, sauf login / CTA). */
  collapsible?: boolean
  /** État initial si collapsible (défaut ouvert). */
  defaultOpen?: boolean
}

function Card({
  className,
  collapsible,
  defaultOpen = true,
  children,
  ...props
}: CardProps) {
  const enabled = shouldAutoCollapse(className, collapsible)
  const [open, setOpen] = React.useState(defaultOpen)

  const toggle = React.useCallback(() => {
    setOpen((prev) => !prev)
  }, [])

  const ctx = React.useMemo(
    () => ({ open, toggle, enabled }),
    [open, toggle, enabled],
  )

  return (
    <CardCollapseContext.Provider value={ctx}>
      <div
        data-slot="card"
        data-collapsible={enabled ? "true" : "false"}
        data-collapsed={enabled && !open ? "true" : "false"}
        className={cn(
          "bg-[var(--bs-surface)] text-[var(--bs-text)] flex flex-col gap-4 sm:gap-5 rounded-[14px] border border-[var(--bs-border)] p-4 sm:p-5 shadow-[var(--bs-shadow-card)]",
          enabled && "portal-card-collapsible",
          enabled && !open && "portal-card-collapsible--closed gap-0 sm:gap-0",
          className,
        )}
        {...props}
      >
        {children}
      </div>
    </CardCollapseContext.Provider>
  )
}

function CardHeader({ className, children, onClick, ...props }: React.ComponentProps<"div">) {
  const ctx = useCardCollapse()
  const enabled = Boolean(ctx?.enabled)

  if (!enabled || !ctx) {
    return (
      <div
        data-slot="card-header"
        className={cn(
          "@container/card-header grid auto-rows-min grid-rows-[auto_auto] items-start gap-2 px-5 has-data-[slot=card-action]:grid-cols-[1fr_auto] [.border-b]:pb-5",
          className,
        )}
        onClick={onClick}
        {...props}
      >
        {children}
      </div>
    )
  }

  return (
    <div
      data-slot="card-header"
      className={cn(
        "@container/card-header relative grid auto-rows-min grid-rows-[auto_auto] items-start gap-2 px-5 pr-12 has-data-[slot=card-action]:grid-cols-[1fr_auto] [.border-b]:pb-5",
        "portal-card-collapse-header cursor-pointer select-none rounded-[10px]",
        className,
      )}
      role="button"
      tabIndex={0}
      aria-expanded={ctx.open}
      aria-label={ctx.open ? "Replier la section" : "Déplier la section"}
      onClick={(e) => {
        const target = e.target as HTMLElement
        if (target.closest("a, button, input, select, textarea, [role='button']:not([data-slot='card-header'])")) {
          onClick?.(e)
          return
        }
        ctx.toggle()
        onClick?.(e)
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault()
          ctx.toggle()
        }
      }}
      {...props}
    >
      {children}
      <span className="portal-card-collapse-chevron" aria-hidden>
        <ChevronDown
          className={cn(
            "h-4 w-4 transition-transform duration-200",
            ctx.open ? "rotate-180" : "rotate-0",
          )}
        />
      </span>
    </div>
  )
}

function CardTitle({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-title"
      className={cn("leading-none text-[15px] sm:text-base font-semibold text-[var(--bs-text)]", className)}
      {...props}
    />
  )
}

function CardDescription({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-description"
      className={cn("text-[var(--bs-text-muted)] text-sm", className)}
      {...props}
    />
  )
}

function CardAction({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-action"
      className={cn(
        "col-start-2 row-span-2 row-start-1 self-start justify-self-end",
        className,
      )}
      {...props}
    />
  )
}

function CardContent({ className, ...props }: React.ComponentProps<"div">) {
  const ctx = useCardCollapse()
  if (ctx?.enabled && !ctx.open) return null

  return (
    <div
      data-slot="card-content"
      className={cn("px-5", className)}
      {...props}
    />
  )
}

function CardFooter({ className, ...props }: React.ComponentProps<"div">) {
  const ctx = useCardCollapse()
  if (ctx?.enabled && !ctx.open) return null

  return (
    <div
      data-slot="card-footer"
      className={cn("flex items-center px-5 [.border-t]:pt-5", className)}
      {...props}
    />
  )
}

export {
  Card,
  CardHeader,
  CardFooter,
  CardTitle,
  CardAction,
  CardDescription,
  CardContent,
}
