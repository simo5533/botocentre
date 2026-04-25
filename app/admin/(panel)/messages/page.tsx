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
  Search,
  Calendar,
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
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="portal-title">Gestion des Messages</h1>
          <p className="text-sm text-slate-600 mt-1">
            Consultez les conversations avec l'assistant IA
          </p>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600">Conversations</p>
                <p className="text-2xl font-bold">{stats.totalConversations}</p>
              </div>
              <MessageSquare className="w-8 h-8 text-slate-400" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600">Moyenne messages</p>
                <p className="text-2xl font-bold">{stats.averageMessagesPerConversation}</p>
              </div>
              <MessageSquare className="w-8 h-8 text-slate-400" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card className="mb-6">
        <CardContent className="p-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <Input
                placeholder="Rechercher dans les messages..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value)
                  setPage(1)
                }}
                className="pl-10"
              />
            </div>
            <Select value={senderFilter || 'all'} onValueChange={(v) => {
              setSenderFilter(v)
              setPage(1)
            }}>
              <SelectTrigger>
                <SelectValue placeholder="Expéditeur" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tous</SelectItem>
                <SelectItem value="USER">Étudiant</SelectItem>
                <SelectItem value="ASSISTANT">Assistant</SelectItem>
              </SelectContent>
            </Select>
            <Input
              type="text"
              placeholder="ID Étudiant (optionnel)"
              value={studentFilter}
              onChange={(e) => {
                setStudentFilter(e.target.value)
                setPage(1)
              }}
            />
            <Button
              variant="outline"
              onClick={() => {
                setSearch('')
                setSenderFilter('all')
                setStudentFilter('')
                setPage(1)
              }}
            >
              <X className="w-4 h-4 mr-2" />
              Réinitialiser
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Messages List */}
      <Card>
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

