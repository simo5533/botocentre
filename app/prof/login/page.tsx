"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import Image from "next/image"
import { Mail, Lock, GraduationCap } from "lucide-react"
import { Button } from "@/frontend/components/ui/button"
import { Input } from "@/frontend/components/ui/input"
import { Label } from "@/frontend/components/ui/label"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/frontend/components/ui/card"

export default function ProfLoginPage() {
  const router = useRouter()
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")

  useEffect(() => {
    fetch("/api/prof/auth/me", { credentials: "include" })
      .then((r) => { if (r.ok) router.replace("/prof/dashboard") })
      .catch(() => {})
  }, [router])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setLoading(true)
    try {
      const res = await fetch("/api/prof/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ email: email.trim(), password }),
      })
      const data = await res.json()
      if (res.ok && data.success) {
        router.replace("/prof/dashboard")
        return
      }
      setError(data?.error || "Connexion impossible")
    } catch {
      setError("Erreur réseau")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 via-blue-50/30 to-slate-50 p-4">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-blue-100/40 via-transparent to-transparent" />
      <Card className="relative w-full max-w-md overflow-hidden rounded-2xl border-blue-100 shadow-xl">
        <div className="h-1.5 w-full bg-gradient-to-r from-blue-600 to-blue-700" />
        <CardHeader className="space-y-3 pb-2">
          <div className="flex justify-center">
            <Image
              src="/botoschool-logo-wide-v1.png"
              alt="BoToSchool"
              width={248}
              height={82}
              className="h-auto w-full max-w-[228px] object-contain"
              priority
            />
          </div>
          <div className="flex items-center gap-3 text-blue-800">
            <div className="rounded-xl bg-blue-100 p-2.5">
              <GraduationCap className="h-7 w-7" />
            </div>
            <span className="text-lg font-semibold tracking-tight">Espace professeur</span>
          </div>
          <CardTitle className="text-xl pt-2">Connexion</CardTitle>
          <CardDescription className="text-slate-600">
            Connectez-vous avec le compte créé dans la gestion du personnel (Admin).
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-5">
            {error && (
              <div className="rounded-lg bg-red-50 border border-red-100 px-3 py-2.5 text-sm text-red-700">
                {error}
              </div>
            )}
            <div className="space-y-2">
              <Label htmlFor="email" className="text-slate-700">Email</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="h-11 rounded-lg border-slate-200 pl-10 focus-visible:ring-blue-500/30"
                  required
                  placeholder="prof@ecole.ma"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="password" className="text-slate-700">Mot de passe</Label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <Input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="h-11 rounded-lg border-slate-200 pl-10 focus-visible:ring-blue-500/30"
                  required
                />
              </div>
            </div>
            <Button
              type="submit"
              className="h-11 w-full rounded-lg bg-blue-600 font-medium text-white shadow-sm hover:bg-blue-700"
              disabled={loading}
            >
              {loading ? "Connexion…" : "Se connecter"}
            </Button>
            <p className="text-center text-sm text-slate-500 pt-1">
              <Link href="/login" className="font-medium text-blue-600 underline-offset-2 hover:text-blue-700 hover:underline">
                Retour à la connexion étudiant
              </Link>
            </p>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}


