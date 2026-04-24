"use client"

import type React from "react"

import { useAuth } from "@/context/AuthContext"
import { useRouter } from "next/navigation"
import { useEffect } from "react"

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
      <div 
        className="min-h-screen flex items-center justify-center relative overflow-hidden"
        style={{
          background: "linear-gradient(135deg, #06231D 0%, #0C342C 50%, #06231D 100%)",
        }}
      >
        {/* Animated holographic background */}
        <div className="fixed inset-0 bg-gradient-to-br from-[#06231D] via-[#0C342C] to-[#06231D] pointer-events-none" />
        
        {/* Loading content - Holographic glass card */}
        <div className="relative z-10 text-center glass-card p-12 backdrop-blur-xl">
          <div className="w-16 h-16 border-4 border-[#E3EF26]/30 border-t-[#E3EF26] rounded-full animate-spin mx-auto mb-6 glow-neon" />
          <p className="text-[#E2FBCE] font-semibold text-lg mb-2">Chargement...</p>
          <p className="text-[#E2FBCE]/60 text-sm">Veuillez patienter</p>
        </div>
      </div>
    )
  }

  return isAuthenticated ? <>{children}</> : null
}
