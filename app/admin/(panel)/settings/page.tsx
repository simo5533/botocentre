/**
 * Admin Settings Page
 * 
 * Admin profile and settings management
 */

"use client"

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
// import { motion } from 'framer-motion' // Unused
import { 
  User, 
  Mail, 
  Shield, 
  LogOut,
  Save,
  Key,
  MapPin,
  Calendar,
  ClipboardList,
  Plus,
  Trash2,
  Archive,
  GraduationCap,
  Share2,
  Globe,
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/frontend/components/ui/card'
import { PageHeader } from '@/frontend/components/admin-ui'
import { Button } from '@/frontend/components/ui/button'
import { Input } from '@/frontend/components/ui/input'
import { Label } from '@/frontend/components/ui/label'
import { Badge } from '@/frontend/components/ui/badge'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/frontend/components/ui/select'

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
  // Localisation (pays par défaut pour transport)
  const [defaultCountry, setDefaultCountry] = useState<string>('MA')
  const [availableCountries, setAvailableCountries] = useState<{ code: string; name: string }[]>([])
  const [configSaving, setConfigSaving] = useState(false)
  const [configSuccess, setConfigSuccess] = useState('')
  const [configError, setConfigError] = useState('')
  const [currentSchoolYear, setCurrentSchoolYear] = useState('')
  const [computedSchoolYear, setComputedSchoolYear] = useState('')
  const [currentPeriod, setCurrentPeriod] = useState<string>('1')
  const [schoolYearSaving, setSchoolYearSaving] = useState(false)
  const [schoolYearSuccess, setSchoolYearSuccess] = useState('')
  const [schoolYearError, setSchoolYearError] = useState('')
  // Règles d'absences (seuils → libellé, ex. 15 → Conseil de discipline)
  const [absenceRules, setAbsenceRules] = useState<{ minAbsences: number; label: string }[]>([])
  const [newRuleMin, setNewRuleMin] = useState('')
  const [newRuleLabel, setNewRuleLabel] = useState('')
  const [rulesSaving, setRulesSaving] = useState(false)
  const [rulesSuccess, setRulesSuccess] = useState('')
  const [rulesError, setRulesError] = useState('')
  // Archivage effectif (classe → snapshot JSON en base)
  type ClassOption = { id: number; name: string; studentCount: number; annee: string | null; filiere: string | null }
  const [archiveClasses, setArchiveClasses] = useState<ClassOption[]>([])
  const [archiveClassId, setArchiveClassId] = useState<string>('')
  const [archiveSchoolYear, setArchiveSchoolYear] = useState('')
  const [archiveLoading, setArchiveLoading] = useState(false)
  const [archiveError, setArchiveError] = useState('')
  const [archiveSuccess, setArchiveSuccess] = useState('')
  // Validation fin d'année (passage + nouvelle année scolaire auto)
  const [eoyValSaving, setEoyValSaving] = useState(false)
  const [eoyValError, setEoyValError] = useState('')
  const [eoyValSuccess, setEoyValSuccess] = useState('')
  const [showEoyValConfirm, setShowEoyValConfirm] = useState(false)
  const [websiteUrl, setWebsiteUrl] = useState('')
  const [facebookUrl, setFacebookUrl] = useState('')
  const [instagramUrl, setInstagramUrl] = useState('')
  const [socialSaving, setSocialSaving] = useState(false)
  const [socialSuccess, setSocialSuccess] = useState('')
  const [socialError, setSocialError] = useState('')
  // Purge totale données scolaires (élèves, profs, classes…)
  const [purgeConfirmText, setPurgeConfirmText] = useState('')
  const [purgeLoading, setPurgeLoading] = useState(false)
  const [purgeError, setPurgeError] = useState('')
  const [purgeSuccess, setPurgeSuccess] = useState('')

  const canConfigSuper = ['SUPER_ADMIN', 'ADMIN'].includes((admin?.role ?? '').toUpperCase())

  const handlePurgeAllData = async () => {
    setPurgeError('')
    setPurgeSuccess('')
    if (purgeConfirmText !== 'SUPPRIMER_TOUTES_LES_DONNEES') {
      setPurgeError('Tapez exactement : SUPPRIMER_TOUTES_LES_DONNEES')
      return
    }
    if (
      !window.confirm(
        'ATTENTION : cette action efface élèves, parents, professeurs, classes, salles, emplois du temps, notes et paiements. Les comptes ADMIN sont conservés. Continuer ?',
      )
    ) {
      return
    }
    setPurgeLoading(true)
    try {
      const res = await fetch('/api/admin/data/purge-all', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ confirm: 'SUPPRIMER_TOUTES_LES_DONNEES' }),
      })
      const data = await res.json()
      if (data.success) {
        setPurgeSuccess(data.data?.message ?? 'Données supprimées.')
        setPurgeConfirmText('')
      } else {
        setPurgeError(data?.error ?? 'Erreur lors de la suppression.')
      }
    } catch {
      setPurgeError('Erreur réseau.')
    } finally {
      setPurgeLoading(false)
    }
  }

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

  useEffect(() => {
    fetch('/api/admin/config', { credentials: 'include' })
      .then(async (res) => {
        if (res.ok) {
          const data = await res.json()
          if (data.success && data.data) {
            if (data.data.defaultCountry) setDefaultCountry(data.data.defaultCountry)
            if (Array.isArray(data.data.availableCountries)) setAvailableCountries(data.data.availableCountries)
            if (data.data.storedSchoolYear != null) setCurrentSchoolYear(data.data.storedSchoolYear)
            else setCurrentSchoolYear('')
            if (data.data.computedSchoolYear) setComputedSchoolYear(data.data.computedSchoolYear)
            if (data.data.currentPeriod) setCurrentPeriod(data.data.currentPeriod)
            if (Array.isArray(data.data.absenceRules)) setAbsenceRules(data.data.absenceRules)
          }
        }
      })
      .catch(() => {})
  }, [])

  useEffect(() => {
    fetch('/api/admin/social-links', { credentials: 'include' })
      .then(async (res) => {
        if (!res.ok) return
        const data = await res.json()
        if (data.success && data.data) {
          setWebsiteUrl(data.data.websiteUrl ?? '')
          setFacebookUrl(data.data.facebookUrl ?? '')
          setInstagramUrl(data.data.instagramUrl ?? '')
        }
      })
      .catch(() => {})
  }, [])

  useEffect(() => {
    const y = currentSchoolYear.trim() || computedSchoolYear.trim()
    if (!y) return
    setArchiveSchoolYear((prev) => (prev.trim() ? prev : y))
  }, [currentSchoolYear, computedSchoolYear])

  useEffect(() => {
    fetch('/api/admin/classes', { credentials: 'include' })
      .then(async (res) => {
        const data = await res.json()
        if (res.ok && data.success && Array.isArray(data.data)) {
          setArchiveClasses(data.data as ClassOption[])
        }
      })
      .catch(() => {})
  }, [])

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

  const handleSaveSocial = async (e: React.FormEvent) => {
    e.preventDefault()
    setSocialSaving(true)
    setSocialSuccess('')
    setSocialError('')
    try {
      const res = await fetch('/api/admin/social-links', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          websiteUrl: websiteUrl.trim() || null,
          facebookUrl: facebookUrl.trim() || null,
          instagramUrl: instagramUrl.trim() || null,
        }),
      })
      const data = await res.json()
      if (!res.ok || !data.success) {
        setSocialError(data?.error || 'Erreur lors de l\'enregistrement')
        return
      }
      setWebsiteUrl(data.data.websiteUrl ?? '')
      setFacebookUrl(data.data.facebookUrl ?? '')
      setInstagramUrl(data.data.instagramUrl ?? '')
      setSocialSuccess('Liens enregistrés — visibles sur la page de connexion et le portail')
    } catch {
      setSocialError('Erreur réseau')
    } finally {
      setSocialSaving(false)
    }
  }

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault()
    setConfigSaving(true)
    setConfigError('')
    setConfigSuccess('')
    try {
      const res = await fetch('/api/admin/config', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ defaultCountry }),
      })
      const data = await res.json()
      if (!res.ok || !data.success) {
        setConfigError(data?.error || 'Erreur lors de la mise à jour')
        return
      }
      setConfigSuccess('Pays par défaut enregistré. Les villes de transport suivent cette localisation.')
    } catch {
      setConfigError('Erreur réseau.')
    } finally {
      setConfigSaving(false)
    }
  }

  const handleSaveSchoolYear = async (e: React.FormEvent) => {
    e.preventDefault()
    setSchoolYearSaving(true)
    setSchoolYearError('')
    setSchoolYearSuccess('')
    try {
      const res = await fetch('/api/admin/config', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          currentSchoolYear: currentSchoolYear.trim() ? currentSchoolYear.trim() : null,
          currentPeriod: currentPeriod,
        }),
      })
      const data = await res.json()
      if (!res.ok || !data.success) {
        setSchoolYearError(data?.error || 'Erreur lors de la mise à jour')
        return
      }
      if (data.data?.storedSchoolYear != null) setCurrentSchoolYear(data.data.storedSchoolYear)
      else setCurrentSchoolYear('')
      setSchoolYearSuccess('Année scolaire enregistrée. Transport et bulletins utiliseront cette année.')
    } catch {
      setSchoolYearError('Erreur réseau.')
    } finally {
      setSchoolYearSaving(false)
    }
  }

  const handleValidateFinAnnee = async () => {
    setEoyValSaving(true)
    setEoyValError('')
    setEoyValSuccess('')
    try {
      const res = await fetch('/api/admin/config/validate-fin-annee', {
        method: 'POST',
        credentials: 'include',
      })
      const data = await res.json()
      if (!res.ok || !data.success) {
        setEoyValError(
          typeof data?.error === 'string' ? data.error : "Impossible de valider la fin d'année."
        )
        return
      }
      setEoyValSuccess(
        typeof data.data?.message === 'string' ? data.data.message : 'Fin d’année validée.'
      )
      if (data.data?.newSchoolYear) setCurrentSchoolYear(data.data.newSchoolYear)
      setCurrentPeriod('1')
      setShowEoyValConfirm(false)
    } catch {
      setEoyValError('Erreur réseau.')
    } finally {
      setEoyValSaving(false)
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
      admin: { label: 'Administrateur', className: 'bg-blue-100 text-blue-700' },
      scolarite: { label: 'Scolarité', className: 'bg-blue-100 text-blue-700' },
      super_admin: { label: 'Super Admin', className: 'bg-purple-100 text-purple-700' },
      staff: { label: 'Staff', className: 'bg-amber-100 text-amber-700' },
    }
    const variant = variants[role.toLowerCase()] || { label: role, className: 'bg-slate-100 text-slate-700' }
    return <Badge className={variant.className}>{variant.label}</Badge>
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Paramètres"
        subtitle="Gérez votre profil, l'année scolaire et les préférences de l'établissement."
      />

      <Card className="admin-data-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <User className="w-5 h-5 text-blue-600" />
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
              <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg text-blue-700 text-sm">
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
                  <Badge className={admin.isActive ? 'bg-blue-100 text-blue-700' : 'bg-red-100 text-red-700'}>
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
                className="bg-blue-600 hover:bg-blue-700"
              >
                <Save className="w-4 h-4 mr-2" />
                {isSaving ? 'Enregistrement...' : 'Enregistrer les modifications'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Année scolaire */}
      <Card className="border-slate-200/50 bg-white/80 backdrop-blur-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="w-5 h-5 text-blue-600" />
            Année scolaire
          </CardTitle>
          <CardDescription>
            Année scolaire et période courante. En Semestre 1 tout est en S1 ; en Semestre 2 le bulletin S1 est conservé et on travaille sur S2. En Fin d&apos;année on affiche la note globale (tout).
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSaveSchoolYear} className="space-y-4">
            {schoolYearError && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
                {schoolYearError}
              </div>
            )}
            {schoolYearSuccess && (
              <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg text-blue-700 text-sm">
                {schoolYearSuccess}
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="currentSchoolYear">Année scolaire en cours</Label>
                <Input
                  id="currentSchoolYear"
                  value={currentSchoolYear}
                  onChange={(e) => setCurrentSchoolYear(e.target.value)}
                  placeholder={computedSchoolYear || '2024-2025'}
                  className="max-w-[180px] font-mono"
                />
                <p className="text-xs text-slate-500">Format : 2024-2025. Vide = année calculée auto.</p>
              </div>
              <div className="space-y-2">
                <Label>Période courante</Label>
                <Select value={currentPeriod} onValueChange={setCurrentPeriod}>
                  <SelectTrigger className="max-w-[220px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="1">Semestre 1</SelectItem>
                    <SelectItem value="2">Semestre 2</SelectItem>
                    <SelectItem value="fin_annee">Fin d&apos;année (note globale)</SelectItem>
                  </SelectContent>
                </Select>
                <p className="text-xs text-slate-500">Bulletin et contexte selon la période.</p>
              </div>
            </div>
            <Button type="submit" disabled={schoolYearSaving}>
              <Save className="w-4 h-4 mr-2" />
              {schoolYearSaving ? 'Enregistrement…' : 'Enregistrer l\'année scolaire'}
            </Button>
          </form>

          {canConfigSuper && currentPeriod === 'fin_annee' && (
            <div className="mt-6 pt-6 border-t border-slate-200 space-y-3">
              <div className="flex items-start gap-2 text-sm text-slate-800">
                <GraduationCap className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-medium">Valider la fin d&apos;année</p>
                  <p className="text-slate-600 mt-1">
                    Après enregistrement de la période « Fin d&apos;année », ce bouton calcule le passage
                    (moyenne annuelle S1+S2 ≥ 10) ou le redoublement, affecte les classes, enregistre la décision, puis
                    <strong> passe automatiquement l&apos;année scolaire à la suivante</strong> (ex. 2024-2025 → 2025-2026)
                    sans saisir la nouvelle année, remet la période en Semestre 1 et efface les notes pour repartir sur une
                    année neuve. Les comptes élèves, parents et la vue professeur affichent la nouvelle{' '}
                    <span className="whitespace-nowrap">classe / année</span>.
                  </p>
                </div>
              </div>
              {eoyValError && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">{eoyValError}</div>
              )}
              {eoyValSuccess && (
                <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg text-blue-700 text-sm">{eoyValSuccess}</div>
              )}
              {!showEoyValConfirm ? (
                <Button
                  type="button"
                  className="bg-emerald-600 hover:bg-emerald-700"
                  disabled={eoyValSaving}
                  onClick={() => {
                    setEoyValError('')
                    setEoyValSuccess('')
                    setShowEoyValConfirm(true)
                  }}
                >
                  {eoyValSaving ? 'Traitement…' : 'Valider la fin d’année et passer à l’année suivante'}
                </Button>
              ) : (
                <div className="rounded-lg border border-amber-200 bg-amber-50/50 p-4 space-y-3">
                  <p className="text-sm text-amber-950">
                    Confirmer : promotions et redoublements pour l&apos;année{' '}
                    <strong>{currentSchoolYear || computedSchoolYear || '—'}</strong>, passage automatique en{' '}
                    <strong>
                      {(() => {
                        const cur = currentSchoolYear || computedSchoolYear || ''
                        const m = cur.match(/^(\d{4})-(\d{4})$/)
                        return m ? `${m[2]}-${Number(m[2]) + 1}` : 'année suivante'
                      })()}
                    </strong>
                    , toutes les notes supprimées. Cette opération ne peut pas être annulée automatiquement.
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <Button type="button" variant="destructive" onClick={handleValidateFinAnnee} disabled={eoyValSaving}>
                      {eoyValSaving ? 'En cours…' : 'Oui, valider'}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setShowEoyValConfirm(false)}
                      disabled={eoyValSaving}
                    >
                      Annuler
                    </Button>
                  </div>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Archivage des effectifs par classe */}
      <Card className="border-slate-200/50 bg-white/80 backdrop-blur-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Archive className="w-5 h-5 text-blue-600" />
            Archivage des effectifs
          </CardTitle>
          <CardDescription className="space-y-2">
            <span className="block">
              Choisissez une classe puis enregistrez une copie complète des informations des élèves (profil, parent,
              notes, absences, transport, cantine, attestations, etc.) pour l&apos;année indiquée. Les mots de passe ne
              sont pas conservés. Une nouvelle archive pour la même année et la même classe remplace la précédente.
            </span>
            <span className="block text-slate-700">
              Pour consulter les archives enregistrées : menu{' '}
              <Link href="/admin/archives" className="font-medium text-blue-600 hover:underline">
                Archives effectifs
              </Link>
              .
            </span>
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {archiveError && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">{archiveError}</div>
          )}
          {archiveSuccess && (
            <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg text-blue-700 text-sm">{archiveSuccess}</div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Classe</Label>
              <Select
                value={archiveClassId || undefined}
                onValueChange={(v) => setArchiveClassId(v)}
              >
                <SelectTrigger className="max-w-md">
                  <SelectValue placeholder="Choisir une classe" />
                </SelectTrigger>
                <SelectContent>
                  {archiveClasses.length === 0 ? (
                    <SelectItem value="_none" disabled>
                      Aucune classe
                    </SelectItem>
                  ) : (
                    archiveClasses.map((c) => (
                      <SelectItem key={c.id} value={String(c.id)}>
                        {c.name}
                        {c.annee ? ` — ${c.annee}` : ''}
                        {typeof c.studentCount === 'number' ? ` (${c.studentCount} élève${c.studentCount !== 1 ? 's' : ''})` : ''}
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="archiveSchoolYear">Année scolaire à archiver</Label>
              <Input
                id="archiveSchoolYear"
                value={archiveSchoolYear}
                onChange={(e) => setArchiveSchoolYear(e.target.value)}
                placeholder={computedSchoolYear || '2024-2025'}
                className="max-w-[180px] font-mono"
              />
              <p className="text-xs text-slate-500">Format : 2024-2025 (doit correspondre à l&apos;année archivée).</p>
            </div>
          </div>
          <Button
            type="button"
            disabled={archiveLoading || !archiveClassId}
            className="bg-blue-600 hover:bg-blue-700"
            onClick={async () => {
              setArchiveError('')
              setArchiveSuccess('')
              const id = parseInt(archiveClassId, 10)
              if (Number.isNaN(id) || id < 1) {
                setArchiveError('Choisissez une classe valide.')
                return
              }
              const sy = archiveSchoolYear.trim()
              if (!sy || !/^\d{4}-\d{4}$/.test(sy)) {
                setArchiveError('Indiquez une année scolaire valide (ex. 2024-2025).')
                return
              }
              setArchiveLoading(true)
              try {
                const res = await fetch(`/api/admin/classes/${id}/archive-roster`, {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  credentials: 'include',
                  body: JSON.stringify({ schoolYear: sy }),
                })
                const data = await res.json()
                if (!res.ok || !data.success) {
                  setArchiveError(data?.error ?? "Impossible d'enregistrer l'archive.")
                  return
                }
                const msg =
                  typeof data.data?.message === 'string'
                    ? data.data.message
                    : `Archive enregistrée pour l'année ${sy}.`
                setArchiveSuccess(msg)
              } catch {
                setArchiveError('Erreur réseau.')
              } finally {
                setArchiveLoading(false)
              }
            }}
          >
            <Archive className="w-4 h-4 mr-2" />
            {archiveLoading ? 'Enregistrement…' : 'Enregistrer toutes les infos de la classe'}
          </Button>
        </CardContent>
      </Card>

      {/* Règles d'absences (seuils → conseil de discipline, etc.) */}
      <Card className="border-slate-200/50 bg-white/80 backdrop-blur-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ClipboardList className="w-5 h-5 text-blue-600" />
            Règles d&apos;absences
          </CardTitle>
          <CardDescription>
            Définir des seuils d&apos;absences non justifiées et le libellé associé (ex. à partir de 15 → Conseil de discipline). Utilisés pour le filtrage sur la page Absences.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {rulesError && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">{rulesError}</div>
          )}
          {rulesSuccess && (
            <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg text-blue-700 text-sm">{rulesSuccess}</div>
          )}
          <div className="flex flex-wrap items-end gap-2">
            <div className="space-y-1">
              <Label className="text-xs">À partir de (nombre)</Label>
              <Input
                type="number"
                min={0}
                placeholder="15"
                value={newRuleMin}
                onChange={(e) => setNewRuleMin(e.target.value)}
                className="w-24"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Libellé</Label>
              <Input
                placeholder="Conseil de discipline"
                value={newRuleLabel}
                onChange={(e) => setNewRuleLabel(e.target.value)}
                className="w-56"
              />
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                const min = parseInt(newRuleMin, 10)
                if (isNaN(min) || min < 0 || !newRuleLabel.trim()) return
                setAbsenceRules((prev) => [...prev.filter((r) => r.minAbsences !== min), { minAbsences: min, label: newRuleLabel.trim() }].sort((a, b) => a.minAbsences - b.minAbsences))
                setNewRuleMin('')
                setNewRuleLabel('')
              }}
            >
              <Plus className="w-4 h-4 mr-1" /> Ajouter
            </Button>
          </div>
          {absenceRules.length > 0 && (
            <ul className="space-y-2 border border-slate-200 rounded-lg p-3 bg-slate-50/50">
              {absenceRules.map((r) => (
                <li key={r.minAbsences} className="flex items-center justify-between text-sm">
                  <span><strong>≥ {r.minAbsences}</strong> absences non justifiées → {r.label}</span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="text-red-600 hover:text-red-700"
                    onClick={() => setAbsenceRules((prev) => prev.filter((x) => x.minAbsences !== r.minAbsences))}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </li>
              ))}
            </ul>
          )}
          <Button
            type="button"
            disabled={rulesSaving}
            onClick={async () => {
              setRulesSaving(true)
              setRulesError('')
              setRulesSuccess('')
              try {
                const res = await fetch('/api/admin/config', {
                  method: 'PATCH',
                  headers: { 'Content-Type': 'application/json' },
                  credentials: 'include',
                  body: JSON.stringify({ absenceRules }),
                })
                const data = await res.json()
                if (!res.ok) {
                  setRulesError(data?.error ?? 'Erreur lors de l\'enregistrement')
                  return
                }
                setRulesSuccess('Règles enregistrées.')
              } catch {
                setRulesError('Erreur réseau.')
              } finally {
                setRulesSaving(false)
              }
            }}
            className="bg-blue-600 hover:bg-blue-700"
          >
            <Save className="w-4 h-4 mr-2" />
            {rulesSaving ? 'Enregistrement…' : 'Enregistrer les règles'}
          </Button>
        </CardContent>
      </Card>

      {/* Réseaux sociaux et site web */}
      <Card className="border-slate-200/50 bg-white/80 backdrop-blur-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Share2 className="w-5 h-5 text-blue-600" />
            Réseaux sociaux et site web
          </CardTitle>
          <CardDescription>
            Icônes Facebook, Instagram et site web affichées sur la connexion, l&apos;inscription et la barre latérale étudiant
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSaveSocial} className="space-y-4">
            {socialError && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
                {socialError}
              </div>
            )}
            {socialSuccess && (
              <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg text-blue-700 text-sm">
                {socialSuccess}
              </div>
            )}
            <div className="space-y-2">
              <Label className="flex items-center gap-2">
                <Globe className="w-4 h-4 text-slate-500" />
                Site web
              </Label>
              <Input
                value={websiteUrl}
                onChange={(e) => setWebsiteUrl(e.target.value)}
                placeholder="https://www.votre-ecole.ma"
              />
            </div>
            <div className="space-y-2">
              <Label>Facebook</Label>
              <Input
                value={facebookUrl}
                onChange={(e) => setFacebookUrl(e.target.value)}
                placeholder="https://facebook.com/votre.page"
              />
            </div>
            <div className="space-y-2">
              <Label>Instagram</Label>
              <Input
                value={instagramUrl}
                onChange={(e) => setInstagramUrl(e.target.value)}
                placeholder="https://instagram.com/votre.compte"
              />
            </div>
            <Button type="submit" disabled={socialSaving} className="bg-blue-600 hover:bg-blue-700">
              <Save className="w-4 h-4 mr-2" />
              {socialSaving ? 'Enregistrement…' : 'Enregistrer les liens'}
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Localisation (pays pour transport) */}
      <Card className="border-slate-200/50 bg-white/80 backdrop-blur-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MapPin className="w-5 h-5 text-blue-600" />
            Localisation
          </CardTitle>
          <CardDescription>
            Pays utilisé pour le transport et le regroupement par ville (étudiants)
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSaveConfig} className="space-y-4">
            {configError && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
                {configError}
              </div>
            )}
            {configSuccess && (
              <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg text-blue-700 text-sm">
                {configSuccess}
              </div>
            )}
            <div className="space-y-2">
              <Label>Pays par défaut</Label>
              <Select value={defaultCountry} onValueChange={setDefaultCountry}>
                <SelectTrigger className="w-full max-w-xs">
                  <SelectValue placeholder="Choisir un pays" />
                </SelectTrigger>
                <SelectContent>
                  {availableCountries.map(({ code, name }) => (
                    <SelectItem key={code} value={code}>{name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-slate-500">
                Les étudiants verront les villes de ce pays dans le formulaire transport.
              </p>
            </div>
            <Button type="submit" disabled={configSaving} className="bg-blue-600 hover:bg-blue-700">
              <Save className="w-4 h-4 mr-2" />
              {configSaving ? 'Enregistrement...' : 'Enregistrer la localisation'}
            </Button>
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

      {canConfigSuper && (
        <Card className="border-red-300 bg-red-50/40">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-red-700">
              <Trash2 className="w-5 h-5" />
              Zone dangereuse — tout supprimer
            </CardTitle>
            <CardDescription>
              Efface élèves, parents, professeurs, classes, salles, EDT, notes, absences, paiements, etc.
              Conserve les comptes ADMIN / SUPER_ADMIN / SCOLARITE / STAFF.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {purgeError && (
              <div className="p-3 bg-red-100 border border-red-200 rounded-lg text-red-800 text-sm">{purgeError}</div>
            )}
            {purgeSuccess && (
              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-emerald-800 text-sm">
                {purgeSuccess}
              </div>
            )}
            <Label htmlFor="purge-confirm">
              Tapez <code className="text-xs">SUPPRIMER_TOUTES_LES_DONNEES</code> pour confirmer
            </Label>
            <Input
              id="purge-confirm"
              value={purgeConfirmText}
              onChange={(e) => setPurgeConfirmText(e.target.value)}
              placeholder="SUPPRIMER_TOUTES_LES_DONNEES"
              className="max-w-md font-mono text-sm"
              autoComplete="off"
            />
            <Button
              type="button"
              variant="destructive"
              disabled={purgeLoading || purgeConfirmText !== 'SUPPRIMER_TOUTES_LES_DONNEES'}
              onClick={handlePurgeAllData}
            >
              <Trash2 className="w-4 h-4 mr-2" />
              {purgeLoading ? 'Suppression…' : 'Supprimer toutes les données scolaires'}
            </Button>
          </CardContent>
        </Card>
      )}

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

