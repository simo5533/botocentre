/**
 * Admin Messages Management Page
 * 
 * View and manage chat conversations
 */

"use client"

import { useState, useEffect } from 'react'
// import { useRouter } from 'next/navigation' // Unused for now
import { motion } from 'framer-motion'
import {
  MessageSquare,
  User,
  Bot,
  Calendar,
  Filter,
} from 'lucide-react'
import { Button } from '@/frontend/components/ui/button'
import { Input } from '@/frontend/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/frontend/components/ui/card'
import { PortalCardFeatherPanel } from '@/frontend/components/portal/design/PortalCardFeatherPanel'
import {
  PageHeader,
  AdminFilterPanel,
  AdminFilterField,
  AdminSearchInput,
} from '@/frontend/components/admin-ui'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/frontend/components/ui/select'
import { Badge } from '@/frontend/components/ui/badge'

interface Message {
  id: number
  sender: string
  text: string
  createdAt: string
  student: {
    id: number
    firstName: string
    lastName: string
    email: string
  }
}

interface ConversationStats {
  totalConversations: number
  averageMessagesPerConversation: number
}

export default function AdminMessagesPage() {
  // const router = useRouter() // Unused for now
  const [messages, setMessages] = useState<Message[]>([])
  const [stats, setStats] = useState<ConversationStats>({
    totalConversations: 0,
    averageMessagesPerConversation: 0,
  })
  const [isLoading, setIsLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [senderFilter, setSenderFilter] = useState('all')
  const [studentFilter, setStudentFilter] = useState('')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [listError, setListError] = useState<string | null>(null)

  const fetchMessages = async () => {
    const params = new URLSearchParams({
      page: page.toString(),
      pageSize: '50',
      ...(studentFilter && studentFilter.trim() && { studentId: studentFilter.trim() }),
    })

    try {
      const res = await fetch(`/api/admin/messages?${params}`, {
        credentials: 'include',
      })

      if (!res.ok) {
        let msg = 'Impossible de charger les messages.'
        try {
          const data = await res.json()
          if (data?.error) msg = data.error
        } catch {
          msg = res.status === 401 ? 'Session expirée. Reconnectez-vous.' : msg
        }
        setListError(msg)
        setMessages([])
        return
      }

      setListError(null)
      const data = await res.json()
      if (data.success) {
        const conversations = data.data.items ?? []
        const allMessages: Message[] = []
        conversations.forEach((conv: { student: Message['student']; messages: Array<{ id: number; sender: string; text: string; createdAt: string }> }) => {
          conv.messages.forEach((msg) => {
            allMessages.push({
              ...msg,
              student: conv.student,
            })
          })
        })
        setMessages(allMessages)
        setStats({
          totalConversations: conversations.length,
          averageMessagesPerConversation: conversations.length > 0
            ? Math.round(allMessages.length / conversations.length)
            : 0,
        })
        setTotalPages(data.data.pagination?.totalPages ?? 1)
      }
    } catch {
      setListError('Erreur réseau. Vérifiez votre connexion.')
      setMessages([])
    }
  }

  useEffect(() => {
    let cancelled = false
    setListError(null)
    setIsLoading(true)
    fetchMessages()
      .then(() => { if (!cancelled) setIsLoading(false) })
      .catch(() => { if (!cancelled) setIsLoading(false) })
    return () => { cancelled = true }
  }, [page, search, senderFilter, studentFilter])

  const content = (
    <>
      <PageHeader
        title="Gestion des Messages"
        subtitle="Consultez les conversations avec l'assistant IA"
      />

      {/* Stats */}
      <div className="mb-4 grid grid-cols-1 gap-3 md:grid-cols-2">
        <Card className="portal-feather-card portal-card-split-layout admin-kpi-card-v2 admin-kpi-card-blue flex flex-row border-0 p-0">
          <div className="admin-kpi-card-body">
            <span className="admin-kpi-stripe bg-blue-600" aria-hidden />
            <div className="admin-kpi-icon-box bg-blue-50">
              <MessageSquare className="h-5 w-5 text-blue-600 sm:h-6 sm:w-6" strokeWidth={2} />
            </div>
            <div className="min-w-0 flex-1 py-0.5">
              <p className="text-sm font-medium text-slate-500">Conversations</p>
              <p className="admin-kpi-value mt-0.5 text-3xl font-bold tracking-tight text-blue-700 sm:text-[2rem]">
                {stats.totalConversations}
              </p>
            </div>
          </div>
          <PortalCardFeatherPanel tone="blue" />
        </Card>
        <Card className="portal-feather-card portal-card-split-layout admin-kpi-card-v2 admin-kpi-card-purple flex flex-row border-0 p-0">
          <div className="admin-kpi-card-body">
            <span className="admin-kpi-stripe bg-violet-600" aria-hidden />
            <div className="admin-kpi-icon-box bg-violet-50">
              <MessageSquare className="h-5 w-5 text-violet-600 sm:h-6 sm:w-6" strokeWidth={2} />
            </div>
            <div className="min-w-0 flex-1 py-0.5">
              <p className="text-sm font-medium text-slate-500">Moyenne messages</p>
              <p className="admin-kpi-value mt-0.5 text-3xl font-bold tracking-tight text-violet-700 sm:text-[2rem]">
                {stats.averageMessagesPerConversation}
              </p>
            </div>
          </div>
          <PortalCardFeatherPanel tone="purple" />
        </Card>
      </div>

      <AdminFilterPanel
        onReset={() => {
          setSearch('')
          setSenderFilter('all')
          setStudentFilter('')
          setPage(1)
        }}
      >
        <AdminSearchInput
          value={search}
          onChange={(v) => { setSearch(v); setPage(1) }}
          placeholder="Rechercher dans les messages..."
        />
        <AdminFilterField label="Expéditeur">
          <Select value={senderFilter || 'all'} onValueChange={(v) => { setSenderFilter(v); setPage(1) }}>
            <SelectTrigger className="admin-filter-select">
              <div className="flex items-center gap-2">
                <Filter className="h-4 w-4 text-blue-600" />
                <SelectValue placeholder="Expéditeur" />
              </div>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tous</SelectItem>
              <SelectItem value="USER">Étudiant</SelectItem>
              <SelectItem value="ASSISTANT">Assistant</SelectItem>
            </SelectContent>
          </Select>
        </AdminFilterField>
        <AdminFilterField label="ID Étudiant (optionnel)">
          <Input
            type="text"
            placeholder="ex. 42"
            value={studentFilter}
            onChange={(e) => { setStudentFilter(e.target.value); setPage(1) }}
            className="admin-filter-input"
          />
        </AdminFilterField>
      </AdminFilterPanel>

      <Card className="admin-data-card">
        <CardHeader>
          <CardTitle>Messages</CardTitle>
        </CardHeader>
        <CardContent>
          {listError && (
            <div className="mb-4 p-3 bg-amber-50 border border-amber-200 rounded-lg text-amber-800 text-sm">
              {listError}
            </div>
          )}
          {isLoading ? (
            <div className="text-center py-8 text-slate-500">Chargement...</div>
          ) : messages.length === 0 ? (
            <div className="text-center py-8 text-slate-500">
              Aucun message trouvé
            </div>
          ) : (
            <>
              <div className="space-y-4">
                {messages.map((message) => (
                  <motion.div
                    key={message.id}
                    className="p-4 border border-slate-200 rounded-lg hover:shadow-md transition-shadow"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                  >
                    <div className="flex items-start gap-4">
                      <div className={`
                        w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0
                        ${message.sender === 'USER' 
                          ? 'bg-blue-100 text-blue-600' 
                          : 'bg-blue-100 text-blue-600'
                        }
                      `}>
                        {message.sender === 'USER' ? (
                          <User className="w-5 h-5" />
                        ) : (
                          <Bot className="w-5 h-5" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-2">
                          <Badge
                            className={
                              message.sender === 'USER'
                                ? 'bg-blue-100 text-blue-700'
                                : 'bg-blue-100 text-blue-700'
                            }
                          >
                            {message.sender === 'USER' ? 'Étudiant' : 'Assistant'}
                          </Badge>
                          <span className="text-sm font-medium text-slate-900">
                            {message.student.firstName} {message.student.lastName}
                          </span>
                          <span className="text-xs text-slate-500">
                            ({message.student.email})
                          </span>
                        </div>
                        <p className="text-sm text-slate-700 mb-2 whitespace-pre-wrap break-words">
                          {message.text}
                        </p>
                        <div className="flex items-center gap-2 text-xs text-slate-400">
                          <Calendar className="w-3 h-3" />
                          <span>
                            {new Date(message.createdAt).toLocaleString('fr-FR', {
                              dateStyle: 'short',
                              timeStyle: 'short',
                            })}
                          </span>
                        </div>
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

