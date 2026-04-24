"use client"

import { useState, type FormEvent, useEffect } from "react"
import { useRouter } from "next/navigation"
import { motion } from "framer-motion"
import Image from "next/image"
import { useAuth } from "@/context/AuthContext"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

export default function LoginPage() {
  const router = useRouter()
  const { login } = useAuth()
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState("")
  const [isLoading, setIsLoading] = useState(false)

  // Prevent body scroll when modal is open
  useEffect(() => {
    document.body.style.overflow = "hidden"
    return () => {
      document.body.style.overflow = "unset"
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
      const result = await login(email, password)
      
      if (!result.success) {
        // Handle error from login function
        setError(result.error || "Erreur lors de la connexion. Vérifiez vos identifiants.")
        setIsLoading(false)
        return
      }
      
      // Login successful
      await new Promise(resolve => setTimeout(resolve, 100))
      router.push("/dashboard")
      router.refresh()
    } catch (err) {
      // Fallback error handling (should not reach here with new structure)
      const errorMessage = err instanceof Error ? err.message : "Erreur lors de la connexion. Vérifiez vos identifiants."
      setError(errorMessage)
      setIsLoading(false)
      console.error("[Login] Unexpected error:", err)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden">
      {/* Subtle emerald background gradient */}
      <div className="absolute inset-0 bg-gradient-to-br from-slate-50 via-emerald-50/30 to-slate-50" />
      
      {/* Subtle animated shapes */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <motion.div
          animate={{ 
            scale: [1, 1.1, 1], 
            opacity: [0.03, 0.06, 0.03],
            x: [0, 100, 0],
            y: [0, 50, 0]
          }}
          transition={{ duration: 20, repeat: Number.POSITIVE_INFINITY, ease: "easeInOut" }}
          className="absolute top-0 right-0 w-96 h-96 bg-emerald-400 rounded-full blur-3xl"
        />
        <motion.div
          animate={{ 
            scale: [1, 1.2, 1], 
            opacity: [0.02, 0.05, 0.02],
            x: [0, -80, 0],
            y: [0, -60, 0]
          }}
          transition={{ duration: 25, repeat: Number.POSITIVE_INFINITY, ease: "easeInOut", delay: 2 }}
          className="absolute bottom-0 left-0 w-[500px] h-[500px] bg-emerald-300 rounded-full blur-3xl"
        />
      </div>

      {/* Main content - Professional emerald card */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        className="w-full max-w-lg relative z-10"
      >
        <Card className="border-emerald-200/50 shadow-lg">
          <CardHeader className="text-center space-y-6 pb-8">
            {/* EMSI Logo */}
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.2 }}
              className="flex justify-center"
            >
              <div className="relative p-4 bg-white/60 backdrop-blur-sm rounded-2xl border border-emerald-100 shadow-md">
                <Image
                  src="/emsi-logo.png"
                  alt="EMSI Logo"
                  width={180}
                  height={60}
                  className="h-14 w-auto object-contain"
                  priority
                />
              </div>
            </motion.div>

            {/* Title */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="space-y-2"
            >
              <CardTitle className="text-3xl font-bold text-slate-900">
                Assistant Scolarité
              </CardTitle>
              <CardDescription className="text-base text-slate-600">
                Connexion au portail étudiant EMSI
              </CardDescription>
            </motion.div>
          </CardHeader>

          <CardContent className="space-y-6">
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
              {/* Email field */}
              <motion.div 
                initial={{ opacity: 0, x: -20 }} 
                animate={{ opacity: 1, x: 0 }} 
                transition={{ delay: 0.4 }}
                className="space-y-2"
              >
                <Label htmlFor="email" className="text-sm font-semibold text-slate-700">
                  Email étudiant
                </Label>
                <Input
                  type="email"
                  id="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="vous@ecole.ma"
                  disabled={isLoading}
                  className="h-11 bg-white border-emerald-200 focus:border-emerald-400 focus:ring-emerald-400"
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
                  className="h-11 bg-white border-emerald-200 focus:border-emerald-400 focus:ring-emerald-400"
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
                  className="w-full h-11 text-base font-semibold"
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
            </form>

            {/* Footer info */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.7 }}
              className="pt-4 text-center"
            >
              <p className="text-xs text-slate-500">
                Portail sécurisé - École Marocaine des Sciences de l'Ingénieur
              </p>
            </motion.div>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  )
}
