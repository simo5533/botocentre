"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { ArrowLeft, Loader2 } from "lucide-react"
import { Button } from "@/frontend/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/frontend/components/ui/card"
import { Badge } from "@/frontend/components/ui/badge"

export default function ParentOrientationReunionsPage() {
  const [rows, setRows] = useState<Array<Record<string, unknown>>>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch("/api/parent/orientation/reunions", { credentials: "include" })
      .then((r) => r.json())
      .then((d) => setRows(d.success ? d.data : []))
      .finally(() => setLoading(false))
  }, [])

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="max-w-3xl mx-auto p-4 md:p-6 space-y-6">
        <Button asChild variant="ghost" size="sm" className="gap-2 -ml-2">
          <Link href="/parent/orientation"><ArrowLeft className="w-4 h-4" />Retour</Link>
        </Button>
        <h1 className="text-2xl font-bold">Réunions orientation</h1>
        {loading ? (
          <p className="flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" />Chargement…</p>
        ) : rows.length === 0 ? (
          <p className="text-slate-500">Aucune demande de réunion.</p>
        ) : (
          rows.map((m) => (
            <Card key={String(m.id)}>
              <CardHeader className="pb-2">
                <CardTitle className="text-base flex flex-wrap gap-2 items-center">
                  {String(m.subject)}
                  <Badge variant="outline">{String(m.status)}</Badge>
                </CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-slate-600 space-y-1">
                <p>{String(m.studentName)}</p>
                {m.meetingLink && <a href={String(m.meetingLink)} className="text-blue-600">Lien réunion</a>}
                {m.meetingLocation && <p>Lieu : {String(m.meetingLocation)}</p>}
                {m.adminResponse && <p className="text-slate-800">{String(m.adminResponse)}</p>}
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  )
}
