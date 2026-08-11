"use client"

import { useState, type FormEvent } from "react"
import Link from "next/link"
import { motion } from "framer-motion"
import { PortalBrandLogo } from "@/frontend/components/portal/PortalBrandLogo"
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
        if (data?.code === "USE_PROF_LOGIN") {
          setError("Cochez « Professeur » (pas Administration), puis reconnectez-vous.")
          setPortalRole("prof")
          setIsLoading(false)
          return
        }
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
    { id: "admin", label: "Administration" },
    { id: "prof", label: "Professeur" },
    { id: "parent", label: "Parents" },
    { id: "student", label: "Élève" },
  ]

  const emailLabel =
    portalRole === "student"
      ? "Email élève"
      : portalRole === "parent"
        ? "Email parent"
        : portalRole === "prof"
          ? "Email professeur"
          : "Email administrateur"

  return (
    <div className="relative z-10 flex min-h-dvh flex-col items-center justify-center p-3 pb-8 pt-20 sm:p-4 sm:py-10">
      <LoginFeatherBackground />
      {/* Halo mesh discret — pages stratégiques uniquement */}
      <div
        className="pointer-events-none absolute inset-0 z-0 bs-mesh-ambient opacity-90"
        aria-hidden
      />

      <div className="absolute top-3 left-0 right-0 z-20 flex justify-center px-3 sm:top-4 sm:px-4 pointer-events-none">
        <div className="bs-glass pointer-events-auto flex w-full max-w-lg flex-col items-center gap-1.5 rounded-2xl px-3 py-2 sm:w-auto sm:flex-row sm:gap-0 sm:rounded-full sm:py-1.5">
          <MobileBrandBar className="sm:hidden" />
          <SocialLinksBar />
        </div>
      </div>

      {/*
        Une seule animation d'entrée pour toute la carte : les cascades par champ
        retardaient la saisie jusqu'à 0,7 s après l'arrivée sur la page.
      */}
      <motion.div
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22, ease: [0.2, 0.8, 0.2, 1] }}
        className="relative z-10 w-full max-w-lg"
      >
        <Card className="portal-feather-card-no-feather bs-glass bs-depth-3 bs-shine border-[var(--bs-glass-border)]">
          <CardHeader className="space-y-5 pb-6 text-center">
            <div className="flex justify-center">
              <PortalBrandLogo
                className="h-16 w-auto max-w-[88px] sm:h-20 sm:max-w-[104px]"
                priority
              />
            </div>

            <div className="space-y-2">
              <CardTitle className="text-2xl font-bold tracking-tight text-[var(--bs-navy)] sm:text-3xl">
                Connexion
              </CardTitle>
              <CardDescription className="text-base text-[var(--bs-text-secondary)]">
                Accédez à votre espace en quelques secondes.
              </CardDescription>
            </div>
          </CardHeader>

          <CardContent className="space-y-5">
            <div className="rounded-[var(--bs-radius-card)] border border-[var(--bs-border)] bg-[var(--bs-primary-soft)] px-4 py-3 text-left sm:px-5">
              <p className="text-sm leading-relaxed text-[var(--bs-text-secondary)]">
                BotoSchool centralise la scolarité, la communication, l’emploi du temps automatisé et l’ensemble des
                services de votre établissement sur une plateforme unique, fluide et sécurisée.
              </p>
              <p className="mt-2 text-sm leading-relaxed text-[var(--bs-text-secondary)]">
                Connectez-vous pour piloter les élèves, les classes, les attestations et les absences en toute
                simplicité.
              </p>
            </div>

            {/* Error message */}
            {error && (
              <div
                className="rounded-[var(--bs-radius-control)] border border-[var(--bs-danger)]/35 bg-[var(--bs-danger-soft)] p-4"
                role="alert"
                aria-live="assertive"
              >
                <p className="text-sm font-medium text-[var(--bs-danger)]">{error}</p>
              </div>
            )}

            {/* Form */}
            <form onSubmit={handleSubmit} className="space-y-5">
              <fieldset className="space-y-3 rounded-[var(--bs-radius-control)] border border-[var(--bs-border)] bg-[var(--bs-surface-soft)] p-4">
                <legend className="px-1 text-sm font-semibold text-[var(--bs-text-secondary)]">
                  Type de compte
                </legend>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {roleOptions.map(({ id, label }) => (
                    <label
                      key={id}
                      className="flex min-h-11 cursor-pointer items-center gap-3 rounded-[var(--bs-radius-control)] border border-[var(--bs-border)] bg-[var(--bs-surface)] px-3 py-2 transition-colors hover:border-[var(--bs-primary)] has-[[data-state=checked]]:border-[var(--bs-primary)] has-[[data-state=checked]]:bg-[var(--bs-primary-soft)]"
                    >
                      <Checkbox
                        checked={portalRole === id}
                        onCheckedChange={(c) => {
                          if (c === true) setPortalRole(id)
                        }}
                        disabled={isLoading}
                        aria-label={label}
                      />
                      <span className="text-sm font-medium text-[var(--bs-navy)]">{label}</span>
                    </label>
                  ))}
                </div>
              </fieldset>

              {/* Email field */}
              <div className="space-y-2">
                <Label htmlFor="email" className="text-sm font-semibold text-[var(--bs-text-secondary)]">
                  {emailLabel}
                </Label>
                <Input
                  type="email"
                  id="email"
                  name="email"
                  autoComplete="username"
                  inputMode="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="vous@ecole.ma"
                  disabled={isLoading}
                  aria-invalid={Boolean(error)}
                />
              </div>

              {/* Password field */}
              <div className="space-y-2">
                <Label htmlFor="password" className="text-sm font-semibold text-[var(--bs-text-secondary)]">
                  Mot de passe
                </Label>
                <Input
                  type="password"
                  id="password"
                  name="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  disabled={isLoading}
                  aria-invalid={Boolean(error)}
                />
              </div>

              {/* Submit button */}
              <Button type="submit" disabled={isLoading} size="lg" variant="premium" className="w-full text-base">
                {isLoading ? (
                  <>
                    <span
                      className="h-5 w-5 animate-spin rounded-full border-2 border-white/30 border-t-white"
                      aria-hidden
                    />
                    <span>Connexion en cours...</span>
                  </>
                ) : (
                  "Se connecter"
                )}
              </Button>

              {portalRole === "student" && (
                <div className="pt-1 text-center">
                  <p className="mb-2 text-sm text-[var(--bs-text-secondary)]">Pas encore de compte ?</p>
                  <Button type="button" variant="outline" size="lg" className="w-full" asChild>
                    <Link href="/inscription">Ajouter inscription dans l&apos;app</Link>
                  </Button>
                </div>
              )}
            </form>

            {/* Footer info */}
            <p className="pt-2 text-center text-xs text-[var(--bs-text-muted)]">
              Portail sécurisé — BotoSchool
            </p>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  )
}


