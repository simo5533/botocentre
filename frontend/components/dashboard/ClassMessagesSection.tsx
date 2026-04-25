"use client"

import { useState, useEffect } from "react"
import { motion } from "framer-motion"
import { Users } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { SectionHeader } from "@/components/ui/section-header"

interface ClassMessageItem {
  id: number
  text: string
  createdAt: string
  senderLabel: string
}

export function ClassMessagesSection() {
  const [messages, setMessages] = useState<ClassMessageItem[]>([])
  const [className, setClassName] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch("/api/student/class-messages", { credentials: "include" })
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.data) {
          setMessages(Array.isArray(data.data.messages) ? data.data.messages : [])
          setClassName(data.data.className ?? null)
        }
      })
      .catch(() => setMessages([]))
      .finally(() => setLoading(false))
  }, [])

  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr)
    const now = new Date()
    const sameDay = d.toDateString() === now.toDateString()
    if (sameDay) return d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })
    return d.toLocaleDateString("fr-FR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })
  }

  return (
    <div className="space-y-6">
      <SectionHeader
        icon={Users}
        title="Messages de la classe"
        description={
          className
            ? `Messages envoyés par l'administration à votre classe (${className}). Consultez les annonces ici.`
            : "Les messages envoyés par l'administration à votre classe apparaîtront ici une fois que vous serez assigné à une classe."
        }
      />

      {!className ? (
        <Card>
          <CardContent className="p-6">
            <p className="text-sm text-slate-500">
              Vous n&apos;êtes pas assigné à une classe. Les messages de l&apos;administration apparaîtront ici une fois
              inscrit dans une classe.
            </p>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-6">
            <h3 className="text-sm font-medium text-slate-700 mb-4">Messages reçus</h3>
            {loading ? (
              <div className="text-center py-8 text-slate-500 text-sm">Chargement...</div>
            ) : messages.length === 0 ? (
              <p className="text-sm text-slate-500 py-4">Aucun message pour le moment.</p>
            ) : (
              <ul className="space-y-3">
                {messages.map((m) => (
                  <motion.li
                    key={m.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="rounded-lg border border-slate-100 bg-slate-50/50 p-4"
                  >
                    <div className="flex items-start justify-between gap-2 mb-1">
                      <span className="font-medium text-slate-900 text-sm">{m.senderLabel}</span>
                      <span className="text-xs text-slate-500">{formatDate(m.createdAt)}</span>
                    </div>
                    <p className="text-sm text-slate-700 whitespace-pre-wrap">{m.text}</p>
                  </motion.li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  )
}
