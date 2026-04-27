/**
 * Admin Login Page
 * 
 * Login page for administrators (standalone, no sidebar)
 */

"use client"

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import Image from "next/image"
import { Mail, Lock, Shield } from 'lucide-react'
import { Button } from '@/frontend/components/ui/button'
import { Input } from '@/frontend/components/ui/input'
import { Label } from '@/frontend/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/frontend/components/ui/card'

export default function AdminLoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

  // Check if already authenticated on mount and on pathname changes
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
            window.location.assign('/admin/dashboard')
          }
        }
      } catch (err) {
        // Not authenticated, stay on login page
        if (process.env.NODE_ENV === 'development') {
          console.log('[admin/login] Not authenticated:', err)
        }
      }
    }

    checkAuth()
    
    // Also check auth when pathname changes (e.g., after navigation)
    const handlePathChange = () => {
      if (typeof window !== 'undefined' && window.location.pathname === '/admin/login') {
        checkAuth()
      }
    }
    
    // Listen for popstate (back/forward navigation)
    window.addEventListener('popstate', handlePathChange)
    
    return () => {
      window.removeEventListener('popstate', handlePathChange)
    }
  }, [])

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    
    // Use controlled state values
    const emailValue = email.trim()
    const passwordValue = password
    
    // Validation
    if (!emailValue) {
      setError('Veuillez entrer votre email')
      return
    }
    
    if (!passwordValue) {
      setError('Veuillez entrer votre mot de passe')
      return
    }
    
    if (!emailValue.includes('@')) {
      setError('Email invalide')
      return
    }
    
    setIsLoading(true)
    setError('')
    setSuccess(false)

    if (process.env.NODE_ENV === 'development') {
      console.log('[admin/login] Submit clicked', { email: emailValue })
    }

    try {
      const res = await fetch('/api/admin/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ email: emailValue, password: passwordValue }),
      })
      
      if (process.env.NODE_ENV === 'development') {
        console.log('[admin/login] Response status', res.status)
      }
      
      const data = await res.json().catch(() => null)

      if (process.env.NODE_ENV === 'development') {
        console.log('[admin/login] Response data', { ok: res.ok, success: data?.success })
      }

      if (!res.ok || !data?.success) {
        const errorMsg = data?.error || 'Connexion impossible'
        const cleanError = errorMsg.replace(/\x1b\[[0-9;]*m/g, '')
        setError(cleanError)
        setIsLoading(false)
        if (process.env.NODE_ENV === 'development') {
          console.error('[admin/login] Login failed', { status: res.status, error: cleanError })
        }
        return
      }

      setSuccess(true)
      setError('')
      try {
        const verifyRes = await fetch('/api/admin/auth/me', {
          method: 'GET',
          credentials: 'include',
          cache: 'no-store',
        })
        if (verifyRes.ok) {
          const verifyData = await verifyRes.json()
          if (verifyData.success && verifyData.data?.admin) {
            window.location.assign('/admin/dashboard')
            return
          }
        }
      } catch {
        // ignore
      }
      window.location.assign('/admin/dashboard')
    } catch (err) {
      if (process.env.NODE_ENV === 'development') {
        console.error('[admin/login] Error:', err)
      }
      setError('Erreur réseau. Réessayez.')
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-6 p-4 py-10 relative overflow-hidden">
      <div className="absolute inset-0 bg-[#EFF6FF] pointer-events-none" />
      <div className="absolute inset-0 bg-gradient-to-br from-white via-[#EFF6FF] to-slate-50/80 pointer-events-none" />

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="relative z-10 w-full max-w-md rounded-2xl border border-[#2563EB]/15 bg-[#EFF6FF]/90 px-4 py-4 text-center text-sm leading-relaxed text-slate-700 shadow-sm backdrop-blur-sm sm:px-5"
      >
        <p>
          BoToSchool centralise intelligemment la scolarité, la communication, l’emploi du temps automatisé et l’ensemble
          des services de votre établissement sur une plateforme unique, fluide et sécurisée.
        </p>
        <p className="mt-3">
          Connectez-vous pour piloter les étudiants, les classes, les attestations, les absences et bien plus, en toute
          simplicité.
        </p>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="relative z-10 w-full max-w-2xl"
      >
        <Card className="border-[#2563EB]/20 bg-white/95 shadow-xl backdrop-blur-sm">
          <CardHeader className="space-y-4 text-center">
            <div className="mx-auto flex w-full max-w-[min(100%,42rem)] justify-center rounded-2xl border border-[#2563EB]/15 bg-white p-6 shadow-sm">
              <Image
                src="/botoschool-logo.png"
                alt="BoToSchool"
                width={1200}
                height={360}
                className="h-auto w-full max-h-60 object-contain sm:max-h-72"
                priority
                sizes="(max-width: 640px) 96vw, 42rem"
                unoptimized
              />
            </div>
            <div className="mx-auto mb-1 flex h-14 w-14 items-center justify-center rounded-full bg-[#DBEAFE]">
              <Shield className="h-7 w-7 text-[#2563EB]" aria-hidden />
            </div>
            <CardTitle className="text-2xl font-bold text-slate-900">Administration</CardTitle>
            <CardDescription>Connexion au panneau d&apos;administration BoToSchool</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              {success && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="rounded-lg border border-[#2563EB]/20 bg-[#DBEAFE] p-3 text-sm text-slate-800"
                >
                  <p className="font-medium mb-1">Connexion réussie</p>
                  <p>Redirection en cours...</p>
                </motion.div>
              )}
              
              {error && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm"
                >
                  <p className="font-medium mb-1">Erreur de connexion</p>
                  <p>{error}</p>
                  <p className="text-xs mt-2 text-red-600">
                    💡 Vérifiez que vous utilisez : <strong>scolarite@ecole.ma</strong> / <strong>admin123</strong>
                  </p>
                </motion.div>
              )}

              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#2563EB]" />
                  <Input
                    id="email"
                    name="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="scolarite@ecole.ma"
                    className="border-[#2563EB]/25 pl-10 focus-visible:border-[#2563EB] focus-visible:ring-[#2563EB]/30"
                    required
                    autoComplete="email"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="password">Mot de passe</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#2563EB]" />
                  <Input
                    id="password"
                    name="password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="border-[#2563EB]/25 pl-10 focus-visible:border-[#2563EB] focus-visible:ring-[#2563EB]/30"
                    required
                    autoComplete="current-password"
                  />
                </div>
              </div>

              <Button
                type="submit"
                className="w-full bg-[#2563EB] text-white shadow-md hover:bg-[#1D4ED8] hover:shadow-lg focus-visible:ring-[#2563EB] disabled:cursor-not-allowed disabled:opacity-50"
                size="lg"
                disabled={isLoading || success}
              >
                {isLoading ? (
                  <span className="flex items-center gap-2">
                    <span className="animate-spin">⏳</span>
                    Connexion...
                  </span>
                ) : success ? (
                  'Redirection...'
                ) : (
                  'Se connecter'
                )}
              </Button>
            </form>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  )
}

