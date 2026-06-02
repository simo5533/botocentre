"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { ArrowLeft, Loader2, PackageSearch, Send } from "lucide-react"
import { ProtectedRoute } from "@/frontend/components/ProtectedRoute"
import { Button } from "@/frontend/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/frontend/components/ui/card"
import { Input } from "@/frontend/components/ui/input"
import { Label } from "@/frontend/components/ui/label"
import { LOST_FOUND_CATEGORIES } from "@/lib/lost-found/constants"
import { LostFoundPhotoField } from "@/frontend/components/lost-found/LostFoundPhotoField"
import { LostFoundPhotoThumb } from "@/frontend/components/lost-found/LostFoundPhotoThumb"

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
}

const STATUS_LABEL: Record<string, string> = {
  OPEN: "En cours",
  RETURNED: "Retrouvé / rendu",
  ARCHIVED: "Clôturé",
}

export default function StudentObjetsPerdusPage() {
  const [loading, setLoading] = useState(true)
  const [foundItems, setFoundItems] = useState<FoundItem[]>([])
  const [myReports, setMyReports] = useState<MyReport[]>([])
  const [title, setTitle] = useState("")
  const [description, setDescription] = useState("")
  const [category, setCategory] = useState("")
  const [location, setLocation] = useState("")
  const [contactPhone, setContactPhone] = useState("")
  const [photoDraft, setPhotoDraft] = useState<string | null>(null)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState("")
  const [success, setSuccess] = useState("")

  const load = () =>
    fetch("/api/student/lost-found", { credentials: "include" })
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

  useEffect(() => {
    load()
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setSuccess("")
    setSending(true)
    try {
      const res = await fetch("/api/student/lost-found", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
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
      setSuccess("Votre signalement a été enregistré. Passez à la vie scolaire si vous reconnaissez un objet dans la liste ci-dessous.")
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

  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-gradient-to-br from-white/25 via-sky-50/20 to-blue-50/15 p-4 sm:p-6">
        <div className="max-w-2xl mx-auto space-y-4">
          <Link
            href="/dashboard"
            className="inline-flex items-center text-sm text-blue-700 hover:underline"
          >
            <ArrowLeft className="w-4 h-4 mr-1" />
            Retour au tableau de bord
          </Link>

          <h1 className="text-2xl font-bold flex items-center gap-2 text-slate-900">
            <PackageSearch className="h-7 w-7 text-amber-600" />
            Objets perdus
          </h1>

          {loading ? (
            <div className="flex justify-center py-16">
              <Loader2 className="h-8 w-8 animate-spin text-amber-600" />
            </div>
          ) : (
            <>
              <Card className="border-amber-100 bg-white/90">
                <CardHeader>
                  <CardTitle>J&apos;ai perdu un objet</CardTitle>
                  <CardDescription>
                    Décrivez ce que vous avez perdu. L&apos;équipe pourra vous recontacter.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleSubmit} className="space-y-4">
                    {error && <p className="text-sm text-red-600">{error}</p>}
                    {success && (
                      <p className="text-sm text-green-700 bg-green-50 border border-green-200 rounded-md p-3">
                        {success}
                      </p>
                    )}
                    <div>
                      <Label>Objet (titre court)</Label>
                      <Input
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        placeholder="ex. Casque, montre, cartable…"
                        required
                      />
                    </div>
                    <div>
                      <Label>Description</Label>
                      <textarea
                        className="mt-1 w-full min-h-[90px] rounded-md border border-slate-200 px-3 py-2 text-sm"
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        placeholder="Couleur, marque, où vous l'avez vu pour la dernière fois…"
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
                      <Label>Téléphone (optionnel)</Label>
                      <Input value={contactPhone} onChange={(e) => setContactPhone(e.target.value)} />
                    </div>
                    <LostFoundPhotoField value={photoDraft} onChange={setPhotoDraft} disabled={sending} />
                    <Button type="submit" disabled={sending} className="bg-amber-600 hover:bg-amber-700">
                      {sending ? (
                        <Loader2 className="h-4 w-4 animate-spin mr-2" />
                      ) : (
                        <Send className="h-4 w-4 mr-2" />
                      )}
                      Signaler la perte
                    </Button>
                  </form>
                </CardContent>
              </Card>

              <Card className="bg-white/90">
                <CardHeader>
                  <CardTitle className="text-lg">Objets trouvés à l&apos;école</CardTitle>
                  <CardDescription>
                    Si vous reconnaissez un objet, contactez la vie scolaire ou l&apos;accueil.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  {foundItems.length === 0 ? (
                    <p className="text-sm text-slate-500">Aucun objet en attente pour le moment.</p>
                  ) : (
                    foundItems.map((f) => (
                      <div key={f.id} className="rounded-lg border border-slate-200 p-3 text-sm flex gap-3">
                        <LostFoundPhotoThumb imageUrl={f.imageUrl} className="h-16 w-16 shrink-0" />
                        <div className="min-w-0">
                        <p className="font-medium text-slate-900">{f.title}</p>
                        {f.description && <p className="text-slate-600 mt-1">{f.description}</p>}
                        <p className="text-xs text-slate-500 mt-2">
                          {[f.category, f.location].filter(Boolean).join(" · ")}
                          {f.foundDate &&
                            ` · trouvé le ${new Date(f.foundDate).toLocaleDateString("fr-FR")}`}
                        </p>
                        </div>
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>

              {myReports.length > 0 && (
                <Card className="bg-white/90">
                  <CardHeader>
                    <CardTitle className="text-lg">Mes signalements</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    {myReports.map((r) => (
                      <div key={r.id} className="text-sm border-b border-slate-100 pb-2 last:border-0">
                        <p className="font-medium">{r.title}</p>
                        <p className="text-xs text-slate-500">
                          {STATUS_LABEL[r.status] ?? r.status} —{" "}
                          {new Date(r.createdAt).toLocaleDateString("fr-FR")}
                        </p>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              )}
            </>
          )}
        </div>
      </div>
    </ProtectedRoute>
  )
}
