"use client"

import { CATEGORY_COLORS, type OrientationCategory } from "@/lib/orientation/constants"
import { Badge } from "@/frontend/components/ui/badge"

export function OrientationCategoryBadge({ category, label }: { category: string; label: string }) {
  const colors = CATEGORY_COLORS[category as OrientationCategory] ?? "bg-slate-100 text-slate-800 border-slate-200"
  return (
    <Badge variant="outline" className={`${colors} font-medium`}>
      {label}
    </Badge>
  )
}
