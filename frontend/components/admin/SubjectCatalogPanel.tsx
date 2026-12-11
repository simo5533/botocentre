"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import { BookMarked, Loader2, Save } from "lucide-react"
import { Button } from "@/frontend/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/frontend/components/ui/card"
import { Checkbox } from "@/frontend/components/ui/checkbox"
import { Input } from "@/frontend/components/ui/input"
import { Label } from "@/frontend/components/ui/label"
import { PageHeader } from "@/frontend/components/admin-ui/PageHeader"
import { ANNEE_PAR_NIVEAU, NIVEAUX, type Niveau } from "@/lib/school-levels"

type Offer = { annee: string; filiere: string }
type Tariff = { annee: string; filiere: string; schoolYear: string; amount: string }
type CatalogSubject = {
  id: number
  name: string
  active: boolean
  archivedAt: string | null
  offers: Offer[]
  tariffs: Tariff[]
  teacherIds: number[]
  enrollmentCount: number
}
type CatalogClass = {
  id: number
  name: string
  annee: string | null
  filiere: string | null
  capacity: number
  subjectId: number | null
  offeredSubjectIds: number[]
  occupied: number
}
type Catalog = {
  schoolYear: string
  subjects: CatalogSubject[]
  bundles: {
    id: number
    name: string
    schoolYear: string
    discountPercent: number
    active: boolean
    subjectIds: number[]
  }[]
  classes: CatalogClass[]
  professors: { id: number; firstName: string; lastName: string }[]
}
type EnrollmentRow = {
  id: number
  status: string
  feeAmount: string
  classId: number | null
  className: string | null
  student: { id: number; firstName: string; lastName: string; email: string; annee: string; filiere: string }
}
type StudentHit = { id: number; firstName: string; lastName: string; annee: string; filiere: string }

async function readData<T>(res: Response): Promise<T> {
  const body = (await res.json().catch(() => ({}))) as { success?: boolean; data?: T; error?: string }
  if (!res.ok || body.success === false) throw new Error(body.error || "Erreur")
  return body.data as T
}

const STATUS_LABEL: Record<string, string> = {
  ACTIVE: "Inscrit",
  SUSPENDED: "Suspendu",
  STOPPED: "Arrêté",
}

export function SubjectCatalogPanel() {
  const [catalog, setCatalog] = useState<Catalog | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [showArchived, setShowArchived] = useState(false)
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [newName, setNewName] = useState("")
  const [draftName, setDraftName] = useState("")
  const [years, setYears] = useState<string[]>([])
  const [amounts, setAmounts] = useState<Record<string, string>>({})
  const [teacherIds, setTeacherIds] = useState<number[]>([])
  const [enrollments, setEnrollments] = useState<EnrollmentRow[]>([])
  const [studentQuery, setStudentQuery] = useState("")
  const [studentHits, setStudentHits] = useState<StudentHit[]>([])
  const [studentId, setStudentId] = useState<number | null>(null)
  const [classId, setClassId] = useState<string>("")
  const [bundleName, setBundleName] = useState("")
  const [bundleDiscount, setBundleDiscount] = useState("0")
  const [bundleSubjects, setBundleSubjects] = useState<number[]>([])

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/subjects", { credentials: "include" })
    const data = await readData<Catalog>(res)
    setCatalog(data)
    return data
  }, [])

  useEffect(() => {
    load()
      .catch((err: unknown) => setError(err instanceof Error ? err.message : "Erreur"))
      .finally(() => setLoading(false))
  }, [load])

  const visibleSubjects = useMemo(() => {
    if (!catalog) return []
    return catalog.subjects.filter((subject) => showArchived || !subject.archivedAt)
  }, [catalog, showArchived])

  const selected = catalog?.subjects.find((subject) => subject.id === selectedId) ?? null

  const selectSubject = useCallback((subject: CatalogSubject, schoolYear: string) => {
    setClassId("")
    setSelectedId(subject.id)
    setDraftName(subject.name)
    setYears(subject.offers.filter((offer) => offer.filiere === "").map((offer) => offer.annee))
    const nextAmounts: Record<string, string> = {}
    for (const tariff of subject.tariffs) {
      if (tariff.schoolYear === schoolYear && tariff.filiere === "") nextAmounts[tariff.annee] = tariff.amount
    }
    setAmounts(nextAmounts)
    setTeacherIds(subject.teacherIds)
    setNotice(null)
    setError(null)
  }, [])

  useEffect(() => {
    if (!selectedId || !catalog) return
    const subject = catalog.subjects.find((item) => item.id === selectedId)
    if (!subject) return
    fetch(`/api/admin/subjects/${subject.id}/students?schoolYear=${encodeURIComponent(catalog.schoolYear)}`, {
      credentials: "include",
    })
      .then((res) => readData<{ enrollments: EnrollmentRow[] }>(res))
      .then((data) => setEnrollments(data.enrollments))
      .catch(() => setEnrollments([]))
  }, [selectedId, catalog])

  async function reload(keepId?: number | null) {
    const data = await load()
    const id = keepId === undefined ? selectedId : keepId
    const subject = data.subjects.find((item) => item.id === id)
    if (subject) selectSubject(subject, data.schoolYear)
    else setSelectedId(null)
  }

  function toggleYear(annee: string, checked: boolean) {
    setYears((current) => (checked ? [...current, annee] : current.filter((year) => year !== annee)))
  }

  async function addSubject() {
    setSaving(true)
    setError(null)
    try {
      const res = await fetch("/api/admin/subjects", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newName }),
      })
      const created = await readData<{ id: number }>(res)
      setNewName("")
      await reload(created.id)
      setNotice("Matière ajoutée. Définissez les années, le tarif et les groupes.")
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur")
    } finally {
      setSaving(false)
    }
  }

  async function saveSubject() {
    if (!selected || !catalog) return
    setSaving(true)
    setError(null)
    try {
      const keptTariffs = selected.tariffs
        .filter((tariff) => !(tariff.schoolYear === catalog.schoolYear && tariff.filiere === ""))
        .map((tariff) => ({
          annee: tariff.annee,
          filiere: tariff.filiere,
          schoolYear: tariff.schoolYear,
          amount: Number(tariff.amount),
        }))
      const currentTariffs = years
        .map((annee) => ({ annee, schoolYear: catalog.schoolYear, amount: Number(String(amounts[annee] ?? "").replace(",", ".")) }))
        .filter((tariff) => Number.isFinite(tariff.amount) && String(amounts[tariff.annee] ?? "").trim() !== "")
      const specificOffers = selected.offers.filter((offer) => offer.filiere !== "")
      await readData(
        await fetch(`/api/admin/subjects/${selected.id}`, {
          method: "PATCH",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: draftName, active: selected.active }),
        }),
      )
      await readData(
        await fetch(`/api/admin/subjects/${selected.id}/offers`, {
          method: "PUT",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            offers: [...years.map((annee) => ({ annee, filiere: "" })), ...specificOffers],
          }),
        }),
      )
      await readData(
        await fetch(`/api/admin/subjects/${selected.id}/tariffs`, {
          method: "PUT",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ tariffs: [...keptTariffs, ...currentTariffs] }),
        }),
      )
      await readData(
        await fetch(`/api/admin/subjects/${selected.id}/teachers`, {
          method: "PUT",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ professorIds: teacherIds }),
        }),
      )
      await reload(selected.id)
      setNotice("Matière enregistrée.")
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur")
    } finally {
      setSaving(false)
    }
  }

  async function setArchived(archived: boolean) {
    if (!selected) return
    setSaving(true)
    setError(null)
    try {
      await readData(
        await fetch(`/api/admin/subjects/${selected.id}`, {
          method: "PATCH",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ archived, active: archived ? false : true }),
        }),
      )
      await reload(selected.id)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur")
    } finally {
      setSaving(false)
    }
  }

  async function setActive(active: boolean) {
    if (!selected) return
    setSaving(true)
    setError(null)
    try {
      await readData(
        await fetch(`/api/admin/subjects/${selected.id}`, {
          method: "PATCH",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ active }),
        }),
      )
      await reload(selected.id)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur")
    } finally {
      setSaving(false)
    }
  }

  async function linkClass(classe: CatalogClass, linked: boolean) {
    if (!selected) return
    setError(null)
    try {
      await readData(
        await fetch(`/api/admin/classes/${classe.id}`, {
          method: "PATCH",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ subjectId: linked ? selected.id : null }),
        }),
      )
      await reload(selected.id)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur")
    }
  }

  async function saveCapacity(classe: CatalogClass, value: string) {
    const capacity = Number(value)
    if (!Number.isInteger(capacity) || capacity < 1) return
    setError(null)
    try {
      await readData(
        await fetch(`/api/admin/classes/${classe.id}`, {
          method: "PATCH",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ capacity }),
        }),
      )
      await reload(selectedId)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur")
    }
  }

  async function searchStudents() {
    setError(null)
    try {
      const res = await fetch(`/api/admin/students?q=${encodeURIComponent(studentQuery)}&pageSize=8`, {
        credentials: "include",
      })
      const data = await readData<{ items?: StudentHit[]; students?: StudentHit[] } | StudentHit[]>(res)
      const items = Array.isArray(data) ? data : (data.items ?? data.students ?? [])
      setStudentHits(items)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur")
    }
  }

  async function enroll() {
    if (!selected || studentId == null) return
    setSaving(true)
    setError(null)
    try {
      await readData(
        await fetch("/api/admin/subject-enrollments", {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            studentId,
            subjectId: selected.id,
            classId: classId ? Number(classId) : null,
          }),
        }),
      )
      await reload(selected.id)
      setNotice("Inscription enregistrée pour cette matière uniquement.")
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur")
    } finally {
      setSaving(false)
    }
  }

  async function changeEnrollment(id: number, status: "ACTIVE" | "SUSPENDED" | "STOPPED") {
    setError(null)
    try {
      await readData(
        await fetch(`/api/admin/subject-enrollments/${id}`, {
          method: "PATCH",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status }),
        }),
      )
      await reload(selectedId)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur")
    }
  }

  async function createBundle() {
    setSaving(true)
    setError(null)
    try {
      await readData(
        await fetch("/api/admin/subject-bundles", {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: bundleName,
            discountPercent: Number(bundleDiscount) || 0,
            subjectIds: bundleSubjects,
          }),
        }),
      )
      setBundleName("")
      setBundleSubjects([])
      await reload(selectedId)
      setNotice("Offre combinée enregistrée. Chaque matière reste une inscription séparée.")
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur")
    } finally {
      setSaving(false)
    }
  }

  async function toggleBundle(id: number, active: boolean) {
    setError(null)
    try {
      await readData(
        await fetch(`/api/admin/subject-bundles/${id}`, {
          method: "PATCH",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ active }),
        }),
      )
      await reload(selectedId)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur")
    }
  }

  const groupClasses = (catalog?.classes ?? []).filter(
    (classe) => years.includes(classe.annee ?? "") || classe.subjectId === selectedId,
  )

  if (loading) {
    return (
      <div className="flex items-center gap-2 text-sm text-slate-500">
        <Loader2 className="h-4 w-4 animate-spin" />
        Chargement des matières
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Catalogue des matières"
        subtitle={
          catalog
            ? `Période ${catalog.schoolYear}. Les matières proposées dépendent de l'année et de la filière. Chaque inscription est indépendante.`
            : undefined
        }
        actions={
          <Button type="button" variant="outline" onClick={() => setShowArchived((value) => !value)}>
            {showArchived ? "Masquer les archivées" : "Afficher les archivées"}
          </Button>
        }
      />

      {error ? <p className="text-sm text-red-600">{error}</p> : null}
      {notice ? <p className="text-sm text-slate-600">{notice}</p> : null}

      <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <BookMarked className="h-4 w-4" />
              Matières
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex gap-2">
              <Input value={newName} onChange={(event) => setNewName(event.target.value)} placeholder="Nouvelle matière" />
              <Button type="button" onClick={addSubject} disabled={saving || !newName.trim()}>
                Ajouter
              </Button>
            </div>
            <ul className="space-y-1">
              {visibleSubjects.map((subject) => (
                <li key={subject.id}>
                  <button
                    type="button"
                    className={`w-full rounded-lg px-3 py-2 text-left text-sm ${
                      subject.id === selectedId ? "bg-slate-100 font-medium" : "hover:bg-slate-50"
                    }`}
                    onClick={() => catalog && selectSubject(subject, catalog.schoolYear)}
                  >
                    <span className="block">{subject.name}</span>
                    <span className="text-xs text-slate-500">
                      {subject.enrollmentCount} inscrit{subject.enrollmentCount > 1 ? "s" : ""}
                      {!subject.active ? " · inactive" : ""}
                      {subject.archivedAt ? " · archivée" : ""}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        {selected && catalog ? (
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Fiche matière</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="subject-name">Nom</Label>
                  <Input id="subject-name" value={draftName} onChange={(event) => setDraftName(event.target.value)} />
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button type="button" variant="outline" onClick={() => setActive(!selected.active)} disabled={saving}>
                    {selected.active ? "Désactiver" : "Activer"}
                  </Button>
                  <Button type="button" variant="outline" onClick={() => setArchived(!selected.archivedAt)} disabled={saving}>
                    {selected.archivedAt ? "Désarchiver" : "Archiver"}
                  </Button>
                  <Button type="button" onClick={saveSubject} disabled={saving}>
                    <Save className="h-4 w-4" />
                    Enregistrer
                  </Button>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Niveaux et filières</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {NIVEAUX.map((niveau) => (
                  <YearGroup
                    key={niveau}
                    niveau={niveau}
                    years={ANNEE_PAR_NIVEAU[niveau]}
                    selected={years}
                    onToggle={toggleYear}
                  />
                ))}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Tarifs {catalog.schoolYear} (DH)</CardTitle>
              </CardHeader>
              <CardContent className="grid gap-3 sm:grid-cols-2">
                {years.length === 0 ? (
                  <p className="text-sm text-slate-500">Cochez les années concernées pour saisir un tarif.</p>
                ) : (
                  years.map((annee) => (
                    <div key={annee} className="space-y-1">
                      <Label htmlFor={`fee-${annee}`}>{annee}</Label>
                      <Input
                        id={`fee-${annee}`}
                        inputMode="decimal"
                        value={amounts[annee] ?? ""}
                        onChange={(event) => setAmounts((current) => ({ ...current, [annee]: event.target.value }))}
                        placeholder="Tarif mensuel"
                      />
                    </div>
                  ))
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Professeurs compétents</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {catalog.professors.length === 0 ? (
                  <p className="text-sm text-slate-500">Aucun professeur actif.</p>
                ) : (
                  catalog.professors.map((professor) => (
                    <label key={professor.id} className="flex items-center gap-2 text-sm">
                      <Checkbox
                        checked={teacherIds.includes(professor.id)}
                        onCheckedChange={(checked) =>
                          setTeacherIds((current) =>
                            checked === true
                              ? [...current, professor.id]
                              : current.filter((id) => id !== professor.id),
                          )
                        }
                      />
                      {professor.lastName} {professor.firstName}
                    </label>
                  ))
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Groupes et capacités</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {groupClasses.length === 0 ? (
                  <p className="text-sm text-slate-500">
                    Aucun groupe pour les années cochées. Créez-le dans Groupes de cours, puis rattachez-le ici.
                  </p>
                ) : (
                  groupClasses.map((classe) => (
                    <div key={classe.id} className="flex flex-wrap items-center gap-3 text-sm">
                      <Checkbox
                        checked={classe.subjectId === selected.id}
                        onCheckedChange={(checked) => linkClass(classe, checked === true)}
                      />
                      <span className="min-w-40">
                        {classe.name}
                        {classe.annee ? ` · ${classe.annee}` : ""}
                      </span>
                      <span className="text-slate-500">
                        {classe.occupied}/{classe.capacity}
                      </span>
                      <Input
                        className="w-24"
                        defaultValue={String(classe.capacity)}
                        inputMode="numeric"
                        aria-label={`Capacité ${classe.name}`}
                        onBlur={(event) => saveCapacity(classe, event.target.value)}
                      />
                    </div>
                  ))
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Élèves inscrits</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex flex-wrap gap-2">
                  <Input
                    value={studentQuery}
                    onChange={(event) => setStudentQuery(event.target.value)}
                    placeholder="Nom ou email de l'élève"
                  />
                  <Button type="button" variant="outline" onClick={searchStudents}>
                    Chercher
                  </Button>
                </div>
                {studentHits.length > 0 ? (
                  <div className="space-y-2">
                    <Label htmlFor="enroll-student">Élève</Label>
                    <select
                      id="enroll-student"
                      className="h-10 w-full rounded-[10px] border border-[var(--bs-border-strong)] bg-[var(--bs-surface)] px-3 text-sm"
                      value={studentId ?? ""}
                      onChange={(event) => setStudentId(event.target.value ? Number(event.target.value) : null)}
                    >
                      <option value="">Choisir</option>
                      {studentHits.map((student) => (
                        <option key={student.id} value={student.id}>
                          {student.lastName} {student.firstName} · {student.annee}
                        </option>
                      ))}
                    </select>
                    <Label htmlFor="enroll-class">Groupe</Label>
                    <select
                      id="enroll-class"
                      className="h-10 w-full rounded-[10px] border border-[var(--bs-border-strong)] bg-[var(--bs-surface)] px-3 text-sm"
                      value={classId}
                      onChange={(event) => setClassId(event.target.value)}
                    >
                      <option value="">Sans groupe pour l'instant</option>
                      {groupClasses
                        .filter((classe) => classe.offeredSubjectIds.includes(selected.id) && classe.annee === studentHits.find(s => s.id === studentId)?.annee)
                        .map((classe) => (
                          <option key={classe.id} value={classe.id}>
                            {classe.name} ({classe.occupied}/{classe.capacity})
                          </option>
                        ))}
                    </select>
                    <Button type="button" onClick={enroll} disabled={saving || studentId == null}>
                      Inscrire à cette matière
                    </Button>
                  </div>
                ) : null}
                {enrollments.length === 0 ? (
                  <p className="text-sm text-slate-500">Aucun élève inscrit pour cette période.</p>
                ) : (
                  <ul className="space-y-2">
                    {enrollments.map((row) => (
                      <li key={row.id} className="flex flex-wrap items-center justify-between gap-2 text-sm">
                        <span>
                          {row.student.lastName} {row.student.firstName} · {STATUS_LABEL[row.status] ?? row.status} ·{" "}
                          {row.feeAmount} DH
                          {row.className ? ` · ${row.className}` : ""}
                        </span>
                        <span className="flex flex-wrap gap-2">
                          <select aria-label="Affecter un groupe" className="rounded border px-2" value={row.classId ?? ""} onChange={async event => {
                            const res = await fetch(`/api/admin/subject-enrollments/${row.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ classId: event.target.value ? Number(event.target.value) : null }) })
                            const data = await res.json(); if (!res.ok) setNotice(data.error); else { setNotice("Groupe mis à jour."); await reload(selectedId); }
                          }}><option value="">En attente d'affectation</option>{groupClasses.filter(c => c.id === row.classId || (c.offeredSubjectIds.includes(selected.id) && c.annee === row.student.annee)).map(c => <option key={c.id} value={c.id}>{c.name} ({c.occupied}/{c.capacity})</option>)}</select>
                          {row.status !== "ACTIVE" ? (
                            <Button type="button" size="sm" variant="outline" onClick={() => changeEnrollment(row.id, "ACTIVE")}>
                              Reprendre
                            </Button>
                          ) : null}
                          {row.status === "ACTIVE" ? (
                            <Button type="button" size="sm" variant="outline" onClick={() => changeEnrollment(row.id, "SUSPENDED")}>
                              Suspendre
                            </Button>
                          ) : null}
                          {row.status !== "STOPPED" ? (
                            <Button type="button" size="sm" variant="outline" onClick={() => changeEnrollment(row.id, "STOPPED")}>
                              Arrêter
                            </Button>
                          ) : null}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          </div>
        ) : (
          <Card>
            <CardContent className="py-8 text-sm text-slate-500">Sélectionnez une matière pour la configurer.</CardContent>
          </Card>
        )}
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Offres combinées</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-slate-500">
            La réduction s'applique à chaque matière réellement inscrite. Une matière refusée n'annule pas les autres.
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <Label htmlFor="bundle-name">Nom de l'offre</Label>
              <Input id="bundle-name" value={bundleName} onChange={(event) => setBundleName(event.target.value)} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="bundle-discount">Réduction (%)</Label>
              <Input
                id="bundle-discount"
                inputMode="numeric"
                value={bundleDiscount}
                onChange={(event) => setBundleDiscount(event.target.value)}
              />
            </div>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            {(catalog?.subjects ?? [])
              .filter((subject) => subject.active && !subject.archivedAt)
              .map((subject) => (
                <label key={subject.id} className="flex items-center gap-2 text-sm">
                  <Checkbox
                    checked={bundleSubjects.includes(subject.id)}
                    onCheckedChange={(checked) =>
                      setBundleSubjects((current) =>
                        checked === true ? [...current, subject.id] : current.filter((id) => id !== subject.id),
                      )
                    }
                  />
                  {subject.name}
                </label>
              ))}
          </div>
          <Button type="button" onClick={createBundle} disabled={saving || !bundleName.trim() || bundleSubjects.length === 0}>
            Créer l'offre
          </Button>
          <ul className="space-y-2 text-sm">
            {(catalog?.bundles ?? []).map((bundle) => (
              <li key={bundle.id} className="flex flex-wrap items-center justify-between gap-2">
                <span>
                  {bundle.name} · {bundle.discountPercent}% · {bundle.schoolYear}
                  {bundle.active ? "" : " · inactive"}
                </span>
                <Button type="button" size="sm" variant="outline" onClick={() => toggleBundle(bundle.id, !bundle.active)}>
                  {bundle.active ? "Désactiver" : "Activer"}
                </Button>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </div>
  )
}

function YearGroup({
  niveau,
  years,
  selected,
  onToggle,
}: {
  niveau: Niveau
  years: readonly string[]
  selected: string[]
  onToggle: (annee: string, checked: boolean) => void
}) {
  return (
    <div className="space-y-2">
      <p className="text-sm font-medium">{niveau}</p>
      <div className="grid gap-2 sm:grid-cols-2">
        {years.map((annee) => (
          <label key={annee} className="flex items-center gap-2 text-sm">
            <Checkbox checked={selected.includes(annee)} onCheckedChange={(checked) => onToggle(annee, checked === true)} />
            {annee}
          </label>
        ))}
      </div>
    </div>
  )
}
