/**
 * Consultation des archives d'effectifs par classe / année scolaire.
 */

"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import { Archive, Loader2, Search, FileText, FileDown, FileSpreadsheet, ChevronRight, ChevronDown } from "lucide-react"
import { Button } from "@/frontend/components/ui/button"
import { Input } from "@/frontend/components/ui/input"
import { Label } from "@/frontend/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/frontend/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/frontend/components/ui/dialog"
import {
  formatAbsencesBlock,
  formatAttestationsBlock,
  formatCantineResa,
  formatCantineSubs,
  formatClassContextValue,
  formatDecisionsBlock,
  formatNotesBlock,
  formatPreferencesText,
  formatTransportBlock,
  str,
} from "@/lib/archive-snapshot-text"

type ArchiveRow = {
  id: number
  classId: number
  className: string
  classFiliere: string | null
  classAnnee: string | null
  studentCount: number
  archivedAt: string
  hasClassContext: boolean
}

type StudentRow = { snapshotId: number; displayName: string; email: string }

type PanelState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ok"; students: StudentRow[] }

type ArchiveDetailPayload = {
  archive: {
    id: number
    schoolYear: string
    classId: number
    className: string
    classFiliere: string | null
    classAnnee: string | null
    classCapacity: number
    archivedAt: string
    classContext: unknown
  }
  students: Array<{
    id: number
    studentId: number
    identityEmail: string
    snapshot: unknown
  }>
}

function isNonEmptyText(s: string): boolean {
  const t = s.trim()
  return t.length > 0 && t !== "—"
}

function StudentDetailCard({
  snapshot,
  identityEmail,
  index,
}: {
  snapshot: unknown
  identityEmail: string
  index: number
}) {
  if (!snapshot || typeof snapshot !== "object") {
    return (
      <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-950">
        <p className="font-medium">Élève {index + 1}</p>
        <p>Email archivé : {identityEmail}</p>
        <p className="text-amber-800 mt-1">Donnée détaillée indisponible.</p>
      </div>
    )
  }
  const parsed = snapshot as Record<string, unknown>
  const st = (parsed.student ?? {}) as Record<string, unknown>
  const par = parsed.parent as Record<string, unknown> | null | undefined
  const prenom = str(st.firstName)
  const nom = str(st.lastName)
  const name = [prenom, nom].filter(Boolean).join(" ").trim() || identityEmail

  const block = (label: string, body: string) =>
    isNonEmptyText(body) ? (
      <div className="mt-3">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p>
        <p className="text-sm text-slate-800 whitespace-pre-wrap break-words mt-0.5">{body}</p>
      </div>
    ) : null

  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50/80 p-4">
      <h3 className="text-base font-semibold text-slate-900">
        {index + 1}. {name}
      </h3>
      <dl className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1.5 text-sm">
        <div>
          <dt className="text-slate-500">Email</dt>
          <dd className="text-slate-900">{identityEmail || "—"}</dd>
        </div>
        <div>
          <dt className="text-slate-500">ID étudiant (archive)</dt>
          <dd className="text-slate-900 font-mono text-xs">{str(st.id)}</dd>
        </div>
        <div>
          <dt className="text-slate-500">Filière / année (niveau)</dt>
          <dd className="text-slate-900">
            {str(st.filiere) || "—"} · {str(st.annee) || "—"}
          </dd>
        </div>
        <div>
          <dt className="text-slate-500">Statut financier</dt>
          <dd className="text-slate-900">{str(st.financialStatus) || "—"}</dd>
        </div>
        {isNonEmptyText(str(st.loginBlockedMessage)) ? (
          <div className="sm:col-span-2">
            <dt className="text-slate-500">Alerte compte / blocage</dt>
            <dd className="text-slate-900">{str(st.isLoginBlocked)} — {str(st.loginBlockedMessage)}</dd>
          </div>
        ) : null}
        {par ? (
          <div className="sm:col-span-2">
            <dt className="text-slate-500">Responsable légal</dt>
            <dd className="text-slate-900">
              {[par.firstName, par.lastName].filter(Boolean).join(" ") || "—"} ({str(par.email)})
            </dd>
          </div>
        ) : null}
      </dl>
      {block("Notes / bulletins (détail)", formatNotesBlock(parsed.grades as unknown[] | undefined))}
      {block("Absences", formatAbsencesBlock(parsed.classAbsences as unknown[] | undefined))}
      {block("Transport & hébergement", formatTransportBlock(parsed))}
      {block("Décisions de fin d’année", formatDecisionsBlock(parsed.yearDecisions as unknown[] | undefined))}
      {block("Cantine — abonnements (mois)", formatCantineSubs(parsed.canteenSubscriptions as unknown[] | undefined))}
      {block("Cantine — réservations (dates)", formatCantineResa(parsed.canteenReservations as unknown[] | undefined))}
      {block("Attestations", formatAttestationsBlock(parsed.attestations as unknown[] | undefined))}
      {block("Préférences", formatPreferencesText(parsed.preferences))}
    </div>
  )
}

function displayNameFromSnapshot(snapshot: unknown, fallbackEmail: string): string {
  if (snapshot && typeof snapshot === "object" && "student" in snapshot) {
    const st = (snapshot as { student?: { firstName?: string | null; lastName?: string | null; email?: string | null } })
      .student
    if (st) {
      const name = [st.firstName, st.lastName].filter(Boolean).join(" ").trim()
      if (name) return name
      if (st.email) return st.email
    }
  }
  return fallbackEmail || "—"
}

export default function AdminArchivesPage() {
  const [schoolYear, setSchoolYear] = useState("")
  const [archives, setArchives] = useState<ArchiveRow[]>([])
  const [classNameQuery, setClassNameQuery] = useState("")
  const [loading, setLoading] = useState(false)
  const [listError, setListError] = useState("")
  const [configLoaded, setConfigLoaded] = useState(false)

  const [expandedArchiveId, setExpandedArchiveId] = useState<number | null>(null)
  const [archivePanels, setArchivePanels] = useState<Record<number, PanelState>>({})

  const [detailOpen, setDetailOpen] = useState(false)
  const [detailLoading, setDetailLoading] = useState(false)
  const [detailError, setDetailError] = useState("")
  const [detailTitle, setDetailTitle] = useState("")
  const [detailData, setDetailData] = useState<ArchiveDetailPayload | null>(null)
  const [exportLoading, setExportLoading] = useState<{ id: number; kind: "pdf" | "xlsx" } | null>(null)

  useEffect(() => {
    fetch("/api/admin/config", { credentials: "include" })
      .then((r) => r.json())
      .then((data) => {
        if (data.success && data.data?.currentSchoolYear) {
          setSchoolYear(String(data.data.currentSchoolYear))
        }
      })
      .catch(() => {})
      .finally(() => setConfigLoaded(true))
  }, [])

  const loadArchives = useCallback(async () => {
    const sy = schoolYear.trim()
    if (!/^\d{4}-\d{4}$/.test(sy)) {
      setListError("Indiquez une année scolaire valide (ex. 2024-2025).")
      return
    }
    setLoading(true)
    setListError("")
    try {
      const res = await fetch(`/api/admin/archive/class-rosters?schoolYear=${encodeURIComponent(sy)}`, {
        credentials: "include",
      })
      const data = await res.json()
      if (!res.ok || !data.success) {
        setListError(data?.error ?? "Impossible de charger les archives.")
        setArchives([])
        return
      }
      setArchives(data.data?.archives ?? [])
      setExpandedArchiveId(null)
      setArchivePanels({})
    } catch {
      setListError("Erreur réseau.")
      setArchives([])
    } finally {
      setLoading(false)
    }
  }, [schoolYear])

  const filteredArchives = useMemo(() => {
    const q = classNameQuery.trim().toLowerCase()
    if (!q) return archives
    return archives.filter((a) => a.className.toLowerCase().includes(q))
  }, [archives, classNameQuery])

  const fetchArchivePanel = useCallback(async (row: ArchiveRow) => {
    setArchivePanels((p) => ({ ...p, [row.id]: { status: "loading" } }))
    try {
      const res = await fetch(`/api/admin/archive/class-rosters/${row.id}`, { credentials: "include" })
      const data = await res.json()
      if (!res.ok || !data.success) {
        setArchivePanels((p) => ({
          ...p,
          [row.id]: { status: "error", message: typeof data?.error === "string" ? data.error : "Chargement impossible." },
        }))
        return
      }
      const studentsRaw: Array<{ id: number; identityEmail: string; snapshot: unknown }> = data.data?.students ?? []
      const students: StudentRow[] = studentsRaw.map((s) => ({
        snapshotId: s.id,
        displayName: displayNameFromSnapshot(s.snapshot, s.identityEmail),
        email: s.identityEmail,
      }))
      setArchivePanels((p) => ({ ...p, [row.id]: { status: "ok", students } }))
    } catch {
      setArchivePanels((p) => ({ ...p, [row.id]: { status: "error", message: "Erreur réseau." } }))
    }
  }, [])

  const toggleExpandArchive = useCallback(
    (row: ArchiveRow) => {
      if (expandedArchiveId === row.id) {
        setExpandedArchiveId(null)
        return
      }
      setExpandedArchiveId(row.id)
      const prev = archivePanels[row.id]
      if (prev?.status === "ok" || prev?.status === "loading") return
      void fetchArchivePanel(row)
    },
    [expandedArchiveId, archivePanels, fetchArchivePanel],
  )

  const downloadXlsx = async (row: ArchiveRow) => {
    const sy = schoolYear.trim()
    setExportLoading({ id: row.id, kind: "xlsx" })
    try {
      const res = await fetch(`/api/admin/archive/class-rosters/${row.id}/export-xlsx`, { credentials: "include" })
      const ct = res.headers.get("content-type") ?? ""
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        window.alert(typeof err?.error === "string" ? err.error : "Échec du téléchargement Excel.")
        return
      }
      if (!ct.includes("spreadsheetml") && !ct.includes("officedocument")) {
        window.alert("Réponse inattendue du serveur (pas un classeur Excel). Réessayez ou consultez les logs serveur.")
        return
      }
      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      const link = document.createElement("a")
      link.href = url
      const safe = `${row.className}_${sy}`.replace(/[/\\:*?"<>|]/g, "-").replace(/\s+/g, "_")
      link.download = `archive_${safe}.xlsx`
      document.body.appendChild(link)
      link.click()
      link.remove()
      URL.revokeObjectURL(url)
    } catch {
      window.alert("Erreur réseau lors du téléchargement.")
    } finally {
      setExportLoading(null)
    }
  }

  const downloadPdf = async (row: ArchiveRow) => {
    const sy = schoolYear.trim()
    setExportLoading({ id: row.id, kind: "pdf" })
    try {
      const res = await fetch(`/api/admin/archive/class-rosters/${row.id}/export-pdf`, { credentials: "include" })
      const ct = res.headers.get("content-type") ?? ""
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        window.alert(typeof err?.error === "string" ? err.error : "Échec du téléchargement PDF.")
        return
      }
      if (!ct.includes("application/pdf")) {
        window.alert("Réponse inattendue du serveur (pas un PDF). Réessayez ou consultez les logs serveur.")
        return
      }
      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      const link = document.createElement("a")
      link.href = url
      const safe = `${row.className}_${sy}`.replace(/[/\\:*?"<>|]/g, "-").replace(/\s+/g, "_")
      link.download = `archive_${safe}.pdf`
      document.body.appendChild(link)
      link.click()
      link.remove()
      URL.revokeObjectURL(url)
    } catch {
      window.alert("Erreur réseau lors du téléchargement.")
    } finally {
      setExportLoading(null)
    }
  }

  const openDetail = async (row: ArchiveRow) => {
    setDetailOpen(true)
    setDetailLoading(true)
    setDetailError("")
    setDetailTitle(`${row.className} · ${schoolYear.trim()}`)
    setDetailData(null)
    try {
      const res = await fetch(`/api/admin/archive/class-rosters/${row.id}`, { credentials: "include" })
      const data = await res.json()
      if (!res.ok || !data.success) {
        setDetailError(data?.error ?? "Chargement impossible.")
        return
      }
      setDetailData(data.data as ArchiveDetailPayload)
    } catch {
      setDetailError("Erreur réseau.")
    } finally {
      setDetailLoading(false)
    }
  }

  return (
    <div className="space-y-6 p-6">
      <div>
        <h1 className="portal-title flex items-center gap-2">
          <Archive className="w-7 h-7 text-blue-600" />
          Archives des effectifs
        </h1>
        <p className="text-sm text-slate-600 mt-1 max-w-3xl">
          Après une archive (Paramètres → Archivage, ou passage d&apos;année), les données sont enregistrées en base
          (tables <code className="text-xs bg-slate-100 px-1 rounded">class_roster_archives</code> et{" "}
          <code className="text-xs bg-slate-100 px-1 rounded">archived_student_snapshots</code>). Choisissez
          l&apos;année scolaire puis chargez la liste, filtrez par <strong>nom de classe</strong> si besoin, puis
          dépliez une classe pour voir l&apos;effectif. <strong>Voir le détail</strong> affiche un récapitulatif
          structuré (sans JSON) ; <strong>Excel</strong> = tableau des élèves uniquement ; <strong>PDF</strong> = fiches
          détaillées (incl. contexte si besoin).
        </p>
      </div>

      <Card className="mb-6">
        <CardContent className="p-4">
          <p className="text-sm font-medium text-slate-900 mb-3">Filtres</p>
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_auto] gap-4 items-end">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 min-w-0">
              <div className="space-y-2 min-w-0">
                <Label htmlFor="sy">Année scolaire</Label>
                <div className="relative max-w-md">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <Input
                    id="sy"
                    value={schoolYear}
                    onChange={(e) => setSchoolYear(e.target.value)}
                    placeholder="2024-2025"
                    className="w-full pl-10 font-mono"
                    autoComplete="off"
                  />
                </div>
                <p className="text-xs text-slate-500">Format : 2024-2025 (identique à l&apos;année archivée).</p>
              </div>
              <div className="space-y-2 min-w-0">
                <Label htmlFor="classq">Recherche par nom de classe</Label>
                <Input
                  id="classq"
                  value={classNameQuery}
                  onChange={(e) => setClassNameQuery(e.target.value)}
                  placeholder="ex. 2nde, Terminale A…"
                  className="w-full max-w-md"
                  autoComplete="off"
                  disabled={archives.length === 0}
                />
                <p className="text-xs text-slate-500">Affine la liste après chargement (sans requête supplémentaire).</p>
              </div>
            </div>
            <Button
              type="button"
              className="w-full shrink-0 sm:w-auto"
              onClick={() => void loadArchives()}
              disabled={loading || !configLoaded}
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Chargement…
                </>
              ) : (
                <>
                  <Search className="w-4 h-4 mr-2" />
                  Charger les archives
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>

      {listError && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{listError}</div>
      )}

      <Card>
        <CardHeader>
          <CardTitle>
            Archives affichées ({filteredArchives.length}
            {classNameQuery.trim() && archives.length > 0 ? ` / ${archives.length}` : ""})
          </CardTitle>
          <CardDescription>
            Dépliez une classe pour afficher les noms. L’Excel est une seule feuille effectif (élèves uniquement, sans
            emploi du temps) ; le PDF reprend aussi la présentation classe + fiches élèves.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {archives.length === 0 ? (
            <p className="text-sm text-slate-500">
              Aucune archive pour cette année. Lancez un archivage depuis les Paramètres ou attendez le passage
              d&apos;année (archivage automatique).
            </p>
          ) : filteredArchives.length === 0 ? (
            <p className="text-sm text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
              Aucune classe ne correspond à « {classNameQuery.trim()} ». Modifiez la recherche ou rechargez la liste.
            </p>
          ) : (
            <ul className="divide-y divide-slate-200 rounded-lg border border-slate-200">
              {filteredArchives.map((a) => {
                const isOpen = expandedArchiveId === a.id
                const panel = archivePanels[a.id]
                const isPdfBusy = exportLoading?.id === a.id && exportLoading?.kind === "pdf"
                const isXlsxBusy = exportLoading?.id === a.id && exportLoading?.kind === "xlsx"
                return (
                  <li key={a.id} className="text-sm">
                    <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                      <div className="flex items-start gap-2 min-w-0 flex-1">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="h-8 w-8 p-0 shrink-0"
                          onClick={() => void toggleExpandArchive(a)}
                          aria-expanded={isOpen}
                          title={isOpen ? "Replier" : "Afficher l'effectif"}
                        >
                          {isOpen ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                        </Button>
                        <div className="min-w-0">
                          <p className="font-medium text-slate-900">{a.className}</p>
                          <p className="text-slate-500">
                            {a.classFiliere ?? "—"}
                            {a.classAnnee ? ` · ${a.classAnnee}` : ""} · {a.studentCount} élève(s) ·{" "}
                            {new Date(a.archivedAt).toLocaleString("fr-FR")}
                            {a.hasClassContext ? " · contexte classe (EDT / notes modules)" : ""}
                          </p>
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-2 w-full sm:w-auto justify-end">
                        <Button type="button" variant="outline" size="sm" onClick={() => void openDetail(a)}>
                          <FileText className="w-4 h-4 mr-1" />
                          Voir le détail
                        </Button>
                        <Button
                          type="button"
                          variant="default"
                          size="sm"
                          className="bg-sky-700 hover:bg-sky-800 text-white"
                          disabled={isXlsxBusy || isPdfBusy}
                          onClick={() => void downloadXlsx(a)}
                        >
                          {isXlsxBusy ? (
                            <Loader2 className="w-4 h-4 mr-1 animate-spin" />
                          ) : (
                            <FileSpreadsheet className="w-4 h-4 mr-1" />
                          )}
                          Excel
                        </Button>
                        <Button
                          type="button"
                          variant="default"
                          size="sm"
                          className="bg-emerald-700 hover:bg-emerald-800"
                          disabled={isXlsxBusy || isPdfBusy}
                          onClick={() => void downloadPdf(a)}
                        >
                          {isPdfBusy ? (
                            <Loader2 className="w-4 h-4 mr-1 animate-spin" />
                          ) : (
                            <FileDown className="w-4 h-4 mr-1" />
                          )}
                          PDF
                        </Button>
                      </div>
                    </div>
                    {isOpen && (
                      <div className="px-4 pb-4 pl-12 border-t border-slate-100 bg-slate-50/80">
                        {panel == null || panel.status === "loading" ? (
                          <div className="flex items-center gap-2 py-3 text-slate-600 text-sm">
                            <Loader2 className="w-4 h-4 animate-spin" />
                            Chargement de l&apos;effectif…
                          </div>
                        ) : panel.status === "error" ? (
                          <p className="text-sm text-red-600 py-2">{panel.message}</p>
                        ) : panel.students.length === 0 ? (
                          <p className="text-sm text-slate-500 py-2">Aucun élève dans cette archive.</p>
                        ) : (
                          <ol className="list-decimal list-inside space-y-1.5 text-slate-800 py-2 max-h-64 overflow-y-auto">
                            {panel.students.map((s) => (
                              <li key={s.snapshotId} className="pl-1">
                                <span className="font-medium text-slate-900">{s.displayName}</span>
                                {s.email ? (
                                  <span className="text-slate-500 text-xs sm:text-sm"> — {s.email}</span>
                                ) : null}
                              </li>
                            ))}
                          </ol>
                        )}
                      </div>
                    )}
                  </li>
                )
              })}
            </ul>
          )}
        </CardContent>
      </Card>

      <Dialog
        open={detailOpen}
        onOpenChange={(o) => {
          setDetailOpen(o)
          if (!o) setDetailData(null)
        }}
      >
        <DialogContent className="max-w-[min(96vw,56rem)] max-h-[85vh] flex flex-col">
          <DialogHeader>
            <DialogTitle className="truncate pr-8">{detailTitle}</DialogTitle>
          </DialogHeader>
          {detailLoading ? (
            <div className="flex items-center gap-2 py-8 text-slate-600">
              <Loader2 className="w-5 h-5 animate-spin" />
              Chargement du détail…
            </div>
          ) : detailError ? (
            <p className="text-sm text-red-600">{detailError}</p>
          ) : detailData ? (
            <div className="overflow-y-auto flex-1 pr-1 space-y-4 text-sm text-slate-800">
              <section className="rounded-lg border border-slate-200 bg-white p-4">
                <h2 className="text-sm font-semibold text-slate-900">Classe (archive)</h2>
                <dl className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1.5">
                  <div>
                    <dt className="text-slate-500">Nom</dt>
                    <dd className="text-slate-900">{detailData.archive.className}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Année scolaire</dt>
                    <dd className="text-slate-900 font-mono text-xs">{detailData.archive.schoolYear}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Filière</dt>
                    <dd className="text-slate-900">{detailData.archive.classFiliere ?? "—"}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Niveau</dt>
                    <dd className="text-slate-900">{detailData.archive.classAnnee ?? "—"}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Date d&apos;archivage</dt>
                    <dd className="text-slate-900">
                      {new Date(detailData.archive.archivedAt).toLocaleString("fr-FR")}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Capacité</dt>
                    <dd className="text-slate-900">{detailData.archive.classCapacity}</dd>
                  </div>
                </dl>
                <div className="mt-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Emploi du temps & modules</p>
                  <p className="text-sm text-slate-800 whitespace-pre-wrap break-words mt-0.5">
                    {formatClassContextValue(detailData.archive.classContext)}
                  </p>
                </div>
              </section>
              <section className="space-y-3">
                <h2 className="text-sm font-semibold text-slate-900 px-0.5">
                  Effectif ({detailData.students.length})
                </h2>
                {detailData.students.map((s, i) => (
                  <StudentDetailCard
                    key={s.id}
                    index={i}
                    identityEmail={s.identityEmail}
                    snapshot={s.snapshot}
                  />
                ))}
              </section>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  )
}
