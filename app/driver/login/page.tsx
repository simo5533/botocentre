"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import Image from "next/image"
import { Mail, Lock, Bus } from "lucide-react"
import { Button } from "@/frontend/components/ui/button"
import { Input } from "@/frontend/components/ui/input"
import { Label } from "@/frontend/components/ui/label"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/frontend/components/ui/card"

export default function DriverLoginPage() {
  const router = useRouter()
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")

  useEffect(() => {
    fetch("/api/driver/auth/me", { credentials: "include" })
      .then((r) => { if (r.ok) router.replace("/driver/transport") })
      .catch(() => {})
  }, [router])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setLoading(true)
    try {
      const res = await fetch("/api/driver/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ email: email.trim(), password }),
      })
      const data = await res.json()
      if (res.ok && data.success) {
        router.replace("/driver/transport")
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
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 via-amber-50/30 to-slate-50 p-4">
      <Card className="relative w-full max-w-md overflow-hidden rounded-2xl border-amber-100 shadow-xl">
        <div className="h-1.5 w-full bg-gradient-to-r from-amber-500 to-amber-600" />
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
          <div className="flex items-center gap-3 text-amber-900">
            <div className="rounded-xl bg-amber-100 p-2.5">
              <Bus className="h-7 w-7" />
            </div>
            <span className="text-lg font-semibold tracking-tight">Espace chauffeur</span>
          </div>
          <CardTitle className="text-xl pt-2">Connexion</CardTitle>
          <CardDescription className="text-slate-600">
            Compte créé dans Personnel (rôle Chauffeur). Le GPS partage uniquement la position du bus.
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
              <Label htmlFor="email">Email</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <Input id="email" type="email" className="pl-10" value={email} onChange={(e) => setEmail(e.target.value)} required />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Mot de passe</Label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <Input id="password" type="password" className="pl-10" value={password} onChange={(e) => setPassword(e.target.value)} required />
              </div>
            </div>
            <Button type="submit" className="w-full bg-amber-600 hover:bg-amber-700" disabled={loading}>
              {loading ? "Connexion…" : "Se connecter"}
            </Button>
            <p className="text-center text-xs text-slate-500">
              <Link href="/" className="underline hover:text-slate-700">Retour à l&apos;accueil</Link>
            </p>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
