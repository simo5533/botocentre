"use client"

import { useState, type FormEvent, useEffect } from "react"
import Link from "next/link"
import { motion } from "framer-motion"
import Image from "next/image"
import { useAuth } from "@/frontend/context/AuthContext"
import { Button } from "@/frontend/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/frontend/components/ui/card"
import { Checkbox } from "@/frontend/components/ui/checkbox"
import { Input } from "@/frontend/components/ui/input"
import { Label } from "@/frontend/components/ui/label"
import { SocialLinksBar } from "@/frontend/components/SocialLinksBar"
import { MobileBrandBar } from "@/frontend/components/MobileBrandBar"
import { LoginFeatherBackground } from "@/app/LoginFeatherBackground"

type PortalRole = "student" | "parent" | "admin" | "prof"

export default function LoginPage() {
  const { login } = useAuth()
  const [portalRole, setPortalRole] = useState<PortalRole>("student")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState("")
  const [isLoading, setIsLoading] = useState(false)

  // Prevent body scroll when modal is open
  useEffect(() => {
    // Only modify body style on client side to avoid hydration mismatch
    if (typeof window !== 'undefined') {
      const originalOverflow = document.body.style.overflow
      document.body.style.overflow = "hidden"
      return () => {
        document.body.style.overflow = originalOverflow || "unset"
      }
    }
    return () => {
      // No-op cleanup function for SSR case
    }
  }, [])

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setError("")

    if (!email.trim()) {
      setError("Veuillez entrer votre email")
      return
    }

    if (!password.trim()) {
      setError("Veuillez entrer votre mot de passe")
      return
    }

    if (!email.includes("@")) {
      setError("Veuillez entrer un email valide")
      return
    }

    setIsLoading(true)
    setError("")

    try {
      if (portalRole === "student") {
        const result = await login(email, password)

        if (!result.success) {
          if (result.code === "SCOLARITE_ACCOUNT" || result.code === "ADMIN_ACCOUNT") {
            setError(
              "Ce compte correspond à un accès administration. Cochez « Administration » ci-dessus, puis reconnectez-vous.",
            )
            setIsLoading(false)
            return
          }
          setError(result.error || "Erreur lors de la connexion. Vérifiez vos identifiants.")
          setIsLoading(false)
          return
        }
        window.location.assign("/dashboard")
        return
      }

      if (portalRole === "parent") {
        const res = await fetch("/api/parent/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ email: email.trim(), password }),
        })
        const data = await res.json().catch(() => null)
        if (!res.ok || !data?.success) {
          setError(data?.error || "Connexion impossible")
          setIsLoading(false)
          return
        }
        const token = data?.data?.token
        if (token && typeof window !== "undefined") sessionStorage.setItem("parent-token", token)
        window.location.assign("/parent/dashboard")
        return
      }

      if (portalRole === "prof") {
        const res = await fetch("/api/prof/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ email: email.trim(), password }),
        })
        const data = await res.json().catch(() => null)
        if (!res.ok || !data?.success) {
          setError(data?.error || "Connexion impossible")
          setIsLoading(false)
          return
        }
        window.location.assign("/prof/dashboard")
        return
      }

      // admin
      const res = await fetch("/api/admin/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ email: email.trim(), password }),
      })
      const data = await res.json().catch(() => null)
      if (!res.ok || !data?.success) {
        const errorMsg = (data?.error || "Connexion impossible").replace(/\x1b\[[0-9;]*m/g, "")
        setError(errorMsg)
        setIsLoading(false)
        return
      }
      window.location.assign("/admin/dashboard")
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Erreur lors de la connexion. Vérifiez vos identifiants."
      setError(errorMessage)
      setIsLoading(false)
      console.error("[Login] Unexpected error:", err)
    }
  }

  const roleOptions: { id: PortalRole; label: string }[] = [
    { id: "student", label: "Étudiant" },
    { id: "parent", label: "Parent" },
    { id: "admin", label: "Administration" },
    { id: "prof", label: "Professeur" },
  ]

  const emailLabel =
    portalRole === "student"
      ? "Email étudiant"
      : portalRole === "parent"
        ? "Email parent"
        : portalRole === "prof"
          ? "Email professeur"
          : "Email administrateur"

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-transparent p-3 pb-8 pt-20 sm:p-4 sm:py-10">
      <LoginFeatherBackground />

      <div className="absolute inset-0 bg-gradient-to-b from-white/20 via-transparent to-sky-50/30 pointer-events-none" />

      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <motion.div
          animate={{
            scale: [1, 1.1, 1],
            opacity: [0.06, 0.12, 0.06],
            x: [0, 100, 0],
            y: [0, 50, 0],
          }}
          transition={{ duration: 20, repeat: Number.POSITIVE_INFINITY, ease: "easeInOut" }}
          className="absolute top-0 right-0 w-96 h-96 rounded-full blur-3xl bg-[#2563EB]/25"
        />
        <motion.div
          animate={{
            scale: [1, 1.2, 1],
            opacity: [0.04, 0.1, 0.04],
            x: [0, -80, 0],
            y: [0, -60, 0],
          }}
          transition={{ duration: 25, repeat: Number.POSITIVE_INFINITY, ease: "easeInOut", delay: 2 }}
          className="absolute bottom-0 left-0 w-[500px] h-[500px] rounded-full blur-3xl bg-[#1D4ED8]/20"
        />
      </div>

      <div className="absolute top-3 left-0 right-0 z-20 flex justify-center px-3 sm:top-4 sm:px-4 pointer-events-none">
        <div className="pointer-events-auto w-full max-w-lg flex flex-col items-center gap-1.5 rounded-2xl border border-white/80 bg-white/90 px-3 py-2 shadow-sm backdrop-blur-sm sm:w-auto sm:flex-row sm:gap-0 sm:rounded-full sm:py-1.5">
          <MobileBrandBar className="sm:hidden" />
          <SocialLinksBar />
        </div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        className="w-full max-w-lg relative z-10"
      >
        <Card className="border-[#2563EB]/20 shadow-lg bg-white/95 backdrop-blur-sm">
          <CardHeader className="text-center space-y-6 pb-8">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.15 }}
              className="flex justify-center"
            >
              <div className="relative rounded-2xl border border-[#2563EB]/15 bg-white p-4 shadow-md">
                <Image
                  src="/botoschool-logo-wide-v1.png"
                  alt="BoToSchool — Le cerveau digital de votre établissement"
                  width={360}
                  height={112}
                  className="h-auto w-full max-w-[300px] object-contain sm:max-w-[340px]"
                  priority
                />
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.25 }}
              className="space-y-2"
            >
              <CardTitle className="text-2xl font-bold text-slate-900 sm:text-3xl">Connexion</CardTitle>
              <CardDescription className="text-base text-slate-600">
                Accédez à votre espace en quelques secondes.
              </CardDescription>
            </motion.div>
          </CardHeader>

          <CardContent className="space-y-6">
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.12, duration: 0.4 }}
              className="rounded-xl border border-[#2563EB]/12 bg-[#EFF6FF]/80 px-4 py-3 text-left shadow-sm sm:px-5"
            >
              <p className="text-sm leading-relaxed text-slate-700 sm:text-[15px]">
                BoToSchool centralise intelligemment la scolarité, la communication, l’emploi du temps automatisé et
                l’ensemble des services de votre établissement sur une plateforme unique, fluide et sécurisée.
              </p>
              <p className="mt-2.5 text-sm leading-relaxed text-slate-700 sm:text-[15px]">
                Connectez-vous pour piloter les étudiants, les classes, les attestations, les absences et bien plus, en
                toute simplicité.
              </p>
            </motion.div>

            {/* Error message */}
            {error && (
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: -10 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                className="p-4 bg-red-50 border border-red-200 rounded-lg"
              >
                <p className="text-sm font-medium text-red-700" role="alert">
                  {error}
                </p>
              </motion.div>
            )}

            {/* Form */}
            <form onSubmit={handleSubmit} className="space-y-5">
              <motion.div
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.35 }}
                className="space-y-3 rounded-lg border border-[#2563EB]/15 bg-[#EFF6FF] p-4"
              >
                <p className="text-sm font-semibold text-slate-700">Type de compte</p>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2" role="group" aria-label="Type de compte">
                  {roleOptions.map(({ id, label }) => (
                    <label
                      key={id}
                      className="flex cursor-pointer items-center gap-3 rounded-md border border-transparent bg-white/90 px-3 py-2 shadow-sm transition hover:border-[#2563EB]/30 has-[[data-state=checked]]:border-[#2563EB] has-[[data-state=checked]]:bg-[#DBEAFE]"
                    >
                      <Checkbox
                        checked={portalRole === id}
                        onCheckedChange={(c) => {
                          if (c === true) setPortalRole(id)
                        }}
                        disabled={isLoading}
                        aria-label={label}
                        className="border-[#2563EB]/35 data-[state=checked]:border-[#2563EB] data-[state=checked]:bg-[#2563EB] data-[state=checked]:text-white focus-visible:ring-[#2563EB]/40"
                      />
                      <span className="text-sm font-medium text-slate-800">{label}</span>
                    </label>
                  ))}
                </div>
              </motion.div>

              {/* Email field */}
              <motion.div 
                initial={{ opacity: 0, x: -20 }} 
                animate={{ opacity: 1, x: 0 }} 
                transition={{ delay: 0.4 }}
                className="space-y-2"
              >
                <Label htmlFor="email" className="text-sm font-semibold text-slate-700">
                  {emailLabel}
                </Label>
                <Input
                  type="email"
                  id="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="vous@ecole.ma"
                  disabled={isLoading}
                  className="h-11 border-[#2563EB]/25 bg-white focus:border-[#2563EB] focus:ring-[#2563EB]/30"
                />
              </motion.div>

              {/* Password field */}
              <motion.div 
                initial={{ opacity: 0, x: -20 }} 
                animate={{ opacity: 1, x: 0 }} 
                transition={{ delay: 0.5 }}
                className="space-y-2"
              >
                <Label htmlFor="password" className="text-sm font-semibold text-slate-700">
                  Mot de passe
                </Label>
                <Input
                  type="password"
                  id="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  disabled={isLoading}
                  className="h-11 border-[#2563EB]/25 bg-white focus:border-[#2563EB] focus:ring-[#2563EB]/30"
                />
              </motion.div>

              {/* Submit button */}
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.6 }}
              >
                <Button
                  type="submit"
                  disabled={isLoading}
                  className="h-11 w-full bg-[#2563EB] text-base font-semibold text-white shadow-md hover:bg-[#1D4ED8] hover:shadow-lg focus-visible:ring-[#2563EB]"
                  variant="default"
                >
                  {isLoading ? (
                    <>
                      <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      <span>Connexion en cours...</span>
                    </>
                  ) : (
                    "Se connecter"
                  )}
                </Button>
              </motion.div>

              {portalRole === "student" && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.65 }}
                  className="pt-2 text-center"
                >
                  <p className="text-sm text-slate-600 mb-2">Pas encore de compte ?</p>
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full border-[#2563EB]/30 text-[#2563EB] hover:bg-[#EFF6FF]"
                    asChild
                  >
                    <Link href="/inscription">Demande d&apos;inscription étudiant</Link>
                  </Button>
                </motion.div>
              )}
            </form>

            {/* Footer info */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.7 }}
              className="pt-4 text-center"
            >
              <p className="text-xs text-slate-500">Portail sécurisé — BoToSchool</p>
            </motion.div>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  )
}


