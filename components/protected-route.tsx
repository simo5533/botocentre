"use client"

import type React from "react"
import { useAuth } from "@/context/AuthContext"
import { useRouter } from "next/navigation"
import { useEffect } from "react"
import { motion } from "framer-motion"
import { Loader2 } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"

export function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth()
  const router = useRouter()

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push("/login")
    }
  }, [isAuthenticated, isLoading, router])

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 via-emerald-50/30 to-slate-50 p-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.3 }}
        >
          <Card className="p-8 text-center">
            <CardContent className="space-y-4">
              <Loader2 className="w-8 h-8 animate-spin text-emerald-500 mx-auto" />
              <p className="text-slate-900 font-semibold text-lg">Chargement...</p>
              <p className="text-slate-600 text-sm">Veuillez patienter</p>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    )
  }

  return isAuthenticated ? <>{children}</> : null
}
