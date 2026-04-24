/**
 * Admin Login Page
 * 
 * Login page for administrators (standalone, no sidebar)
 */

"use client"

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Mail, Lock, Shield } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'

export default function AdminLoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

  // Check if already authenticated on mount
  useEffect(() => {
    fetch('/api/admin/auth/me', { credentials: 'include' })
      .then(async (res) => {
        if (res.ok) {
          const data = await res.json()
          if (data.success) {
            // Already authenticated, redirect to dashboard
            window.location.replace('/admin/dashboard')
          }
        }
      })
      .catch(() => {
        // Not authenticated, stay on login page
      })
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

      // Success - show success message briefly then redirect
      setSuccess(true)
      setError('')
      
      if (process.env.NODE_ENV === 'development') {
        console.log('[admin/login] ✅ Login success, redirecting...')
      }
      
      // Hard redirect to ensure cookie is applied before navigation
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
    <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden">
      {/* Background */}
      <div className="absolute inset-0 bg-gradient-to-br from-slate-50 via-emerald-50/30 to-slate-50 pointer-events-none" />
      
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="relative z-10 w-full max-w-md"
      >
        <Card className="border-emerald-200 shadow-xl">
          <CardHeader className="text-center space-y-2">
            <div className="mx-auto w-16 h-16 rounded-full bg-emerald-100 flex items-center justify-center mb-4">
              <Shield className="w-8 h-8 text-emerald-600" />
            </div>
            <CardTitle className="text-2xl font-bold">Administration</CardTitle>
            <CardDescription>
              Connexion au panneau d'administration
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              {success && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-emerald-700 text-sm"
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
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <Input
                    id="email"
                    name="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="scolarite@ecole.ma"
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
                className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed"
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

