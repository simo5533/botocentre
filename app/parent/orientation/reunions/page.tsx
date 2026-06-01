"use client"

import { useEffect, useState } from "react"
import { PortalSubpage } from "@/frontend/components/portal/PortalSubpage"
import { Card, CardContent, CardHeader, CardTitle } from "@/frontend/components/ui/card"
import { Badge } from "@/frontend/components/ui/badge"
import { Loader2 } from "lucide-react"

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
    <PortalSubpage
      title="Réunions orientation"
      subtitle="Suivi des demandes de réunion pour vos enfants."
      backHref="/parent/orientation"
      maxWidth="4xl"
    >
      {loading ? (
        <p className="flex items-center gap-2 text-slate-500">
          <Loader2 className="h-4 w-4 animate-spin" />
          Chargement…
        </p>
      ) : rows.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-slate-200 bg-white/80 p-8 text-center text-slate-500">
          Aucune demande de réunion.
        </p>
      ) : (
        rows.map((m) => (
          <Card key={String(m.id)}>
            <CardHeader className="pb-2">
              <CardTitle className="flex flex-wrap items-center gap-2 text-base">
                {String(m.subject)}
                <Badge variant="outline">{String(m.status)}</Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-1 text-sm text-slate-600">
              <p>{String(m.studentName)}</p>
              {m.meetingLink ? (
                <a href={String(m.meetingLink)} className="text-blue-600 hover:underline">
                  Lien réunion
                </a>
              ) : null}
              {m.meetingLocation ? <p>Lieu : {String(m.meetingLocation)}</p> : null}
              {m.adminResponse ? <p className="text-slate-800">{String(m.adminResponse)}</p> : null}
            </CardContent>
          </Card>
        ))
      )}
    </PortalSubpage>
  )
}
