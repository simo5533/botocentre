/**
 * Admin Attestations Management Page
 * 
 * Queue view and workflow management for attestations
 */

"use client"

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import {
  FileText,
  Clock,
  CheckCircle,
  XCircle,
  Download,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'

interface Attestation {
  id: number
  status: string
  createdAt: string
  updatedAt: string
  downloadUrl?: string
  student: {
    id: number
    firstName: string
    lastName: string
    email: string
    filiere: string
    annee: string
  }
}

export default function AdminAttestationsPage() {
  const router = useRouter()
  const [attestations, setAttestations] = useState<Attestation[]>([])
  const [stats, setStats] = useState<Record<string, number>>({})
  const [isLoading, setIsLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState('all')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)

  useEffect(() => {
    // Fetch attestations (auth is handled by middleware and layout)
    fetchAttestations()
    setIsLoading(false)
  }, [page, statusFilter])

  const fetchAttestations = async () => {
    const params = new URLSearchParams({
      page: page.toString(),
      pageSize: '20',
      ...(statusFilter && statusFilter !== 'all' && { status: statusFilter }),
    })

    const res = await fetch(`/api/admin/attestations?${params}`, {
      credentials: 'include',
    })

    if (res.ok) {
      const data = await res.json()
      if (data.success) {
        setAttestations(data.data.items)
        // Calculate stats from items
        const stats = {
          EN_COURS: data.data.items.filter((a: Attestation) => a.status === 'EN_COURS').length,
          TERMINEE: data.data.items.filter((a: Attestation) => a.status === 'TERMINEE').length,
          ANNULEE: data.data.items.filter((a: Attestation) => a.status === 'ANNULEE').length,
        }
        setStats(stats)
        setTotalPages(data.data.pagination.totalPages)
      }
    }
  }

  const handleStatusUpdate = async (id: number, status: string) => {
    const res = await fetch(`/api/admin/attestations/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ status }),
    })

    if (res.ok) {
      fetchAttestations()
    }
  }

  const getStatusBadge = (status: string) => {
    const variants: Record<string, any> = {
      EN_COURS: { label: 'En cours', className: 'bg-amber-100 text-amber-700' },
      TERMINEE: { label: 'Terminée', className: 'bg-emerald-100 text-emerald-700' },
      ANNULEE: { label: 'Annulée', className: 'bg-red-100 text-red-700' },
    }
    const variant = variants[status] || { label: status, className: 'bg-slate-100 text-slate-700' }
    return <Badge className={variant.className}>{variant.label}</Badge>
  }

  const content = (
    <>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Gestion des Attestations</h1>
          <p className="text-sm text-slate-600 mt-1">
            Traitez et gérez les demandes d'attestations
          </p>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600">Total</p>
                <p className="text-2xl font-bold">
                  {(stats.EN_COURS || 0) + (stats.TERMINEE || 0) + (stats.ANNULEE || 0)}
                </p>
              </div>
              <FileText className="w-8 h-8 text-slate-400" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600">En attente</p>
                <p className="text-2xl font-bold text-amber-600">{stats.EN_COURS || 0}</p>
              </div>
              <Clock className="w-8 h-8 text-amber-400" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600">Terminées</p>
                <p className="text-2xl font-bold text-emerald-600">{stats.TERMINEE || 0}</p>
              </div>
              <CheckCircle className="w-8 h-8 text-emerald-400" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600">Annulées</p>
                <p className="text-2xl font-bold text-red-600">{stats.ANNULEE || 0}</p>
              </div>
              <XCircle className="w-8 h-8 text-red-400" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card className="mb-6">
        <CardContent className="p-4">
          <div className="flex gap-4">
            <Select value={statusFilter} onValueChange={(v) => {
              setStatusFilter(v)
              setPage(1)
            }}>
              <SelectTrigger className="w-[200px]">
                <SelectValue placeholder="Filtrer par statut" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tous les statuts</SelectItem>
                <SelectItem value="EN_COURS">En cours</SelectItem>
                <SelectItem value="TERMINEE">Terminées</SelectItem>
                <SelectItem value="ANNULEE">Annulées</SelectItem>
              </SelectContent>
            </Select>
            <Button
              variant="outline"
              onClick={() => {
                setStatusFilter('')
                setPage(1)
              }}
            >
              Réinitialiser
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Attestations List */}
      <Card>
        <CardHeader>
          <CardTitle>Queue des attestations</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-8 text-slate-500">Chargement...</div>
          ) : attestations.length === 0 ? (
            <div className="text-center py-8 text-slate-500">
              Aucune attestation trouvée
            </div>
          ) : (
            <>
              <div className="space-y-4">
                {attestations.map((attestation) => (
                  <motion.div
                    key={attestation.id}
                    className="p-4 border border-slate-200 rounded-lg hover:shadow-md transition-shadow"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <h3 className="font-semibold text-slate-900">
                            {attestation.student.firstName} {attestation.student.lastName}
                          </h3>
                          {getStatusBadge(attestation.status)}
                        </div>
                        <p className="text-sm text-slate-600 mb-1">
                          {attestation.student.email}
                        </p>
                        <p className="text-sm text-slate-500">
                          {attestation.student.filiere} - {attestation.student.annee}
                        </p>
                        <p className="text-xs text-slate-400 mt-2">
                          Demandée le {new Date(attestation.createdAt).toLocaleDateString('fr-FR')}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        {attestation.status === 'EN_COURS' && (
                          <>
                            <Button
                              size="sm"
                              onClick={() => handleStatusUpdate(attestation.id, 'TERMINEE')}
                            >
                              <CheckCircle className="w-4 h-4 mr-2" />
                              Approuver
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleStatusUpdate(attestation.id, 'ANNULEE')}
                            >
                              <XCircle className="w-4 h-4 mr-2" />
                              Rejeter
                            </Button>
                          </>
                        )}
                        {attestation.status === 'TERMINEE' && attestation.downloadUrl && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => window.open(attestation.downloadUrl, '_blank')}
                          >
                            <Download className="w-4 h-4 mr-2" />
                            Télécharger
                          </Button>
                        )}
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex items-center justify-between mt-6 pt-4 border-t border-slate-200">
                  <div className="text-sm text-slate-600">
                    Page {page} sur {totalPages}
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      disabled={page === 1}
                    >
                      Précédent
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                      disabled={page === totalPages}
                    >
                      Suivant
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>
    </>
  )

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-slate-600">Chargement...</div>
      </div>
    )
  }

  return <>{content}</>
}

