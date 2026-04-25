/**
 * Admin Audit Logs Page
 * 
 * View and filter audit logs for security and compliance
 */

"use client"

import { useState, useEffect, useRef } from 'react'
import { motion } from 'framer-motion'
import {
  Filter,
  Eye,
  X,
} from 'lucide-react'
import { Button } from '@/frontend/components/ui/button'
import { Input } from '@/frontend/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/frontend/components/ui/card'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/frontend/components/ui/select'
import { Badge } from '@/frontend/components/ui/badge'
import { format } from 'date-fns'
import { fr } from 'date-fns/locale'

interface AuditLog {
  id: number
  actorType: 'STUDENT' | 'ADMIN'
  actorId: number
  action: string
  entityType: string | null
  entityId: number | null
  details: any
  ipAddress: string | null
  userAgent: string | null
  requestId: string | null
  status: 'SUCCESS' | 'ERROR'
  error: string | null
  createdAt: string
}

export default function AdminAuditLogsPage() {
  const [logs, setLogs] = useState<AuditLog[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [selectedLog, setSelectedLog] = useState<AuditLog | null>(null)
  const auditDialogRef = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const d = auditDialogRef.current
    if (!d) return
    if (selectedLog) {
      const id = requestAnimationFrame(() => d.showModal())
      return () => cancelAnimationFrame(id)
    }
    d.close()
  }, [selectedLog])

  // Filters
  const [actorTypeFilter, setActorTypeFilter] = useState<string>('all')
  const [actionFilter, setActionFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [entityTypeFilter, setEntityTypeFilter] = useState('')
  const [semesterFilter, setSemesterFilter] = useState<string>('all')
  const [rentreeDate, setRentreeDate] = useState('')
  const [listError, setListError] = useState<string | null>(null)

  const fetchLogs = async () => {
    const params = new URLSearchParams({
      page: page.toString(),
      pageSize: '20',
      ...(actorTypeFilter && actorTypeFilter !== 'all' && { actorType: actorTypeFilter }),
      ...(actionFilter && actionFilter.trim() && { action: actionFilter.trim() }),
      ...(statusFilter && statusFilter !== 'all' && { status: statusFilter }),
      ...(entityTypeFilter && entityTypeFilter.trim() && { entityType: entityTypeFilter.trim() }),
      ...(semesterFilter !== 'all' && rentreeDate && { semester: semesterFilter, rentree: rentreeDate }),
    })

    try {
      const res = await fetch(`/api/admin/audit-logs?${params}`, {
        credentials: 'include',
      })

      if (!res.ok) {
        let msg = 'Impossible de charger les logs d\'audit.'
        try {
          const data = await res.json()
          if (data?.error) msg = data.error
        } catch {
          msg = res.status === 401 ? 'Session expirée. Reconnectez-vous.' : msg
        }
        setListError(msg)
        setLogs([])
        return
      }

      setListError(null)
      const data = await res.json()
      if (data.success) {
        setLogs(data.data.items ?? [])
        setTotalPages(data.data.pagination?.totalPages ?? 1)
      }
    } catch {
      setListError('Erreur réseau. Vérifiez votre connexion.')
      setLogs([])
    }
  }

  useEffect(() => {
    let cancelled = false
    setListError(null)
    setIsLoading(true)
    fetchLogs()
      .then(() => { if (!cancelled) setIsLoading(false) })
      .catch(() => { if (!cancelled) setIsLoading(false) })
    return () => { cancelled = true }
  }, [page, actorTypeFilter, actionFilter, statusFilter, entityTypeFilter, semesterFilter, rentreeDate])

  const getStatusBadge = (status: string) => {
    if (status === 'SUCCESS') {
      return <Badge variant="default" className="bg-green-500">Succès</Badge>
    }
    return <Badge variant="destructive">Erreur</Badge>
  }

  const getActorTypeBadge = (actorType: string) => {
    if (actorType === 'ADMIN') {
      return <Badge variant="outline" className="border-blue-500 text-blue-500">Admin</Badge>
    }
    return <Badge variant="outline" className="border-purple-500 text-purple-500">Étudiant</Badge>
  }

  return (
    <div className="space-y-6 p-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="portal-title">Logs d'Audit</h1>
          <p className="text-muted-foreground mt-1">
            Historique des actions pour sécurité et conformité
          </p>
        </div>
      </div>

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Filter className="h-5 w-5" />
            Filtres
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="text-sm font-medium mb-2 block">Type d'acteur</label>
              <Select value={actorTypeFilter || 'all'} onValueChange={setActorTypeFilter}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tous</SelectItem>
                  <SelectItem value="ADMIN">Admin</SelectItem>
                  <SelectItem value="STUDENT">Étudiant</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="text-sm font-medium mb-2 block">Action</label>
              <Input
                placeholder="Rechercher une action..."
                value={actionFilter}
                onChange={(e) => setActionFilter(e.target.value)}
              />
            </div>

            <div>
              <label className="text-sm font-medium mb-2 block">Statut</label>
              <Select value={statusFilter || 'all'} onValueChange={setStatusFilter}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tous</SelectItem>
                  <SelectItem value="SUCCESS">Succès</SelectItem>
                  <SelectItem value="ERROR">Erreur</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="text-sm font-medium mb-2 block">Type d'entité</label>
              <Input
                placeholder="Ex: STUDENT, ATTESTATION..."
                value={entityTypeFilter}
                onChange={(e) => setEntityTypeFilter(e.target.value)}
              />
            </div>

            <div>
              <label className="text-sm font-medium mb-2 block">Semestre</label>
              <Select value={semesterFilter || 'all'} onValueChange={setSemesterFilter}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tous</SelectItem>
                  <SelectItem value="1">Semestre 1</SelectItem>
                  <SelectItem value="2">Semestre 2</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="text-sm font-medium mb-2 block">Date de rentrée</label>
              <Input
                type="date"
                value={rentreeDate}
                onChange={(e) => setRentreeDate(e.target.value)}
                title="Utilisée avec le semestre pour filtrer (ex. 2024-09-01)"
              />
            </div>
          </div>
          {(semesterFilter !== 'all' && !rentreeDate) && (
            <p className="text-sm text-amber-600 mt-2">
              Indiquez la date de rentrée pour filtrer par semestre (ex. 1er septembre).
            </p>
          )}
        </CardContent>
      </Card>

      {/* Logs Table */}
      <Card>
        <CardHeader>
          <CardTitle>Logs d'Audit</CardTitle>
        </CardHeader>
        <CardContent>
          {listError && (
            <div className="mb-4 p-3 bg-amber-50 border border-amber-200 rounded-lg text-amber-800 text-sm">
              {listError}
            </div>
          )}
          {isLoading ? (
            <div className="text-center py-8 text-muted-foreground">Chargement...</div>
          ) : logs.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">Aucun log trouvé</div>
          ) : (
            <div className="space-y-2">
              {logs.map((log) => (
                <motion.div
                  key={log.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="border rounded-lg p-4 hover:bg-muted/50 cursor-pointer transition-colors"
                  onClick={() => setSelectedLog(log)}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        {getActorTypeBadge(log.actorType)}
                        {getStatusBadge(log.status)}
                        <span className="font-medium">{log.action}</span>
                      </div>
                      <div className="text-sm text-muted-foreground space-y-1">
                        {log.entityType && (
                          <div>
                            <span className="font-medium">Entité:</span> {log.entityType}
                            {log.entityId && ` #${log.entityId}`}
                          </div>
                        )}
                        <div>
                          <span className="font-medium">Acteur:</span> {log.actorType} #{log.actorId}
                        </div>
                        <div>
                          <span className="font-medium">Date:</span>{' '}
                          {format(new Date(log.createdAt), 'PPpp', { locale: fr })}
                        </div>
                        {log.ipAddress && (
                          <div>
                            <span className="font-medium">IP:</span> {log.ipAddress}
                          </div>
                        )}
                      </div>
                    </div>
                    <Button variant="ghost" size="sm" onClick={(e) => {
                      e.stopPropagation()
                      setSelectedLog(log)
                    }}>
                      <Eye className="h-4 w-4" />
                    </Button>
                  </div>
                </motion.div>
              ))}
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between mt-4">
              <Button
                variant="outline"
                disabled={page === 1}
                onClick={() => setPage(page - 1)}
              >
                Précédent
              </Button>
              <span className="text-sm text-muted-foreground">
                Page {page} sur {totalPages}
              </span>
              <Button
                variant="outline"
                disabled={page === totalPages}
                onClick={() => setPage(page + 1)}
              >
                Suivant
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Detail Dialog */}
      <style dangerouslySetInnerHTML={{ __html: ".audit-dialog::backdrop { background: rgba(0,0,0,0.5); } .audit-dialog { position: fixed; left: 50%; top: 50%; transform: translate(-50%, -50%); margin: 0; }" }} />
      <dialog
        ref={auditDialogRef}
        onClose={() => setSelectedLog(null)}
        className="audit-dialog w-[min(32rem,calc(100vw-2rem))] max-h-[80vh] overflow-y-auto rounded-lg border border-slate-200 bg-white p-6 shadow-xl"
      >
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Détails du Log d'Audit</h2>
            <p className="text-sm text-slate-500 mt-0.5">Informations complètes de l'action</p>
          </div>
          <Button type="button" variant="ghost" size="icon" className="shrink-0" onClick={() => setSelectedLog(null)} aria-label="Fermer">
            <X className="w-4 h-4" />
          </Button>
        </div>
        {selectedLog && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-muted-foreground">ID</label>
                  <div className="font-mono text-sm">{selectedLog.id}</div>
                </div>
                <div>
                  <label className="text-sm font-medium text-muted-foreground">Statut</label>
                  <div>{getStatusBadge(selectedLog.status)}</div>
                </div>
                <div>
                  <label className="text-sm font-medium text-muted-foreground">Type d'acteur</label>
                  <div>{getActorTypeBadge(selectedLog.actorType)}</div>
                </div>
                <div>
                  <label className="text-sm font-medium text-muted-foreground">ID Acteur</label>
                  <div className="font-mono text-sm">{selectedLog.actorId}</div>
                </div>
                <div>
                  <label className="text-sm font-medium text-muted-foreground">Action</label>
                  <div className="font-medium">{selectedLog.action}</div>
                </div>
                <div>
                  <label className="text-sm font-medium text-muted-foreground">Date</label>
                  <div>{format(new Date(selectedLog.createdAt), 'PPpp', { locale: fr })}</div>
                </div>
                {selectedLog.entityType && (
                  <>
                    <div>
                      <label className="text-sm font-medium text-muted-foreground">Type d'entité</label>
                      <div>{selectedLog.entityType}</div>
                    </div>
                    {selectedLog.entityId && (
                      <div>
                        <label className="text-sm font-medium text-muted-foreground">ID Entité</label>
                        <div className="font-mono text-sm">{selectedLog.entityId}</div>
                      </div>
                    )}
                  </>
                )}
                {selectedLog.ipAddress && (
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">Adresse IP</label>
                    <div className="font-mono text-sm">{selectedLog.ipAddress}</div>
                  </div>
                )}
                {selectedLog.requestId && (
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">Request ID</label>
                    <div className="font-mono text-sm">{selectedLog.requestId}</div>
                  </div>
                )}
              </div>

              {selectedLog.userAgent && (
                <div>
                  <label className="text-sm font-medium text-muted-foreground">User Agent</label>
                  <div className="text-sm break-all">{selectedLog.userAgent}</div>
                </div>
              )}

              {selectedLog.details && (
                <div>
                  <label className="text-sm font-medium text-muted-foreground">Détails</label>
                  <pre className="text-xs bg-muted p-3 rounded overflow-auto">
                    {JSON.stringify(selectedLog.details, null, 2)}
                  </pre>
                </div>
              )}

              {selectedLog.error && (
                <div>
                  <label className="text-sm font-medium text-muted-foreground text-red-500">Erreur</label>
                  <div className="text-sm text-red-500 bg-red-50 dark:bg-red-950 p-3 rounded">
                    {selectedLog.error}
                  </div>
                </div>
              )}
            </div>
          )}
      </dialog>
    </div>
  )
}

