"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { motion } from "framer-motion"
import { Mail, Lock, Users } from "lucide-react"
import { AuthPortalScreen } from "@/frontend/components/portal/AuthPortalScreen"
import { Button } from "@/frontend/components/ui/button"
import { Input } from "@/frontend/components/ui/input"
import { Label } from "@/frontend/components/ui/label"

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
      .then((r) => {
        if (r.ok) router.replace("/parent/dashboard")
      })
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
    <AuthPortalScreen
      spaceLabel="Espace parent"
      spaceIcon={Users}
      description="Consultez l'emploi du temps, les absences et les messages de la classe de votre enfant."
      footer={
        <p className="text-center text-sm text-slate-500">
          <Link href="/login" className="font-medium text-blue-600 underline-offset-2 hover:text-blue-700 hover:underline">
            Retour à la connexion étudiant
          </Link>
        </p>
      }
    >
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
          <Label htmlFor="email" className="text-slate-700">
            Email
          </Label>
          <div className="relative">
            <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="rounded-lg border-slate-200 pl-10"
              required
              placeholder="parent@exemple.com"
              autoComplete="email"
            />
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="password" className="text-slate-700">
            Mot de passe
          </Label>
          <div className="relative">
            <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="rounded-lg border-slate-200 pl-10"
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
      </form>
    </AuthPortalScreen>
  )
}
