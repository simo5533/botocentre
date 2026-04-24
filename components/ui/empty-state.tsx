/**
 * Empty State Components
 * 
 * Composants pour afficher des états vides de manière élégante
 */

import { LucideIcon } from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"

interface EmptyStateProps {
  icon?: LucideIcon
  title: string
  description?: string
  action?: {
    label: string
    onClick: () => void
  }
  className?: string
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center p-12 text-center",
        className
      )}
    >
      {Icon && (
        <div className="mb-4 w-16 h-16 rounded-full bg-emerald-100 flex items-center justify-center">
          <Icon className="w-8 h-8 text-emerald-600" />
        </div>
      )}
      <h3 className="text-lg font-semibold text-slate-900 mb-2">{title}</h3>
      {description && (
        <p className="text-sm text-slate-600 max-w-sm mb-6">{description}</p>
      )}
      {action && (
        <Button onClick={action.onClick} variant="default">
          {action.label}
        </Button>
      )}
    </div>
  )
}

/**
 * Empty State pour les listes
 */
export function EmptyListState({
  title = "Aucun élément",
  description = "Il n'y a rien à afficher pour le moment.",
  action,
}: {
  title?: string
  description?: string
  action?: EmptyStateProps["action"]
}) {
  return (
    <EmptyState
      title={title}
      description={description}
      action={action}
      className="py-16"
    />
  )
}

/**
 * Empty State pour les erreurs de chargement
 */
export function EmptyErrorState({
  title = "Erreur de chargement",
  description = "Impossible de charger les données. Veuillez réessayer.",
  onRetry,
}: {
  title?: string
  description?: string
  onRetry?: () => void
}) {
  return (
    <EmptyState
      title={title}
      description={description}
      action={
        onRetry
          ? {
              label: "Réessayer",
              onClick: onRetry,
            }
          : undefined
      }
      className="py-16"
    />
  )
}

