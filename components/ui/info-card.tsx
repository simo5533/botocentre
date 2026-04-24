/**
 * Composant réutilisable pour les cartes d'information
 * Style cohérent avec le Dashboard
 */
import { motion } from "framer-motion"
import { Card, CardContent } from "@/components/ui/card"
import { cn } from "@/lib/utils"

interface InfoCardProps {
  title: string
  description?: string
  icon?: React.ReactNode
  action?: React.ReactNode
  children?: React.ReactNode
  className?: string
  onClick?: () => void
}

export function InfoCard({
  title,
  description,
  icon,
  action,
  children,
  className,
  onClick,
}: InfoCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -2 }}
      transition={{ duration: 0.2 }}
    >
      <Card 
        className={cn("h-full cursor-pointer", className)}
        onClick={onClick}
      >
        <CardContent className="p-6">
          <div className="flex items-start justify-between gap-4 mb-4">
            <div className="flex-1 min-w-0">
              <h3 className="text-lg font-semibold text-slate-900 mb-1">
                {title}
              </h3>
              {description && (
                <p className="text-sm text-slate-600">
                  {description}
                </p>
              )}
            </div>
            {icon && (
              <div className="w-10 h-10 rounded-xl bg-emerald-100 flex items-center justify-center flex-shrink-0">
                {icon}
              </div>
            )}
          </div>
          {children}
          {action && (
            <div className="mt-4 pt-4 border-t border-emerald-100">
              {action}
            </div>
          )}
        </CardContent>
      </Card>
    </motion.div>
  )
}

