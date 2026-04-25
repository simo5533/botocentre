"use client"

import { useState, useEffect } from "react"
import { motion } from "framer-motion"
import { FileCheck, Loader2, Download } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { SectionHeader } from "@/components/ui/section-header"

type ModuleGrade = {
  moduleName: string
  grades: { gradeIndex: number; value: number }[]
  average: number
}

export function GradesSection() {
  const [modules, setModules] = useState<ModuleGrade[]>([])
  const [overallAverage, setOverallAverage] = useState<number | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [pdfLoading, setPdfLoading] = useState(false)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError(null)
    fetch("/api/student/grades", { credentials: "include" })
      .then((res) => {
        if (!res.ok) throw new Error("Erreur chargement")
        return res.json()
      })
      .then((data) => {
        if (!cancelled && data.success && data.data) {
          const raw = Array.isArray(data.data.modules) ? data.data.modules : []
          setModules(
            raw.map((m: Record<string, unknown>) => ({
              moduleName: m.moduleName ?? "",
              grades: Array.isArray(m.grades)
                ? m.grades
                : [...(Array.isArray(m.semester1) ? m.semester1 : []), ...(Array.isArray(m.semester2) ? m.semester2 : [])].sort(
                    (a: { gradeIndex: number }, b: { gradeIndex: number }) => a.gradeIndex - b.gradeIndex
                  ),
              average: typeof m.average === "number" ? m.average : 0,
            }))
          )
          setOverallAverage(data.data.overallAverage ?? null)
        }
      })
      .catch((e) => {
        if (!cancelled) setError(e.message || "Impossible de charger les notes.")
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => { cancelled = true }
  }, [])

  const handleDownloadPdf = () => {
    setPdfLoading(true)
    fetch("/api/student/bulletin/pdf", { credentials: "include" })
      .then((r) => {
        if (!r.ok) throw new Error("Erreur")
        return r.blob()
      })
      .then((blob) => {
        const url = URL.createObjectURL(blob)
        const a = document.createElement("a")
        a.href = url
        a.download = `bulletin-${new Date().toISOString().slice(0, 10)}.pdf`
        a.click()
        URL.revokeObjectURL(url)
      })
      .catch(() => setError("Impossible de télécharger le bulletin."))
      .finally(() => setPdfLoading(false))
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="space-y-6"
    >
      <SectionHeader
        icon={FileCheck}
        title="Mes notes"
        description="Relevé des notes validées par l'administration (bulletin). Les notes s'affichent après validation par l'admin."
      />

      {loading ? (
        <Card>
          <CardContent className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-slate-400" />
          </CardContent>
        </Card>
      ) : error ? (
        <Card>
          <CardContent className="py-6 text-center text-red-600">{error}</CardContent>
        </Card>
      ) : modules.length === 0 ? (
        <Card>
          <CardContent className="py-8 text-center text-slate-500">
            <FileCheck className="w-12 h-12 mx-auto mb-3 text-slate-300" />
            <p className="font-medium">Aucune note affichée pour le moment.</p>
            <p className="text-sm mt-1">Les notes validées par l&apos;administration apparaîtront ici.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {overallAverage != null && (
            <Card className="border-blue-200 bg-blue-50/30">
              <CardContent className="pt-4 pb-4">
                <p className="text-sm text-slate-600">Moyenne générale</p>
                <p className="text-2xl font-bold text-slate-900">{overallAverage.toFixed(2)} / 20</p>
              </CardContent>
            </Card>
          )}
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" size="sm" onClick={handleDownloadPdf} disabled={pdfLoading || modules.length === 0}>
              {pdfLoading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Download className="h-4 w-4 mr-2" />}
              {pdfLoading ? "Génération…" : "Télécharger le bulletin (PDF)"}
            </Button>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {(modules ?? []).map((mod) => {
              const grades = mod.grades ?? []
              return (
                <Card key={mod.moduleName}>
                  <CardContent className="pt-4 pb-4">
                    <p className="font-semibold text-slate-900">{mod.moduleName}</p>
                    <p className="text-sm text-slate-500 mt-1">
                      {grades.map((g) => g.value).join(" · ")}
                      {grades.length > 0 && (
                        <span className="ml-2 font-medium text-slate-700">→ Moy. {mod.average.toFixed(2)} / 20</span>
                      )}
                    </p>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        </div>
      )}
    </motion.div>
  )
}
