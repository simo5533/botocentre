"use client"

import { useState, useEffect } from "react"
import { GraduationCap, Loader2, CheckCircle, RotateCcw } from "lucide-react"
import { CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { StudentFeatherCard } from "@/frontend/components/portal/design/StudentFeatherCard"
import { Badge } from "@/components/ui/badge"

interface DecisionData {
  decision: string
  average: number | null
  targetAnnee: string | null
  pendingOrientationChoice: boolean
}

interface ApiResponse {
  success: boolean
  data?: {
    hasDecision: boolean
    schoolYear?: string
    decision?: DecisionData
    assignedOption?: string
  }
}

/**
 * Affiche la décision de fin d'année et l'orientation assignée par le système
 * (selon la note de la matière responsable). Pas de formulaire de choix : l'étudiant
 * voit uniquement l'option qui lui a été assignée.
 */
export function OrientationCard() {
  const [loading, setLoading] = useState(true)
  const [data, setData] = useState<ApiResponse["data"] | null>(null)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    fetch("/api/decisions/me", { credentials: "include" })
      .then((r) => r.json())
      .then((res: ApiResponse) => {
        if (!cancelled && res.success && res.data) setData(res.data)
      })
      .catch(() => { if (!cancelled) setData(null) })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [])

  if (loading) {
    return (
      <StudentFeatherCard tone="violet">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <GraduationCap className="h-5 w-5" />
            Ma décision
          </CardTitle>
        </CardHeader>
        <CardContent className="flex items-center gap-2 text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" />
          Chargement…
        </CardContent>
      </StudentFeatherCard>
    )
  }

  if (!data?.hasDecision || !data.decision) {
    return null
  }

  const { decision, average, targetAnnee, pendingOrientationChoice } = data.decision
  const assignedOption = data.assignedOption ?? targetAnnee

  return (
    <StudentFeatherCard tone="violet">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <GraduationCap className="h-5 w-5" />
          Ma décision de fin d&apos;année
        </CardTitle>
        <CardDescription>
          Décision et orientation assignée selon vos notes (matière responsable par filière).
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex items-center gap-2">
          {decision === "PASSAGE" ? (
            <Badge variant="default" className="bg-blue-600">
              <CheckCircle className="h-3.5 w-5 mr-1" />
              Passage
            </Badge>
          ) : (
            <Badge variant="secondary">
              <RotateCcw className="h-3.5 w-5 mr-1" />
              Redoublement
            </Badge>
          )}
          {average != null && (
            <span className="text-sm text-muted-foreground">
              Moyenne : {average.toFixed(2)}/20
            </span>
          )}
        </div>
        {decision === "PASSAGE" && assignedOption && (
          <div className="rounded-lg border bg-muted/50 p-3">
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1">
              Votre orientation
            </p>
            <p className="font-medium text-slate-800">
              {assignedOption}
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              Option assignée par le système selon vos notes (matière responsable de la filière).
            </p>
          </div>
        )}
        {decision === "PASSAGE" && pendingOrientationChoice && !assignedOption && (
          <p className="text-sm text-muted-foreground">
            Orientation en cours de calcul.
          </p>
        )}
      </CardContent>
    </StudentFeatherCard>
  )
}
