"use client"

import { useEffect, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import Link from "next/link"
import { ArrowLeft, Loader2, Trash2 } from "lucide-react"
import { PageHeader } from "@/frontend/components/admin-ui/PageHeader"
import { Button } from "@/frontend/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/frontend/components/ui/card"
import { AdminPostForm, adminPostFormToPayload, type AdminPostFormValues } from "@/frontend/components/orientation/AdminPostForm"

export default function AdminOrientationEditPage() {
  const params = useParams()
  const router = useRouter()
  const id = params.id as string
  const [initial, setInitial] = useState<Partial<AdminPostFormValues> | null>(null)
  const [stats, setStats] = useState<{ readers: unknown[]; notUnderstood: unknown[] } | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch(`/api/admin/orientation/${id}`, { credentials: "include" })
      .then((r) => r.json())
      .then((d) => {
        if (!d.success) return
        const p = d.data
        setInitial({
          title: p.title,
          description: p.description,
          category: p.category,
          targetNiveau: p.targetNiveau,
          targetAnnees: p.targetAnnees ?? [],
          deadlineAt: p.deadlineAt ? p.deadlineAt.slice(0, 16) : "",
          status: p.status,
          externalLink: p.externalLink ?? "",
          visibilityStudents: p.visibilityStudents,
          visibilityParents: p.visibilityParents,
          visibilityTeachers: p.visibilityTeachers,
          comprehensionQuestion: p.comprehensionQuestion ?? "",
          attachments: p.attachments ?? [],
        })
        setStats({ readers: p.readers ?? [], notUnderstood: p.notUnderstood ?? [] })
      })
      .finally(() => setLoading(false))
  }, [id])

  const handleDelete = async () => {
    if (!confirm("Supprimer cette publication ?")) return
    const res = await fetch(`/api/admin/orientation/${id}`, { method: "DELETE", credentials: "include" })
    const d = await res.json()
    if (d.success) router.push("/admin/orientation")
  }

  if (loading) {
    return <p className="p-6 flex items-center gap-2 text-slate-500"><Loader2 className="w-4 h-4 animate-spin" />Chargement…</p>
  }

  if (!initial) {
    return <p className="p-6 text-slate-500">Publication introuvable.</p>
  }

  return (
    <div className="space-y-6 p-4 md:p-6 max-w-4xl">
      <Button asChild variant="ghost" size="sm" className="gap-2 -ml-2">
        <Link href="/admin/orientation"><ArrowLeft className="w-4 h-4" />Retour</Link>
      </Button>
      <PageHeader
        title="Modifier la publication"
        actions={
          <Button type="button" variant="destructive" size="sm" className="gap-2" onClick={handleDelete}>
            <Trash2 className="w-4 h-4" />Supprimer
          </Button>
        }
      />

      {stats && (
        <div className="grid gap-4 sm:grid-cols-2">
          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-sm">Consultations ({stats.readers.length})</CardTitle></CardHeader>
            <CardContent className="text-sm text-slate-600 max-h-40 overflow-y-auto space-y-1">
              {(stats.readers as { studentName: string; readAt: string }[]).map((r, i) => (
                <p key={i}>{r.studentName} — {new Date(r.readAt).toLocaleString("fr-FR")}</p>
              ))}
              {stats.readers.length === 0 && <p>Aucune consultation enregistrée.</p>}
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-sm">« Je n&apos;ai pas compris » ({stats.notUnderstood.length})</CardTitle></CardHeader>
            <CardContent className="text-sm text-slate-600 max-h-40 overflow-y-auto space-y-2">
              {(stats.notUnderstood as { studentName: string; message: string | null }[]).map((r, i) => (
                <p key={i}><strong>{r.studentName}</strong>{r.message ? ` — ${r.message}` : ""}</p>
              ))}
              {stats.notUnderstood.length === 0 && <p>Aucune demande d&apos;aide.</p>}
            </CardContent>
          </Card>
        </div>
      )}

      <AdminPostForm
        initial={initial}
        submitLabel="Enregistrer"
        onSubmit={async (form) => {
          const res = await fetch(`/api/admin/orientation/${id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            credentials: "include",
            body: JSON.stringify(adminPostFormToPayload(form)),
          })
          const d = await res.json()
          if (!d.success) throw new Error(d.error ?? "Erreur")
          router.refresh()
        }}
      />
    </div>
  )
}
