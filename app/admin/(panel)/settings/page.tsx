/**
 * Admin Settings Page
 * 
 * Admin profile and settings management
 */

"use client"

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import { 
  User, 
  Mail, 
  Shield, 
  LogOut,
  Save,
  Key
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'

interface AdminProfile {
  id: number
  firstName: string
  lastName: string
  email: string
  role: string
  isActive: boolean
  createdAt: string
}

export default function AdminSettingsPage() {
  const router = useRouter()
  const [admin, setAdmin] = useState<AdminProfile | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  
  // Form state
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')

  useEffect(() => {
    fetch('/api/admin/auth/me', { credentials: 'include' })
      .then(async (res) => {
        if (!res.ok) {
          router.push('/admin/login')
          return
        }
        const data = await res.json()
        if (data.success) {
          setAdmin(data.data.admin)
          setFirstName(data.data.admin.firstName)
          setLastName(data.data.admin.lastName)
        }
      })
      .catch(() => {
        router.push('/admin/login')
      })
      .finally(() => setIsLoading(false))
  }, [router])

  const handleLogout = async () => {
    try {
      await fetch('/api/admin/auth/logout', {
        method: 'POST',
        credentials: 'include',
      })
      router.replace('/admin/login')
    } catch (err) {
      console.error('Logout error:', err)
    }
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSaving(true)
    setError('')
    setSuccess('')

    try {
      const res = await fetch('/api/admin/auth/me', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ firstName, lastName }),
      })

      const data = await res.json()

      if (!res.ok || !data.success) {
        setError(data?.error || 'Erreur lors de la mise à jour')
        return
      }

      setSuccess('Profil mis à jour avec succès')
      if (data.data?.admin) {
        setAdmin(data.data.admin)
      }
    } catch (err) {
      setError('Erreur réseau. Réessayez.')
    } finally {
      setIsSaving(false)
    }
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-slate-600">Chargement...</div>
      </div>
    )
  }

  if (!admin) {
    return null
  }

  const getRoleBadge = (role: string) => {
    const variants: Record<string, { label: string; className: string }> = {
      admin: { label: 'Administrateur', className: 'bg-emerald-100 text-emerald-700' },
      scolarite: { label: 'Scolarité', className: 'bg-blue-100 text-blue-700' },
      super_admin: { label: 'Super Admin', className: 'bg-purple-100 text-purple-700' },
      staff: { label: 'Staff', className: 'bg-amber-100 text-amber-700' },
    }
    const variant = variants[role.toLowerCase()] || { label: role, className: 'bg-slate-100 text-slate-700' }
    return <Badge className={variant.className}>{variant.label}</Badge>
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Paramètres</h1>
        <p className="text-sm text-slate-600 mt-1">
          Gérez votre profil et vos préférences
        </p>
      </div>

      {/* Profile Card */}
      <Card className="border-slate-200/50 bg-white/80 backdrop-blur-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <User className="w-5 h-5 text-emerald-600" />
            Profil Administrateur
          </CardTitle>
          <CardDescription>
            Informations personnelles et paramètres de compte
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSave} className="space-y-6">
            {error && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
                {error}
              </div>
            )}

            {success && (
              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-emerald-700 text-sm">
                {success}
              </div>
            )}

            {/* Admin Info (Read-only) */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 bg-slate-50 rounded-lg">
              <div>
                <Label className="text-xs text-slate-500">Email</Label>
                <div className="flex items-center gap-2 mt-1">
                  <Mail className="w-4 h-4 text-slate-400" />
                  <span className="text-sm font-medium text-slate-900">{admin.email}</span>
                </div>
              </div>
              <div>
                <Label className="text-xs text-slate-500">Rôle</Label>
                <div className="flex items-center gap-2 mt-1">
                  <Shield className="w-4 h-4 text-slate-400" />
                  {getRoleBadge(admin.role)}
                </div>
              </div>
              <div>
                <Label className="text-xs text-slate-500">Statut</Label>
                <div className="mt-1">
                  <Badge className={admin.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}>
                    {admin.isActive ? 'Actif' : 'Inactif'}
                  </Badge>
                </div>
              </div>
              <div>
                <Label className="text-xs text-slate-500">Membre depuis</Label>
                <div className="mt-1">
                  <span className="text-sm text-slate-600">
                    {new Date(admin.createdAt).toLocaleDateString('fr-FR', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric',
                    })}
                  </span>
                </div>
              </div>
            </div>

            {/* Editable Fields */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="firstName">Prénom</Label>
                <Input
                  id="firstName"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  placeholder="Prénom"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="lastName">Nom</Label>
                <Input
                  id="lastName"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  placeholder="Nom"
                  required
                />
              </div>
            </div>

            <div className="flex items-center gap-4">
              <Button
                type="submit"
                disabled={isSaving}
                className="bg-emerald-600 hover:bg-emerald-700"
              >
                <Save className="w-4 h-4 mr-2" />
                {isSaving ? 'Enregistrement...' : 'Enregistrer les modifications'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Security Card */}
      <Card className="border-slate-200/50 bg-white/80 backdrop-blur-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Key className="w-5 h-5 text-amber-600" />
            Sécurité
          </CardTitle>
          <CardDescription>
            Gestion de la sécurité de votre compte
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="p-4 bg-amber-50 border border-amber-200 rounded-lg">
              <p className="text-sm text-amber-800">
                <strong>Note :</strong> La modification du mot de passe doit être effectuée par un super administrateur.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Logout Card */}
      <Card className="border-red-200/50 bg-white/80 backdrop-blur-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-red-600">
            <LogOut className="w-5 h-5" />
            Déconnexion
          </CardTitle>
          <CardDescription>
            Déconnectez-vous de votre session administrateur
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button
            onClick={handleLogout}
            variant="outline"
            className="border-red-200 text-red-600 hover:bg-red-50"
          >
            <LogOut className="w-4 h-4 mr-2" />
            Se déconnecter
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}

