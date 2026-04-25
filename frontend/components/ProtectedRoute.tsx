"use client"

import type React from "react"

import { useAuth } from "@/context/AuthContext"
import { useRouter } from "next/navigation"
import { useEffect } from "react"

export function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth()
  const router = useRouter()

  useEffect(() => {
    // Only redirect if we're sure the user is not authenticated (after loading completes)
    if (!isLoading && !isAuthenticated) {
      router.push("/login")
    }
  }, [isAuthenticated, isLoading, router])

  // If authenticated (even if still loading), show content immediately
  // This prevents blank page on navigation
  if (isAuthenticated) {
    return <>{children}</>
  }

  // Show loading only if not authenticated and still loading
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

  // Not authenticated and loading complete - show redirect message
  // useEffect will handle the redirect
  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="text-center">
        <div className="w-16 h-16 border-4 border-blue-500/30 border-t-blue-500 rounded-full animate-spin mx-auto mb-4" />
        <p className="text-slate-700 font-semibold">Redirection...</p>
      </div>
    </div>
  )
}
