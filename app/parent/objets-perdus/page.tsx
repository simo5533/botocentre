"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { Loader2, PackageSearch, Send } from "lucide-react"
import { PortalPageContent } from "@/frontend/components/portal/PortalPageContent"
import { Button } from "@/frontend/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/frontend/components/ui/card"
import { Input } from "@/frontend/components/ui/input"
import { Label } from "@/frontend/components/ui/label"
import { LOST_FOUND_CATEGORIES } from "@/lib/lost-found/constants"
import { LostFoundPhotoField } from "@/frontend/components/lost-found/LostFoundPhotoField"
import { LostFoundPhotoThumb } from "@/frontend/components/lost-found/LostFoundPhotoThumb"

interface Child {
  id: number
  firstName: string
  lastName: string
}

interface FoundItem {
  id: number
  title: string
  description: string | null
  category: string | null
  location: string | null
  foundDate: string | null
  imageUrl: string | null
  createdAt: string
}

interface MyReport {
  id: number
  title: string
  status: string
  createdAt: string
  student: { firstName: string; lastName: string }
}

const STATUS_LABEL: Record<string, string> = {
  OPEN: "En cours",
  RETURNED: "Retrouvé / rendu",
  ARCHIVED: "Clôturé",
}

export default function ParentObjetsPerdusPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [children, setChildren] = useState<Child[]>([])
  const [foundItems, setFoundItems] = useState<FoundItem[]>([])
  const [myReports, setMyReports] = useState<MyReport[]>([])
  const [studentId, setStudentId] = useState("")
  const [title, setTitle] = useState("")
  const [description, setDescription] = useState("")
  const [category, setCategory] = useState("")
  const [location, setLocation] = useState("")
  const [contactPhone, setContactPhone] = useState("")
  const [photoDraft, setPhotoDraft] = useState<string | null>(null)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState("")
  const [success, setSuccess] = useState("")

  const parentAuthHeaders = (): HeadersInit => {
    if (typeof window === "undefined") return {}
    const token = sessionStorage.getItem("parent-token")
    return token ? { Authorization: `Bearer ${token}` } : {}
  }

  const load = () => {
    return fetch("/api/parent/lost-found", { credentials: "include", headers: parentAuthHeaders() })
      .then((r) => {
        if (!r.ok) throw new Error("auth")
        return r.json()
      })
      .then((d) => {
        if (d.success) {
          setFoundItems(d.data.foundItems ?? [])
          setMyReports(d.data.myReports ?? [])
        }
      })
  }

  useEffect(() => {
    const headers = parentAuthHeaders()
    fetch("/api/parent/me", { credentials: "include", headers })
      .then((r) => {
        if (!r.ok) throw new Error("auth")
        return r.json()
      })
      .then((d) => {
        if (d.success && d.data?.parent?.students) {
          const list: Child[] = d.data.parent.students
          setChildren(list)
          if (list.length === 1) setStudentId(String(list[0].id))
        }
        return load()
      })
      .catch(() => router.replace("/parent/login"))
      .finally(() => setLoading(false))
  }, [router])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setSuccess("")
    const sid = parseInt(studentId, 10)
    if (!Number.isFinite(sid)) {
      setError("Choisissez un enfant.")
      return
    }
    setSending(true)
    try {
      const res = await fetch("/api/parent/lost-found", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json", ...parentAuthHeaders() },
        body: JSON.stringify({
          studentId: sid,
          title: title.trim(),
          description: description.trim(),
          category: category || undefined,
          location: location.trim() || undefined,
          contactPhone: contactPhone.trim() || undefined,
          ...(photoDraft ? { imageDataUrl: photoDraft } : {}),
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setError(data?.error || "Envoi impossible")
        return
      }
      setSuccess("Votre signalement a été enregistré. L'école vous contactera si l'objet est retrouvé.")
      setTitle("")
      setDescription("")
      setLocation("")
      setPhotoDraft(null)
      await load()
    } catch {
      setError("Erreur réseau")
    } finally {
      setSending(false)
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
      </div>
    )
  }

  return (
    <PortalPageContent
      title="Objets perdus"
      subtitle="Signalez un objet manquant ou consultez les objets trouvés à l'école."
      backHref="/parent/dashboard"
      backLabel="Tableau de bord"
      leading={
        <span className="inline-flex rounded-xl bg-blue-100 p-2">
          <PackageSearch className="h-5 w-5 text-blue-600" />
        </span>
      }
      className="portal-section max-w-2xl"
    >
      <Card className="admin-data-card border-0">
        <CardHeader>
          <CardTitle>Signaler un objet perdu</CardTitle>
          <CardDescription>Décrivez l&apos;objet manquant. Consultez aussi la liste des objets trouvés à l&apos;école.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && <p className="text-sm text-red-600">{error}</p>}
            {success && <p className="text-sm text-green-700 bg-green-50 border border-green-200 rounded-md p-3">{success}</p>}
            <div>
              <Label>Enfant concerné</Label>
              <select
                className="mt-1 flex h-9 w-full rounded-md border border-slate-200 bg-white px-3 text-sm"
                value={studentId}
                onChange={(e) => setStudentId(e.target.value)}
                required
              >
                <option value="">— Choisir —</option>
                {children.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.firstName} {c.lastName}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <Label>Objet (titre court)</Label>
              <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="ex. Montre, sac à dos rouge…" required />
            </div>
            <div>
              <Label>Description</Label>
              <textarea
                className="mt-1 w-full min-h-[90px] rounded-md border border-slate-200 px-3 py-2 text-sm"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                required
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <Label>Catégorie</Label>
                <select
                  className="mt-1 flex h-9 w-full rounded-md border border-slate-200 bg-white px-3 text-sm"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                >
                  <option value="">—</option>
                  {LOST_FOUND_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <Label>Lieu de perte (si connu)</Label>
                <Input value={location} onChange={(e) => setLocation(e.target.value)} />
              </div>
            </div>
            <div>
              <Label>Téléphone de contact (optionnel)</Label>
              <Input value={contactPhone} onChange={(e) => setContactPhone(e.target.value)} />
            </div>
            <LostFoundPhotoField value={photoDraft} onChange={setPhotoDraft} disabled={sending} />
            <Button type="submit" disabled={sending} className="admin-btn-primary h-11 w-full sm:w-auto sm:px-8">
              {sending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Send className="mr-2 h-4 w-4" />}
              Envoyer le signalement
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card className="admin-data-card border-0">
        <CardHeader>
          <CardTitle className="text-lg">Objets trouvés à l&apos;école</CardTitle>
          <CardDescription>Si vous reconnaissez un objet, contactez la vie scolaire.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {foundItems.length === 0 ? (
            <p className="text-sm text-slate-500">Aucun objet en attente pour le moment.</p>
          ) : (
            foundItems.map((f) => (
              <div
                key={f.id}
                className="flex gap-3 rounded-2xl border border-slate-100 bg-white p-3 text-sm shadow-sm"
              >
                <LostFoundPhotoThumb imageUrl={f.imageUrl} className="h-16 w-16 shrink-0" />
                <div className="min-w-0">
                <p className="font-medium text-slate-900">{f.title}</p>
                {f.description && <p className="text-slate-600 mt-1">{f.description}</p>}
                <p className="text-xs text-slate-500 mt-2">
                  {[f.category, f.location].filter(Boolean).join(" · ")}
                  {f.foundDate && ` · trouvé le ${new Date(f.foundDate).toLocaleDateString("fr-FR")}`}
                </p>
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      {myReports.length > 0 && (
        <Card className="admin-data-card border-0">
          <CardHeader>
            <CardTitle className="text-lg">Mes signalements</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {myReports.map((r) => (
              <div key={r.id} className="text-sm border-b border-slate-100 pb-2 last:border-0">
                <p className="font-medium">{r.title}</p>
                <p className="text-xs text-slate-500">
                  {r.student.firstName} {r.student.lastName} — {STATUS_LABEL[r.status] ?? r.status} —{" "}
                  {new Date(r.createdAt).toLocaleDateString("fr-FR")}
                </p>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </PortalPageContent>
  )
}
