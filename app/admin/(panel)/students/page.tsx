/**
 * Admin Students Management Page
 * 
 * Full CRUD interface for managing students
 */

"use client"

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import {
  Search,
  Plus,
  Edit,
  Trash2,
  X,
} from 'lucide-react'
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

interface Student {
  id: number
  firstName: string
  lastName: string
  email: string
  filiere: string
  annee: string
  createdAt: string
  updatedAt: string
}

export default function AdminStudentsPage() {
  const router = useRouter()
  const [students, setStudents] = useState<Student[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [filiereFilter, setFiliereFilter] = useState('all')
  const [anneeFilter, setAnneeFilter] = useState('all')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false)
  const [editingStudent, setEditingStudent] = useState<Student | null>(null)

  useEffect(() => {
    // Fetch students (auth is handled by middleware and layout)
    fetchStudents()
    setIsLoading(false)
  }, [page, search, filiereFilter, anneeFilter])

  const fetchStudents = async () => {
    const params = new URLSearchParams({
      page: page.toString(),
      pageSize: '20',
      ...(search && { q: search }),
    })

    const res = await fetch(`/api/admin/students?${params}`, {
      credentials: 'include',
    })

    if (res.ok) {
      const data = await res.json()
      if (data.success) {
        setStudents(data.data.items)
        setTotalPages(data.data.pagination.totalPages)
      }
    }
  }

  const handleDelete = async (id: number) => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer cet étudiant ?')) {
      return
    }

    const res = await fetch(`/api/admin/students/${id}`, {
      method: 'DELETE',
      credentials: 'include',
    })

    if (res.ok) {
      fetchStudents()
    }
  }

  const content = (
    <>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Gestion des Étudiants</h1>
          <p className="text-sm text-slate-600 mt-1">
            Gérez les comptes étudiants et leurs informations
          </p>
        </div>
        <Button onClick={() => setIsCreateDialogOpen(true)}>
          <Plus className="w-4 h-4 mr-2" />
          Nouvel étudiant
        </Button>
      </div>

      {/* Filters */}
      <Card className="mb-6">
        <CardContent className="p-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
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
            <Select value={filiereFilter} onValueChange={(v) => {
              setFiliereFilter(v)
              setPage(1)
            }}>
              <SelectTrigger>
                <SelectValue placeholder="Filière" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Toutes les filières</SelectItem>
                <SelectItem value="Génie Logiciel">Génie Logiciel</SelectItem>
                <SelectItem value="Génie Informatique">Génie Informatique</SelectItem>
                <SelectItem value="Génie Industriel">Génie Industriel</SelectItem>
              </SelectContent>
            </Select>
            <Select value={anneeFilter} onValueChange={(v) => {
              setAnneeFilter(v)
              setPage(1)
            }}>
              <SelectTrigger>
                <SelectValue placeholder="Année" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Toutes les années</SelectItem>
                <SelectItem value="1ère année">1ère année</SelectItem>
                <SelectItem value="2ème année">2ème année</SelectItem>
                <SelectItem value="3ème année">3ème année</SelectItem>
              </SelectContent>
            </Select>
            <Button
              variant="outline"
              onClick={() => {
                setSearch('')
                setFiliereFilter('')
                setAnneeFilter('')
                setPage(1)
              }}
            >
              <X className="w-4 h-4 mr-2" />
              Réinitialiser
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Students Table */}
      <Card>
        <CardHeader>
          <CardTitle>Liste des étudiants</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-8 text-slate-500">Chargement...</div>
          ) : students.length === 0 ? (
            <div className="text-center py-8 text-slate-500">
              Aucun étudiant trouvé
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-slate-200">
                      <th className="text-left p-3 text-sm font-medium text-slate-700">Nom</th>
                      <th className="text-left p-3 text-sm font-medium text-slate-700">Email</th>
                      <th className="text-left p-3 text-sm font-medium text-slate-700">Filière</th>
                      <th className="text-left p-3 text-sm font-medium text-slate-700">Année</th>
                      <th className="text-left p-3 text-sm font-medium text-slate-700">Statistiques</th>
                      <th className="text-right p-3 text-sm font-medium text-slate-700">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {students.map((student) => (
                      <motion.tr
                        key={student.id}
                        className="border-b border-slate-100 hover:bg-slate-50"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                      >
                        <td className="p-3">
                          <div className="font-medium text-slate-900">
                            {student.firstName} {student.lastName}
                          </div>
                        </td>
                        <td className="p-3 text-sm text-slate-600">{student.email}</td>
                        <td className="p-3 text-sm text-slate-600">{student.filiere}</td>
                        <td className="p-3 text-sm text-slate-600">{student.annee}</td>
                        <td className="p-3 text-sm text-slate-500">
                          {new Date(student.createdAt).toLocaleDateString('fr-FR')}
                        </td>
                        <td className="p-3">
                          <div className="flex items-center justify-end gap-2">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => setEditingStudent(student)}
                            >
                              <Edit className="w-4 h-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleDelete(student.id)}
                            >
                              <Trash2 className="w-4 h-4 text-red-600" />
                            </Button>
                          </div>
                        </td>
                      </motion.tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex items-center justify-between mt-4 pt-4 border-t border-slate-200">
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
      <StudentDialog
        open={isCreateDialogOpen || editingStudent !== null}
        onClose={() => {
          setIsCreateDialogOpen(false)
          setEditingStudent(null)
        }}
        student={editingStudent}
        onSuccess={() => {
          setIsCreateDialogOpen(false)
          setEditingStudent(null)
          fetchStudents()
        }}
      />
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

function StudentDialog({
  open,
  onClose,
  student,
  onSuccess,
}: {
  open: boolean
  onClose: () => void
  student: Student | null
  onSuccess: () => void
}) {
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    filiere: '',
    annee: '',
  })
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (student) {
      setFormData({
        firstName: student.firstName,
        lastName: student.lastName,
        email: student.email,
        password: '',
        filiere: student.filiere,
        annee: student.annee,
      })
    } else {
      setFormData({
        firstName: '',
        lastName: '',
        email: '',
        password: '',
        filiere: '',
        annee: '',
      })
    }
    setError('')
  }, [student, open])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)
    setError('')

    try {
      const url = student
        ? `/api/admin/students/${student.id}`
        : '/api/admin/students'
      const method = student ? 'PATCH' : 'POST'

      const body: any = { ...formData }
      if (!body.password) {
        delete body.password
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
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>
            {student ? 'Modifier l\'étudiant' : 'Nouvel étudiant'}
          </DialogTitle>
          <DialogDescription>
            {student
              ? 'Modifiez les informations de l\'étudiant'
              : 'Remplissez le formulaire pour créer un nouvel étudiant'}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
              {error}
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="firstName">Prénom</Label>
              <Input
                id="firstName"
                value={formData.firstName}
                onChange={(e) =>
                  setFormData({ ...formData, firstName: e.target.value })
                }
                required
              />
            </div>
            <div>
              <Label htmlFor="lastName">Nom</Label>
              <Input
                id="lastName"
                value={formData.lastName}
                onChange={(e) =>
                  setFormData({ ...formData, lastName: e.target.value })
                }
                required
              />
            </div>
          </div>

          <div>
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              value={formData.email}
              onChange={(e) =>
                setFormData({ ...formData, email: e.target.value })
              }
              required
            />
          </div>

          <div>
            <Label htmlFor="password">
              Mot de passe {student && '(laisser vide pour ne pas modifier)'}
            </Label>
            <Input
              id="password"
              type="password"
              value={formData.password}
              onChange={(e) =>
                setFormData({ ...formData, password: e.target.value })
              }
              required={!student}
              minLength={8}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="filiere">Filière</Label>
              <Input
                id="filiere"
                value={formData.filiere}
                onChange={(e) =>
                  setFormData({ ...formData, filiere: e.target.value })
                }
                required
              />
            </div>
            <div>
              <Label htmlFor="annee">Année</Label>
              <Input
                id="annee"
                value={formData.annee}
                onChange={(e) =>
                  setFormData({ ...formData, annee: e.target.value })
                }
                required
              />
            </div>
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

