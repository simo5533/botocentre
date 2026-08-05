/**
 * Admin – Bulletin : notes par classe, validation pour affichage élève/parent
 */

"use client"

import { useState, useEffect, useMemo } from "react"
import Link from "next/link"
import { GraduationCap, Loader2, CheckCircle, Download, RefreshCw, X, FileSpreadsheet, Upload } from "lucide-react"
import { Button } from "@/frontend/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/frontend/components/ui/card"
import { Badge } from "@/frontend/components/ui/badge"
import { Label } from "@/frontend/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/frontend/components/ui/select"
import { TOUTES_ANNEES, NIVEAUX, ANNEE_PAR_NIVEAU, getNiveauForAnnee, type Niveau } from "@/lib/school-levels"
import { PageHeader, DesktopOnlyTableNotice } from "@/frontend/components/admin-ui"

const ANNEES = TOUTES_ANNEES
const FILTER_NONE = "__aucun__"

type FlashMessage = { type: "error" | "success"; text: string }

function toUserMessage(value: unknown, fallback: string): string {
  if (typeof value === "string" && value.trim()) return value.trim()
  if (typeof value === "number" && !Number.isNaN(value)) return String(value)
  if (value === true) return fallback
  return fallback
}

function parseApiErrorBody(body: unknown, fallback: string): string {
  if (body && typeof body === "object") {
    const record = body as Record<string, unknown>
    const fromMessage = toUserMessage(record.message, "")
    if (fromMessage && record.message !== true) return fromMessage
    const fromError = toUserMessage(record.error, "")
    if (fromError && record.error !== true) return fromError
  }
  return fallback
}

function classNiveau(classe: { filiere?: string; annee?: string | null }): Niveau | null {
  if (classe.filiere && (NIVEAUX as readonly string[]).includes(classe.filiere)) {
    return classe.filiere as Niveau
  }
  return classe.annee ? getNiveauForAnnee(classe.annee) : null
}

interface ClasseOption {
  id: number
  name: string
  annee?: string | null
  filiere?: string
}

interface BulletinStudent {
  id: number
  firstName: string
  lastName: string
  gradesByModule: Record<string, { grades: { gradeIndex: number; value: number }[]; validatedAt: string | null; average?: number }>
  averageS1?: number | null
  averageS2?: number | null
  averageGlobal?: number | null
  isFinAnnee?: boolean
}

export default function AdminBulletinPage() {
  const [classes, setClasses] = useState<ClasseOption[]>([])
  const [classId, setClassId] = useState<string>("")
  const [semester, setSemester] = useState<1 | 2 | "all">(1)
  const [classInfo, setClassInfo] = useState<{ id: number; name: string; annee?: string | null } | null>(null)
  const [students, setStudents] = useState<BulletinStudent[]>([])
  const [moduleNames, setModuleNames] = useState<string[]>([])
  const [loading, setLoading] = useState(false)
  const [validating, setValidating] = useState(false)
  const [validatingAnnee, setValidatingAnnee] = useState<string | null>(null)
  const [pdfMessage, setPdfMessage] = useState<FlashMessage | null>(null)
  const [bulletinMessage, setBulletinMessage] = useState<FlashMessage | null>(null)
  const [pdfLoading, setPdfLoading] = useState(false)
  const [pdfExtractLoading, setPdfExtractLoading] = useState(false)
  const [pdfExtractFile, setPdfExtractFile] = useState<File | null>(null)
  const [bulletinNiveau, setBulletinNiveau] = useState<Niveau | null>(null)
  const [bulletinAnnee, setBulletinAnnee] = useState<string | null>(null)
  const [extractConfig, setExtractConfig] = useState<{
    ready: boolean
    pdfCoConfigured: boolean
    openAiConfigured: boolean
    pdfCoValid: boolean
    pdfCoMessage: string
  } | null>(null)

  const filteredBulletinClasses = useMemo(() => {
    if (!bulletinNiveau || !bulletinAnnee) return []
    return classes.filter((c) => classNiveau(c) === bulletinNiveau && c.annee === bulletinAnnee)
  }, [classes, bulletinNiveau, bulletinAnnee])

  useEffect(() => {
    if (!bulletinNiveau || !bulletinAnnee) {
      if (classId) setClassId("")
      return
    }
    if (classId && !filteredBulletinClasses.some((c) => String(c.id) === classId)) {
      setClassId("")
    }
  }, [bulletinNiveau, bulletinAnnee, classId, filteredBulletinClasses])

  useEffect(() => {
    fetch("/api/admin/classes", { credentials: "include" })
      .then((r) => r.json())
      .then((d) => {
        if (d.success && Array.isArray(d.data)) {
          setClasses(
            d.data.map((c: { id: number; name: string; annee?: string | null; filiere?: string }) => ({
              id: c.id,
              name: c.name,
              annee: c.annee ?? null,
              filiere: c.filiere,
            }))
          )
        } else setClasses([])
      })
      .catch(() => setClasses([]))
  }, [])

  const refreshPeriodFromConfig = () => {
    fetch("/api/admin/config", { credentials: "include" })
      .then((r) => r.json())
      .then((d) => {
        if (d.success && d.data?.currentPeriod) {
          const p = d.data.currentPeriod
          setSemester(p === "2" ? 2 : p === "fin_annee" ? "all" : 1)
        }
      })
      .catch(() => {})
  }

  useEffect(() => {
    refreshPeriodFromConfig()
  }, [])

  useEffect(() => {
    fetch("/api/admin/bulletin/extract-pdf", { credentials: "include" })
      .then((r) => r.json())
      .then((d) => {
        if (d.success && d.data) {
          setExtractConfig({
            ready: Boolean(d.data.ready),
            pdfCoConfigured: Boolean(d.data.pdfCoConfigured),
            openAiConfigured: Boolean(d.data.openAiConfigured),
            pdfCoValid: Boolean(d.data.pdfCoValid),
            pdfCoMessage: String(d.data.pdfCoMessage ?? ""),
          })
        }
      })
      .catch(() => {})
  }, [])

  useEffect(() => {
    if (!classId) {
      setClassInfo(null)
      setStudents([])
      setModuleNames([])
      return
    }
    setLoading(true)
    setBulletinMessage(null)
    fetch(`/api/admin/bulletin?classId=${classId}&semester=${semester === "all" ? "all" : semester}`, { credentials: "include" })
      .then((r) => r.json())
      .then((d) => {
        if (d.success && d.data) {
          setClassInfo(d.data.class ?? null)
          setStudents(d.data.students ?? [])
          setModuleNames(d.data.moduleNames ?? [])
        } else {
          setClassInfo(null)
          setStudents([])
          setModuleNames([])
        }
      })
      .catch(() => {
        setClassInfo(null)
        setStudents([])
        setModuleNames([])
        setBulletinMessage({ type: "error", text: "Erreur lors du chargement du bulletin." })
      })
      .finally(() => setLoading(false))
  }, [classId, semester])

  const handleValidate = () => {
    if (!classId) return
    setValidating(true)
    setBulletinMessage(null)
    fetch("/api/admin/bulletin/validate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ classId: Number(classId), semester }),
    })
    .then((r) => r.json())
    .then((d) => {
      if (d.success) {
        setBulletinMessage({
          type: "success",
          text: `Bulletin semestre ${semester} : ${d.data?.updated ?? 0} note(s) validée(s). Elles sont maintenant visibles pour les élèves et parents.`,
        })
        if (classId) {
          return fetch(`/api/admin/bulletin?classId=${classId}&semester=${semester}`, { credentials: "include" }).then((r) => r.json())
        }
      } else {
        setBulletinMessage({ type: "error", text: parseApiErrorBody(d, "Erreur lors de la validation.") })
      }
    })
      .then((refetch) => {
        if (refetch?.success && refetch?.data) {
          setStudents(refetch.data.students ?? [])
        }
      })
      .catch(() => setBulletinMessage({ type: "error", text: "Erreur réseau." }))
      .finally(() => setValidating(false))
  }

  const handleValidateByAnnee = (annee: string) => {
    setValidatingAnnee(annee)
    setBulletinMessage(null)
    fetch("/api/admin/bulletin/validate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ annee, ...(semester !== "all" && { semester }) }),
    })
      .then((r) => r.json())
      .then((d) => {
        if (d.success) {
          const text = toUserMessage(
            d.data?.message,
            `${d.data?.updated ?? 0} note(s) validée(s) pour ${annee}.`,
          )
          setBulletinMessage({ type: "success", text })
          if (classId) {
            return fetch(`/api/admin/bulletin?classId=${classId}`, { credentials: "include" }).then((r) => r.json())
          }
        } else {
          setBulletinMessage({ type: "error", text: parseApiErrorBody(d, "Erreur lors de la validation.") })
        }
      })
      .then((refetch) => {
        if (refetch?.success && refetch?.data) {
          setStudents(refetch.data.students ?? [])
        }
      })
      .catch(() => setBulletinMessage({ type: "error", text: "Erreur réseau." }))
      .finally(() => setValidatingAnnee(null))
  }

  const anyValidated = students.some((s) =>
    Object.values(s.gradesByModule).some((m) => m.validatedAt != null)
  )
  const anyGrades = students.some((s) => Object.keys(s.gradesByModule).length > 0)

  const resetBulletinFilters = () => {
    setBulletinNiveau(null)
    setBulletinAnnee(null)
    setClassId("")
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Bulletin"
        subtitle="Consultez les notes par classe et validez-les pour les rendre visibles aux élèves et parents."
      />
      <details className="rounded-2xl border border-slate-200 bg-white/80 p-4 text-sm text-slate-700 shadow-sm">
          <summary className="cursor-pointer font-medium">Comment ça marche (semestre 1, semestre 2, bulletin)</summary>
          <ul className="mt-2 list-inside list-disc space-y-1">
            <li><strong>Semestre 1 (S1)</strong> et <strong>Semestre 2 (S2)</strong> : chaque note en base est rattachée à S1 ou S2.</li>
            <li>La <strong>période affichée</strong> ici vient des <strong>Paramètres</strong> (Admin → Paramètres → Période courante : Semestre 1, Semestre 2 ou Fin d&apos;année).</li>
            <li><strong>Bulletin S1</strong> : vous affichez et validez les notes du semestre 1 ; une fois validées, les élèves les voient dans Mes notes.</li>
            <li><strong>Bulletin S2</strong> : idem pour le semestre 2. Le bulletin S1 reste enregistré.</li>
            <li><strong>Fin d&apos;année</strong> : affichage de la note globale (S1 + S2) ; la validation se fait par semestre (S1 ou S2).</li>
          </ul>
        </details>

      <Card className="admin-data-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <FileSpreadsheet className="w-5 h-5" />
            Importer un bulletin scanné (PDF → Excel)
          </CardTitle>
          <CardDescription>
            Téléversez un bulletin papier scanné en PDF. L&apos;OCR (pdf.co) et l&apos;IA extraient les infos élève et le tableau des notes, puis génèrent un fichier Excel (.xlsx) à télécharger. Cela n&apos;importe pas automatiquement les notes dans le portail.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {extractConfig?.ready === false && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950">
              <p className="font-medium">Configuration serveur requise (PDF.co + OpenAI)</p>
              {!extractConfig.pdfCoConfigured && (
                <p className="mt-1 text-amber-900">PDF_CO_API_KEY manquante côté serveur.</p>
              )}
              {!extractConfig.openAiConfigured && (
                <p className="mt-1 text-amber-900">OPENAI_API_KEY manquante côté serveur.</p>
              )}
              <ol className="mt-2 list-decimal list-inside space-y-1 text-amber-900">
                <li>
                  <strong>Production (Vercel)</strong> :{" "}
                  <a
                    href="https://vercel.com/dashboard"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline underline-offset-2"
                  >
                    vercel.com
                  </a>{" "}
                  → projet → Settings → Environment Variables
                </li>
                <li>Ajoutez <code className="text-xs">PDF_CO_API_KEY</code> et <code className="text-xs">OPENAI_API_KEY</code> (sans guillemets)</li>
                <li>Clé PDF.co :{" "}
                  <a
                    href="https://app.pdf.co/account"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline underline-offset-2"
                  >
                    app.pdf.co/account
                  </a>
                </li>
                <li><strong>Redeploy</strong> obligatoire après ajout des variables</li>
                <li>
                  <strong>Local</strong> : fichier <code className="text-xs">.env.local</code> à la racine, puis redémarrer <code className="text-xs">npm run dev</code>
                </li>
              </ol>
            </div>
          )}
          {extractConfig?.ready && !extractConfig.pdfCoValid && extractConfig.pdfCoMessage && (
            <p className="text-sm text-slate-600">
              Note : {extractConfig.pdfCoMessage} Vous pouvez quand même tenter l&apos;import.
            </p>
          )}
          {pdfMessage && (
            <p className={`text-sm ${pdfMessage.type === "error" ? "text-red-600" : "text-blue-600"}`}>
              {pdfMessage.text}
            </p>
          )}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="flex-1 space-y-2">
              <Label htmlFor="bulletin-pdf-extract">Fichier PDF</Label>
              <input
                id="bulletin-pdf-extract"
                type="file"
                accept="application/pdf,.pdf"
                className="block w-full text-sm text-slate-600 file:mr-3 file:rounded-md file:border file:border-slate-200 file:bg-white file:px-3 file:py-2 file:text-sm file:font-medium hover:file:bg-slate-50"
                onChange={(e) => setPdfExtractFile(e.target.files?.[0] ?? null)}
              />
            </div>
            <Button
              type="button"
              className="w-full sm:w-auto gap-2"
              disabled={!pdfExtractFile || pdfExtractLoading || extractConfig?.ready === false}
              onClick={async () => {
                if (!pdfExtractFile) return
                setPdfExtractLoading(true)
                setPdfMessage(null)
                try {
                  const form = new FormData()
                  form.append("file", pdfExtractFile)
                  const res = await fetch("/api/admin/bulletin/extract-pdf", {
                    method: "POST",
                    credentials: "include",
                    body: form,
                  })
                  const contentType = res.headers.get("content-type") ?? ""
                  if (!res.ok || contentType.includes("application/json")) {
                    const err = await res.json().catch(() => null)
                    throw new Error(parseApiErrorBody(err, `Extraction impossible (${res.status}).`))
                  }
                  const blob = await res.blob()
                  if (blob.size === 0) {
                    throw new Error("Le fichier Excel généré est vide.")
                  }
                  const url = URL.createObjectURL(blob)
                  const a = document.createElement("a")
                  a.href = url
                  a.download = `${pdfExtractFile.name.replace(/\.pdf$/i, "")}_extrait.xlsx`
                  a.click()
                  URL.revokeObjectURL(url)
                  setPdfMessage({ type: "success", text: "Bulletin extrait : fichier Excel téléchargé." })
                } catch (e) {
                  setPdfMessage({
                    type: "error",
                    text: e instanceof Error ? e.message : "Erreur lors de l'extraction PDF.",
                  })
                } finally {
                  setPdfExtractLoading(false)
                }
              }}
            >
              {pdfExtractLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Upload className="w-4 h-4" />
              )}
              {pdfExtractLoading ? "Extraction en cours…" : "Extraire en Excel"}
            </Button>
          </div>
          <p className="text-xs text-slate-500">
            Nécessite PDF_CO_API_KEY et OPENAI_API_KEY côté serveur (.env.local en local, variables Vercel en production). Durée typique : 30 s à 2 min selon le scan.
          </p>
        </CardContent>
      </Card>

      <details className="rounded-lg border border-slate-200 bg-white shadow-sm">
        <summary className="cursor-pointer list-none px-4 py-3 text-sm font-medium text-slate-800 [&::-webkit-details-marker]:hidden flex items-center gap-2">
          <CheckCircle className="w-4 h-4 shrink-0 text-slate-600" />
          Validation groupée par année (avancé — déplier)
        </summary>
        <div className="border-t border-slate-100 px-4 pb-4 pt-2">
          <p className="text-xs text-slate-500 mb-3">
            Valide les notes pour <strong>toutes les sections</strong> d&apos;une même année scolaire. Réservé aux cas d&apos;usage en masse ; le bulletin détaillé reste filtré ci-dessous.
          </p>
          <div className="flex flex-wrap gap-2">
            {ANNEES.map((annee) => (
              <Button
                key={annee}
                type="button"
                variant="outline"
                size="sm"
                onClick={() => handleValidateByAnnee(annee)}
                disabled={validatingAnnee !== null}
                className="gap-2"
              >
                {validatingAnnee === annee ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle className="w-4 h-4" />}
                {validatingAnnee === annee ? "Validation…" : annee}
              </Button>
            ))}
          </div>
        </div>
      </details>

      <Card className="mb-6">
        <CardContent className="p-4">
          <p className="text-sm font-medium text-slate-900 mb-3">Filtres</p>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4 lg:items-end">
            <div className="space-y-2">
              <Label htmlFor="bull-filtre-niveau">Niveau</Label>
              <Select
                value={bulletinNiveau ?? FILTER_NONE}
                onValueChange={(v) => {
                  if (v === FILTER_NONE) {
                    resetBulletinFilters()
                    return
                  }
                  setBulletinNiveau(v as Niveau)
                  setBulletinAnnee(null)
                  setClassId("")
                }}
              >
                <SelectTrigger id="bull-filtre-niveau" className="w-full">
                  <SelectValue placeholder="Choisir un niveau" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={FILTER_NONE}>Choisir un niveau</SelectItem>
                  {NIVEAUX.map((n) => (
                    <SelectItem key={n} value={n}>
                      {n}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="bull-filtre-annee">Année (classe)</Label>
              <Select
                value={bulletinAnnee ?? FILTER_NONE}
                disabled={!bulletinNiveau}
                onValueChange={(v) => {
                  if (v === FILTER_NONE) {
                    setBulletinAnnee(null)
                    setClassId("")
                    return
                  }
                  setBulletinAnnee(v)
                  setClassId("")
                }}
              >
                <SelectTrigger id="bull-filtre-annee" className="w-full">
                  <SelectValue placeholder="Choisir une année" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={FILTER_NONE}>Choisir une année</SelectItem>
                  {(bulletinNiveau ? ANNEE_PAR_NIVEAU[bulletinNiveau] : []).map((a) => (
                    <SelectItem key={a} value={a}>
                      {a}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="bull-filtre-section">Section (classe)</Label>
              <Select
                value={classId || FILTER_NONE}
                disabled={!bulletinNiveau || !bulletinAnnee}
                onValueChange={(v) => setClassId(v === FILTER_NONE ? "" : v)}
              >
                <SelectTrigger id="bull-filtre-section" className="w-full">
                  <SelectValue placeholder="Choisir une section" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={FILTER_NONE}>
                    {filteredBulletinClasses.length === 0 ? "Aucune section" : "Choisir une section"}
                  </SelectItem>
                  {filteredBulletinClasses.map((c) => (
                    <SelectItem key={c.id} value={String(c.id)}>
                      {c.name}
                      {c.annee ? ` · ${c.annee}` : ""}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Button type="button" variant="outline" className="w-full lg:w-auto shrink-0" onClick={resetBulletinFilters}>
              <X className="w-4 h-4 mr-2" />
              Réinitialiser
            </Button>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-2 rounded-md border border-slate-100 bg-slate-50/80 px-3 py-2 text-sm">
            <span className="font-medium text-slate-600">Période affichée :</span>
            <span className="font-medium text-slate-800">
              {semester === "all" ? "Fin d'année (note globale)" : `Semestre ${semester}`}
            </span>
            <span className="text-xs text-slate-500">(Paramètres)</span>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-8 px-2"
              onClick={refreshPeriodFromConfig}
              title="Actualiser la période depuis Paramètres"
            >
              <RefreshCw className="w-4 h-4" />
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <GraduationCap className="w-5 h-5" />
            Notes par classe
          </CardTitle>
          <CardDescription>
            La période affichée (Semestre 1, Semestre 2 ou Fin d&apos;année) vient des <strong>Paramètres</strong>. Utilisez le formulaire <strong>Filtres</strong> ci-dessus pour choisir la section, puis consultez ou validez le bulletin ici.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {bulletinMessage && (
            <p className={`text-sm mb-4 ${bulletinMessage.type === "error" ? "text-red-600" : "text-blue-600"}`}>
              {bulletinMessage.text}
            </p>
          )}

          {loading ? (
            <p className="text-slate-500 py-6 flex items-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin" />
              Chargement…
            </p>
          ) : !bulletinNiveau || !bulletinAnnee ? (
            <p className="text-slate-500 py-6 rounded-lg border border-dashed border-slate-200 bg-slate-50/80 px-4">
              Aucune donnée affichée : choisissez d&apos;abord un <strong>niveau</strong> et une <strong>année</strong>, puis une <strong>section</strong>. Le bulletin n&apos;est chargé qu&apos;après le choix de la section.
            </p>
          ) : !classId ? (
            filteredBulletinClasses.length === 0 ? (
              <p className="text-slate-500 py-6 rounded-lg border border-dashed border-slate-200 bg-slate-50/80 px-4">
                Aucune section pour ce niveau et cette année.{" "}
                <Link href="/admin/classes" className="font-medium text-blue-700 underline underline-offset-2 hover:text-blue-900">
                  Créez ou mettez à jour une classe
                </Link>{" "}
                (Admin → Classes) avec la bonne année scolaire, puis revenez ici.
              </p>
            ) : (
              <p className="text-slate-500 py-6">Choisissez une section (classe) pour afficher le bulletin.</p>
            )
          ) : students.length === 0 ? (
            <p className="text-slate-500 py-6">Aucun élève dans cette classe.</p>
          ) : !anyGrades ? (
            <p className="text-slate-500 py-6">Aucune note saisie pour cette classe. Les professeurs doivent d&apos;abord saisir les notes (dashboard professeur).</p>
          ) : (
            <>
              <div className="flex flex-wrap items-center gap-2 mb-4">
                {semester !== "all" && (
                  <Button
                    type="button"
                    onClick={handleValidate}
                    disabled={validating}
                    className="gap-2"
                  >
                    {validating ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle className="w-4 h-4" />}
                    {validating ? "Validation…" : `Valider le bulletin semestre ${semester}`}
                  </Button>
                )}
                {semester === "all" && (
                  <span className="text-sm text-slate-500">En Fin d&apos;année : affichage de la note globale. Validez par semestre (S1 ou S2) pour figer les notes.</span>
                )}
                <Button
                  type="button"
                  variant="outline"
                  disabled={pdfLoading || students.length === 0 || semester === "all"}
                  className="gap-2"
                  onClick={async () => {
                    if (!classId || semester === "all") return
                    setPdfLoading(true)
                    try {
                      const res = await fetch(`/api/admin/bulletin/pdf?classId=${classId}&semester=${semester}`, { credentials: "include" })
                      if (!res.ok) throw new Error("Erreur")
                      const blob = await res.blob()
                      const url = URL.createObjectURL(blob)
                      const a = document.createElement("a")
                      a.href = url
                      a.download = `bulletin-semestre${semester}-${classInfo?.name ?? classId}-${new Date().toISOString().slice(0, 10)}.pdf`.replace(/\s+/g, "-")
                      a.click()
                      URL.revokeObjectURL(url)
                    } finally {
                      setPdfLoading(false)
                    }
                  }}
                >
                  {pdfLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                  {pdfLoading ? "Génération…" : "Télécharger le bulletin (PDF)"}
                </Button>
                {anyValidated && (
                  <Badge variant="secondary">Certaines notes sont déjà validées</Badge>
                )}
              </div>
              <DesktopOnlyTableNotice label="Ce tableau du bulletin" />
              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th className="admin-table-sticky min-w-[140px]">Élève</th>
                      {moduleNames.map((mod) => (
                        <th key={mod} className="border-l border-slate-200 min-w-[100px]">
                          {mod}
                        </th>
                      ))}
                      <th className="border-l border-slate-200 w-24">Moy. gén.</th>
                    </tr>
                  </thead>
                  <tbody>
                    {students.map((s) => {
                      const isFinAnnee = s.isFinAnnee
                      const moduleAvgs = moduleNames
                        .map((mod) => {
                          const data = s.gradesByModule[mod]
                          if (!data) return null
                          if (isFinAnnee && typeof (data as { average?: number }).average === "number")
                            return (data as { average: number }).average
                          if (!data.grades?.length) return null
                          return data.grades.reduce((a, g) => a + g.value, 0) / data.grades.length
                        })
                        .filter((v): v is number => v != null)
                      const overallAvg = isFinAnnee && s.averageGlobal != null
                        ? s.averageGlobal.toFixed(2)
                        : moduleAvgs.length > 0
                          ? (moduleAvgs.reduce((a, b) => a + b, 0) / moduleAvgs.length).toFixed(2)
                          : "–"
                      return (
                      <tr key={s.id} className="border-b border-slate-100 last:border-b-0">
                        <td className="admin-table-sticky border-r border-slate-100">
                          {s.firstName} {s.lastName}
                        </td>
                        {moduleNames.map((mod) => {
                          const data = s.gradesByModule[mod]
                          if (!data) {
                            return (
                              <td key={mod} className="p-2 border-l border-slate-100 text-slate-400">
                                –
                              </td>
                            )
                          }
                          const avg = isFinAnnee && typeof (data as { average?: number }).average === "number"
                            ? (data as { average: number }).average
                            : data.grades?.length
                              ? data.grades.reduce((a, g) => a + g.value, 0) / data.grades.length
                              : null
                          const validated = data.validatedAt != null
                          if (avg == null) {
                            return (
                              <td key={mod} className="p-2 border-l border-slate-100 text-slate-400">–</td>
                            )
                          }
                          return (
                            <td key={mod} className="p-2 border-l border-slate-100">
                              <div className="flex flex-col gap-0.5">
                                {!isFinAnnee && (
                                  <span className="text-slate-700">
                                    {data.grades.map((g) => g.value).join(" · ")}
                                    <span className="text-slate-500 ml-1">→ {avg.toFixed(2)}</span>
                                  </span>
                                )}
                                {isFinAnnee && (
                                  <span className="text-slate-700 font-medium">Moy. annuelle {avg.toFixed(2)}</span>
                                )}
                                {validated ? (
                                  <Badge variant="default" className="w-fit text-xs bg-blue-600">Validé</Badge>
                                ) : (
                                  <Badge variant="secondary" className="w-fit text-xs">Non validé</Badge>
                                )}
                              </div>
                            </td>
                          )
                        })}
                        <td className="p-2 border-l border-slate-100 font-semibold text-slate-800">
                          {overallAvg}
                        </td>
                      </tr>
                    )
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
