/**
 * Admin Root Page
 * 
 * Redirects to /admin/dashboard if authenticated, else /admin/login
 * Uses client-side check for better session detection
 */

"use client"

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'

export default function AdminPage() {
  const router = useRouter()

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const res = await fetch('/api/admin/auth/me', {
          credentials: 'include',
          cache: 'no-store', // Always check fresh session
        })
        
        if (res.ok) {
          const data = await res.json()
          if (data.success && data.data?.admin) {
            router.replace('/admin/dashboard')
            return
          }
        }

        // Not authenticated - redirect to login
        router.replace('/admin/login')
      } catch (err) {
        // Error checking auth - redirect to login
        router.replace('/admin/login')
      }
    }

    checkAuth()
  }, [router])

  // Show loading while checking authentication
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 via-blue-50/30 to-slate-50">
      <div className="text-center">
        <div className="w-16 h-16 border-4 border-blue-500/30 border-t-blue-500 rounded-full animate-spin mx-auto mb-4" />
        <p className="text-slate-700 font-semibold">Vérification de la session...</p>
      </div>
    </div>
  )
}

