"use client"

import { useEffect } from "react"
import { useAuth } from "@/frontend/context/AuthContext"
import { useRouter } from "next/navigation"

export default function HomePage() {
  const { isAuthenticated, isLoading } = useAuth()
  const router = useRouter()

  useEffect(() => {
    if (!isLoading) {
      if (isAuthenticated) {
        // User is authenticated - redirect to dashboard
        router.replace("/dashboard")
      } else {
        // User is not authenticated - redirect to login
        router.replace("/login")
      }
    }
  }, [isAuthenticated, isLoading, router])

  // Show loading while checking authentication
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-white/35 via-sky-50/25 to-blue-50/20">
      <div className="text-center">
        <div className="w-16 h-16 border-4 border-blue-500/30 border-t-blue-500 rounded-full animate-spin mx-auto mb-4" />
        <p className="text-slate-700 font-semibold">Chargement...</p>
      </div>
    </div>
  )
}
