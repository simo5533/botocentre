"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { Loader2, Send } from "lucide-react"
import { PortalPageContent } from "@/frontend/components/portal/PortalPageContent"
import { Button } from "@/frontend/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/frontend/components/ui/card"
import { Input } from "@/frontend/components/ui/input"
import { Label } from "@/frontend/components/ui/label"

interface Child {
  id: number
  firstName: string
  lastName: string
}

export default function ParentCommunicationPage() {
  const router = useRouter()
  const [children, setChildren] = useState<Child[]>([])
  const [loading, setLoading] = useState(true)
  const [studentId, setStudentId] = useState("")
  const [subject, setSubject] = useState("")
  const [message, setMessage] = useState("")
  const [sending, setSending] = useState(false)
  const [error, setError] = useState("")
  const [success, setSuccess] = useState("")

  const parentAuthHeaders = (): HeadersInit => {
    if (typeof window === "undefined") return {}
    const token = sessionStorage.getItem("parent-token")
    return token ? { Authorization: `Bearer ${token}` } : {}
  }

  useEffect(() => {
    fetch("/api/parent/me", { credentials: "include", headers: parentAuthHeaders() })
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
      })
      .catch(() => router.replace("/parent/login"))
      .finally(() => setLoading(false))
  }, [router])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setSuccess("")
    const sid = parseInt(studentId, 10)
    if (!Number.isFinite(sid) || sid < 1) {
      setError("Choisissez un enfant.")
      return
    }
    setSending(true)
    try {
      const res = await fetch("/api/parent/reclamations", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json", ...parentAuthHeaders() },
        body: JSON.stringify({ studentId: sid, subject: subject.trim(), message: message.trim() }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setError(data?.error || "Envoi impossible")
        return
      }
      setSuccess("Votre message a été enregistré. Un e-mail de confirmation vous a été envoyé si la messagerie est configurée.")
      setSubject("")
      setMessage("")
    } catch {
      setError("Erreur réseau")
    } finally {
      setSending(false)
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-[50vh] flex-col items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
      </div>
    )
  }

  return (
    <PortalPageContent
      title="Communication"
      subtitle="Votre message est transmis à l'équipe scolaire par e-mail. Vous recevez un accusé de réception sur votre adresse de connexion parent."
      backHref="/parent/dashboard"
      backLabel="Retour au tableau de bord"
    >
      <Card className="rounded-xl border-slate-200/80 shadow-sm">
        <CardHeader>
          <CardTitle>Nouveau message</CardTitle>
          <CardDescription>Contactez l&apos;établissement pour toute question ou demande.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && <p className="text-sm text-red-600">{error}</p>}
            {success && (
              <p className="rounded-md border border-green-200 bg-green-50 p-3 text-sm text-green-700">{success}</p>
            )}
            <div>
              <Label>Enfant concerné</Label>
              <select
                className="mt-1 h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"
                value={studentId}
                onChange={(e) => setStudentId(e.target.value)}
                required
              >
                <option value="">— Choisir —</option>
                {children.map((c) => (
                  <option key={c.id} value={String(c.id)}>
                    {c.firstName} {c.lastName}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <Label htmlFor="subj">Objet</Label>
              <Input id="subj" value={subject} onChange={(e) => setSubject(e.target.value)} required maxLength={300} className="mt-1" />
            </div>
            <div>
              <Label htmlFor="msg">Message</Label>
              <textarea
                id="msg"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                required
                rows={6}
                className="mt-1 w-full min-h-[140px] resize-y rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
              />
            </div>
            <Button type="submit" disabled={sending || children.length === 0} className="gap-2">
              {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              Envoyer
            </Button>
          </form>
        </CardContent>
      </Card>
    </PortalPageContent>
  )
}
