/**
 * Connexion secrétariat : utilise l'API admin. Les comptes secrétaires (rôle SCOLARITE)
 * sont créés par l'admin dans Admin → Personnel.
 */

"use client"

import { useState, useEffect } from "react"
import { motion } from "framer-motion"
import Image from "next/image"
import { Mail, Lock, FileText } from "lucide-react"
import { Button } from "@/frontend/components/ui/button"
import { Input } from "@/frontend/components/ui/input"
import { Label } from "@/frontend/components/ui/label"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/frontend/components/ui/card"
import Link from "next/link"

export default function SecretaireLoginPage() {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState("")
  const [success, setSuccess] = useState(false)

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const res = await fetch("/api/admin/auth/me", { credentials: "include", cache: "no-store" })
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
    const passwordValue = password
    if (!emailValue || !passwordValue) {
      setError("Email et mot de passe requis.")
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
        body: JSON.stringify({ email: emailValue, password: passwordValue }),
      })
      const data = await res.json().catch(() => null)

      if (!res.ok || !data?.success) {
        const msg = data?.error ?? "Connexion impossible"
        if (data?.code === "USE_PROF_LOGIN") {
          setError("Ce compte est un compte professeur. Utilisez la page Connexion professeur.")
        } else {
          setError(msg.replace(/\x1b\[[0-9;]*m/g, ""))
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
    <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-br from-slate-50 via-blue-50/30 to-slate-50 pointer-events-none" />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="relative z-10 w-full max-w-md"
      >
        <Card className="border-blue-200 shadow-xl">
          <CardHeader className="space-y-4 text-center">
            <div className="mx-auto flex justify-center rounded-2xl border border-blue-100 bg-white p-3 shadow-sm">
              <Image
                src="/botoschool-logo-wide-v1.png"
                alt="BoToSchool"
                width={248}
                height={82}
                className="h-auto w-full max-w-[228px] object-contain"
                priority
              />
            </div>
            <div className="mx-auto mb-1 flex h-14 w-14 items-center justify-center rounded-full bg-blue-100">
              <FileText className="h-7 w-7 text-blue-600" />
            </div>
            <CardTitle className="text-2xl font-bold">Espace Secrétariat</CardTitle>
            <CardDescription>
              Connexion avec un compte créé par l&apos;administrateur (Personnel → Secrétaire)
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              {success && (
                <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg text-blue-700 text-sm">
                  Connexion réussie. Redirection…
                </div>
              )}
              {error && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
                  {error}
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <Input
                    id="email"
                    name="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="secrétaire@ecole.ma"
                    className="pl-10"
                    required
                    autoComplete="email"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">Mot de passe</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <Input
                    id="password"
                    name="password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="pl-10"
                    required
                    autoComplete="current-password"
                  />
                </div>
              </div>

              <Button
                type="submit"
                className="w-full bg-blue-600 hover:bg-blue-700"
                size="lg"
                disabled={isLoading || success}
              >
                {isLoading ? "Connexion…" : success ? "Redirection…" : "Se connecter"}
              </Button>
            </form>
            <p className="text-center text-sm text-slate-500 mt-4">
              <Link href="/admin/login" className="text-blue-600 hover:underline">
                Connexion administrateur
              </Link>
            </p>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  )
}


