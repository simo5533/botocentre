"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import Image from "next/image"
import { motion } from "framer-motion"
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
    <div className="relative flex min-h-dvh items-center justify-center bg-gradient-to-br from-slate-50 via-blue-50/40 to-blue-50/30 p-3 pb-[max(1rem,env(safe-area-inset-bottom))] sm:p-4">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-blue-100/50 via-transparent to-transparent" />
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10 w-full max-w-md"
      >
        <Card className="portal-card w-full overflow-hidden border-blue-100 shadow-xl shadow-blue-500/10">
          <div className="h-1.5 w-full bg-gradient-to-r from-blue-600 to-blue-700" />
          <CardHeader className="space-y-3 pb-2">
            <motion.div
              initial={{ scale: 0.96, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.08 }}
              className="flex justify-center"
            >
              <Image
                src="/botoschool-logo-wide-v1.png"
                alt="BoToSchool"
                width={248}
                height={82}
                className="h-auto w-full max-w-[228px] object-contain"
                priority
              />
            </motion.div>
            <div className="flex items-center gap-3 text-blue-800">
              <div className="rounded-xl bg-blue-100 p-2.5">
                <Users className="h-7 w-7" />
              </div>
              <span className="text-lg font-semibold tracking-tight">Espace parent</span>
            </div>
            <CardTitle className="pt-2 text-xl">Connexion</CardTitle>
            <CardDescription className="text-slate-600">
              Consultez l&apos;emploi du temps, les absences et les messages de la classe de votre enfant.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-5">
              {error && (
                <motion.div
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="rounded-lg border border-red-100 bg-red-50 px-3 py-2.5 text-sm text-red-700"
                  role="alert"
                >
                  {error}
                </motion.div>
              )}
              <div className="space-y-2">
                <Label htmlFor="email" className="text-slate-700">Email</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <Input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="rounded-lg border-slate-200 pl-10 focus-visible:ring-blue-500/30"
                    required
                    placeholder="parent@exemple.com"
                    autoComplete="email"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="password" className="text-slate-700">Mot de passe</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <Input
                    id="password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="rounded-lg border-slate-200 pl-10 focus-visible:ring-blue-500/30"
                    required
                    autoComplete="current-password"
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
              <p className="pt-1 text-center text-sm text-slate-500">
                <Link href="/login" className="font-medium text-blue-600 underline-offset-2 hover:text-blue-700 hover:underline">
                  Retour à la connexion étudiant
                </Link>
              </p>
            </form>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  )
}
