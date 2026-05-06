"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import Image from "next/image"
import { Mail, Lock, Users } from "lucide-react"
import { Button } from "@/frontend/components/ui/button"
import { Input } from "@/frontend/components/ui/input"
import { Label } from "@/frontend/components/ui/label"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/frontend/components/ui/card"

export default function ParentLoginPage() {
  const router = useRouter()
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")

  useEffect(() => {
    const token = typeof window !== "undefined" ? sessionStorage.getItem("parent-token") : null
    const headers: HeadersInit = token ? { Authorization: `Bearer ${token}` } : {}
    fetch("/api/parent/me", { credentials: "include", headers })
      .then((r) => { if (r.ok) router.replace("/parent/dashboard") })
      .catch(() => {})
  }, [router])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setLoading(true)
    try {
      const res = await fetch("/api/parent/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ email: email.trim(), password }),
      })
      const data = await res.json()
      if (res.ok && data.success) {
        const token = data?.data?.token
        if (token && typeof window !== "undefined") sessionStorage.setItem("parent-token", token)
        router.replace("/parent/dashboard")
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
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 via-blue-50/40 to-blue-50/30 p-4">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-blue-100/50 via-transparent to-transparent pointer-events-none" />
      <Card className="w-full max-w-md relative shadow-xl shadow-blue-500/10 border-blue-100 rounded-2xl overflow-hidden">
        <div className="h-1.5 w-full bg-gradient-to-r from-blue-600 to-blue-700" />
        <CardHeader className="space-y-3 pb-2">
          <div className="flex justify-center">
            <Image
              src="/botoschool-logo-wide.png?v=1"
              alt="BoToSchool"
              width={248}
              height={82}
              className="h-auto w-full max-w-[228px] object-contain"
              priority
            />
          </div>
          <div className="flex items-center gap-3 text-blue-800">
            <div className="rounded-xl bg-blue-100 p-2.5">
              <Users className="h-7 w-7" />
            </div>
            <span className="text-lg font-semibold tracking-tight">Espace parent</span>
          </div>
          <CardTitle className="text-xl pt-2">Connexion</CardTitle>
          <CardDescription className="text-slate-600">
            Consultez l&apos;emploi du temps, les absences et les messages de la classe de votre enfant.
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
                  className="pl-10 h-11 rounded-lg border-slate-200 focus-visible:ring-blue-500/30"
                  required
                  placeholder="parent@exemple.com"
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
                  className="pl-10 h-11 rounded-lg border-slate-200 focus-visible:ring-blue-500/30"
                  required
                />
              </div>
            </div>
            <Button
              type="submit"
              className="w-full h-11 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-medium shadow-sm"
              disabled={loading}
            >
              {loading ? "Connexion…" : "Se connecter"}
            </Button>
            <p className="text-center text-sm text-slate-500 pt-1">
              <Link href="/login" className="text-blue-600 hover:text-blue-700 font-medium hover:underline underline-offset-2">
                Retour à la connexion étudiant
              </Link>
            </p>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}

