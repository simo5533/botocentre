"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { ArrowLeft, Loader2, Send } from "lucide-react"
import { Button } from "@/frontend/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/frontend/components/ui/card"
import { Input } from "@/frontend/components/ui/input"
import { Label } from "@/frontend/components/ui/label"

interface Child {
  id: number
  firstName: string
  lastName: string
}

export default function ParentReclamationPage() {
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
      setSuccess("Votre réclamation a été enregistrée. Un e-mail de confirmation vous a été envoyé si la messagerie est configurée.")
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
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/20 to-slate-50 p-6">
      <div className="max-w-lg mx-auto space-y-4">
        <Link href="/parent/dashboard" className="inline-flex items-center text-sm text-blue-700 hover:underline">
          <ArrowLeft className="w-4 h-4 mr-1" />
          Retour au tableau de bord
        </Link>
        <Card>
          <CardHeader>
            <CardTitle>Réclamation</CardTitle>
            <CardDescription>
              Votre message est transmis à l&apos;équipe scolaire par e-mail. Vous recevez un accusé de réception sur
              votre adresse de connexion parent.
            </CardDescription>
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
                  className="mt-1 w-full rounded-md border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <Button type="submit" disabled={sending || children.length === 0} className="gap-2">
                {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                Envoyer
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
