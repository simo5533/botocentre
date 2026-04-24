/**
 * Admin Knowledge Base Management Page
 * 
 * CRUD interface for FAQ and knowledge base entries
 */

"use client"

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import {
  BookOpen,
  Plus,
  Edit,
  Trash2,
  Search,
  Filter,
  X,
  FileText,
} from 'lucide-react'
import { AdminShell } from '@/components/admin-v2/AdminShell'
import { isAdminV2Enabled } from '@/lib/featureFlags'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'

interface KnowledgeDocument {
  id: number
  title: string
  content: string
  category: string
  source?: string
  createdAt: string
  updatedAt: string
  _count: {
    chunks: number
  }
}

export default function AdminKBPage() {
  const router = useRouter()
  const [admin, setAdmin] = useState<any>(null)
  const [documents, setDocuments] = useState<KnowledgeDocument[]>([])
  const [stats, setStats] = useState<Record<string, number>>({})
  const [isLoading, setIsLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false)
  const [editingDoc, setEditingDoc] = useState<KnowledgeDocument | null>(null)
  const isV2Enabled = isAdminV2Enabled()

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
        } else {
          router.push('/admin/login')
        }
      })
      .catch(() => {
        router.push('/admin/login')
      })
      .finally(() => setIsLoading(false))

    fetchDocuments()
  }, [router, page, search, categoryFilter])

  const fetchDocuments = async () => {
    const params = new URLSearchParams({
      page: page.toString(),
      limit: '20',
      ...(search && { search }),
      ...(categoryFilter && categoryFilter !== 'all' && { category: categoryFilter }),
    })

    const res = await fetch(`/api/admin/kb?${params}`, {
      credentials: 'include',
    })

    if (res.ok) {
      const data = await res.json()
      if (data.success) {
        setDocuments(data.data.documents)
        setStats(data.data.stats || {})
        setTotalPages(data.data.pagination.totalPages)
      }
    }
  }

  const handleDelete = async (id: number) => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer ce document ?')) {
      return
    }

    // Note: DELETE endpoint would need to be added to /api/admin/kb/[id]/route.ts
    // For now, just show a message
    alert('Fonctionnalité de suppression à implémenter')
  }

  const getCategoryBadge = (category: string) => {
    const variants: Record<string, any> = {
      faq: { label: 'FAQ', className: 'bg-blue-100 text-blue-700' },
      procedure: { label: 'Procédure', className: 'bg-purple-100 text-purple-700' },
      regulation: { label: 'Réglementation', className: 'bg-amber-100 text-amber-700' },
      guide: { label: 'Guide', className: 'bg-emerald-100 text-emerald-700' },
    }
    const variant = variants[category] || { label: category, className: 'bg-slate-100 text-slate-700' }
    return <Badge className={variant.className}>{variant.label}</Badge>
  }

  const content = (
    <>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Knowledge Base</h1>
          <p className="text-sm text-slate-600 mt-1">
            Gérez les documents FAQ et la base de connaissances
          </p>
        </div>
        <Button onClick={() => setIsCreateDialogOpen(true)}>
          <Plus className="w-4 h-4 mr-2" />
          Nouveau document
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        {Object.entries(stats).map(([category, count]) => (
          <Card key={category}>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-slate-600 capitalize">{category}</p>
                  <p className="text-2xl font-bold">{count}</p>
                </div>
                <FileText className="w-8 h-8 text-slate-400" />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Filters */}
      <Card className="mb-6">
        <CardContent className="p-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <Input
                placeholder="Rechercher..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value)
                  setPage(1)
                }}
                className="pl-10"
              />
            </div>
            <Select value={categoryFilter} onValueChange={(v) => {
              setCategoryFilter(v)
              setPage(1)
            }}>
              <SelectTrigger>
                <SelectValue placeholder="Catégorie" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Toutes les catégories</SelectItem>
                <SelectItem value="faq">FAQ</SelectItem>
                <SelectItem value="procedure">Procédure</SelectItem>
                <SelectItem value="regulation">Réglementation</SelectItem>
                <SelectItem value="guide">Guide</SelectItem>
              </SelectContent>
            </Select>
            <Button
              variant="outline"
              onClick={() => {
                setSearch('')
                setCategoryFilter('')
                setPage(1)
              }}
            >
              <X className="w-4 h-4 mr-2" />
              Réinitialiser
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Documents List */}
      <Card>
        <CardHeader>
          <CardTitle>Documents</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-8 text-slate-500">Chargement...</div>
          ) : documents.length === 0 ? (
            <div className="text-center py-8 text-slate-500">
              Aucun document trouvé
            </div>
          ) : (
            <>
              <div className="space-y-4">
                {documents.map((doc) => (
                  <motion.div
                    key={doc.id}
                    className="p-4 border border-slate-200 rounded-lg hover:shadow-md transition-shadow"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <h3 className="font-semibold text-slate-900">{doc.title}</h3>
                          {getCategoryBadge(doc.category)}
                          <span className="text-xs text-slate-500">
                            {doc._count.chunks} chunks
                          </span>
                        </div>
                        <p className="text-sm text-slate-600 mb-2 line-clamp-2">
                          {doc.content.substring(0, 200)}...
                        </p>
                        {doc.source && (
                          <p className="text-xs text-slate-400 mb-2">
                            Source: {doc.source}
                          </p>
                        )}
                        <p className="text-xs text-slate-400">
                          Créé le {new Date(doc.createdAt).toLocaleDateString('fr-FR')}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 ml-4">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => setEditingDoc(doc)}
                        >
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleDelete(doc.id)}
                        >
                          <Trash2 className="w-4 h-4 text-red-600" />
                        </Button>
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

      {/* Create/Edit Dialog */}
      <KBDocumentDialog
        open={isCreateDialogOpen || editingDoc !== null}
        onClose={() => {
          setIsCreateDialogOpen(false)
          setEditingDoc(null)
        }}
        document={editingDoc}
        onSuccess={() => {
          setIsCreateDialogOpen(false)
          setEditingDoc(null)
          fetchDocuments()
        }}
      />
    </>
  )

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-slate-600">Chargement...</div>
      </div>
    )
  }

  if (isV2Enabled) {
    return <AdminShell admin={admin}>{content}</AdminShell>
  }

  return <div className="min-h-screen bg-slate-50 p-6">{content}</div>
}

function KBDocumentDialog({
  open,
  onClose,
  document,
  onSuccess,
}: {
  open: boolean
  onClose: () => void
  document: KnowledgeDocument | null
  onSuccess: () => void
}) {
  const [formData, setFormData] = useState({
    title: '',
    content: '',
    category: 'faq' as 'faq' | 'procedure' | 'regulation' | 'guide',
    source: '',
  })
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (document) {
      setFormData({
        title: document.title,
        content: document.content,
        category: document.category as any,
        source: document.source || '',
      })
    } else {
      setFormData({
        title: '',
        content: '',
        category: 'faq',
        source: '',
      })
    }
    setError('')
  }, [document, open])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)
    setError('')

    try {
      const url = '/api/admin/kb'
      const method = 'POST'

      const body: any = {
        title: formData.title,
        content: formData.content,
        category: formData.category,
        ...(formData.source && { source: formData.source }),
      }

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(body),
      })

      const data = await res.json()

      if (!res.ok) {
        throw new Error(data.error || 'Erreur lors de la sauvegarde')
      }

      onSuccess()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur inconnue')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {document ? 'Modifier le document' : 'Nouveau document'}
          </DialogTitle>
          <DialogDescription>
            {document
              ? 'Modifiez les informations du document'
              : 'Remplissez le formulaire pour créer un nouveau document'}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
              {error}
            </div>
          )}

          <div>
            <Label htmlFor="title">Titre</Label>
            <Input
              id="title"
              value={formData.title}
              onChange={(e) =>
                setFormData({ ...formData, title: e.target.value })
              }
              required
            />
          </div>

          <div>
            <Label htmlFor="category">Catégorie</Label>
            <Select
              value={formData.category}
              onValueChange={(v: any) =>
                setFormData({ ...formData, category: v })
              }
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="faq">FAQ</SelectItem>
                <SelectItem value="procedure">Procédure</SelectItem>
                <SelectItem value="regulation">Réglementation</SelectItem>
                <SelectItem value="guide">Guide</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label htmlFor="content">Contenu</Label>
            <Textarea
              id="content"
              value={formData.content}
              onChange={(e) =>
                setFormData({ ...formData, content: e.target.value })
              }
              required
              rows={10}
              className="font-mono text-sm"
            />
          </div>

          <div>
            <Label htmlFor="source">Source (URL optionnelle)</Label>
            <Input
              id="source"
              type="url"
              value={formData.source}
              onChange={(e) =>
                setFormData({ ...formData, source: e.target.value })
              }
              placeholder="https://..."
            />
          </div>

          <div className="flex justify-end gap-2 pt-4">
            <Button type="button" variant="outline" onClick={onClose}>
              Annuler
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? 'Enregistrement...' : 'Enregistrer'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}

