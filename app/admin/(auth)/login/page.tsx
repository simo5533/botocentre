/**
 * Admin Login Page — panneau d'administration BotoSchool
 */

"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { motion } from "framer-motion"
import { Mail, Lock, Shield } from "lucide-react"
import { AuthPortalScreen } from "@/frontend/components/portal/AuthPortalScreen"
import { Button } from "@/frontend/components/ui/button"
import { Input } from "@/frontend/components/ui/input"
import { Label } from "@/frontend/components/ui/label"

export default function AdminLoginPage() {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState("")
  const [success, setSuccess] = useState(false)

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const res = await fetch("/api/admin/auth/me", {
          credentials: "include",
          cache: "no-store",
        })
        if (res.ok) {
          const data = await res.json()
          if (data.success && data.data?.admin) {
            window.location.assign("/admin/dashboard")
          }
        }
      } catch {
        // Rester sur la page
      }
    }
    checkAuth()
  }, [])

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const emailValue = email.trim()
    if (!emailValue) {
      setError("Veuillez entrer votre email")
      return
    }
    if (!password) {
      setError("Veuillez entrer votre mot de passe")
      return
    }

    setIsLoading(true)
    setError("")
    setSuccess(false)

    try {
      const res = await fetch("/api/admin/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ email: emailValue, password }),
      })
      const data = await res.json().catch(() => null)

      if (!res.ok || !data?.success) {
        const msg = data?.error ?? "Connexion impossible"
        if (data?.code === "USE_PROF_LOGIN") {
          setError("Ce compte est un compte professeur. Utilisez /prof/login.")
        } else {
          setError(String(msg).replace(/\x1b\[[0-9;]*m/g, ""))
        }
        setIsLoading(false)
        return
      }

      setSuccess(true)
      window.location.assign("/admin/dashboard")
    } catch {
      setError("Erreur réseau. Réessayez.")
      setIsLoading(false)
    }
  }

  return (
    <AuthPortalScreen
      spaceLabel="Administration"
      spaceIcon={Shield}
      description="Connectez-vous au panneau d'administration BotoSchool pour piloter les cours de soutien."
      footer={
        <p className="text-center text-sm text-slate-500">
          <Link href="/secretaire/login" className="font-medium text-blue-600 hover:underline">
            Espace secrétariat
          </Link>
          {" · "}
          <Link href="/login" className="font-medium text-blue-600 hover:underline">
            Connexion élève
          </Link>
        </p>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {success && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-lg border border-blue-200 bg-blue-50 p-3 text-sm text-blue-900"
          >
            Connexion réussie. Redirection…
          </motion.div>
        )}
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
          <Label htmlFor="email">Email administrateur</Label>
          <div className="relative">
            <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@ecole.ma"
              className="admin-filter-input pl-10"
              required
              autoComplete="email"
            />
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="password">Mot de passe</Label>
          <div className="relative">
            <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="admin-filter-input pl-10"
              required
              autoComplete="current-password"
            />
          </div>
        </div>
        <Button type="submit" className="w-full" size="lg" disabled={isLoading || success}>
          {isLoading ? "Connexion…" : success ? "Redirection…" : "Se connecter"}
        </Button>
      </form>
    </AuthPortalScreen>
  )
}
