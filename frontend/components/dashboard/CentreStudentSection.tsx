'use client'
import { useCallback, useEffect, useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/frontend/components/ui/card'
import { Button } from '@/frontend/components/ui/button'
type Dossier = {
  schoolYear: string
  enrollments: {
    id: number
    subjectName: string
    status: string
    feeAmount: string
    group: {
      name: string
      scheduleSlots: {
        dayOfWeek: number
        startTime: string
        endTime: string
        room: string | null
        professor: { firstName: string | null; lastName: string | null } | null
      }[]
    } | null
  }[]
  invoices: {
    id: number
    subjectName: string
    yearMonth: string
    dueDate: string
    cancelledAt: string | null
    remaining: number
    amount: number
    paid: number
    discount: number
    payments: { id: number; receiptNumber: string | null }[]
  }[]
}
const days = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi']
export function CentreStudentSection({
  endpoint = '/api/student/centre',
  receiptBase = '/api/student/centre/receipts',
}: {
  endpoint?: string
  receiptBase?: string
}) {
  const [data, setData] = useState<Dossier | null>(null),
    [error, setError] = useState('')
  const load = useCallback(async () => {
    setError('')
    try {
      const res = await fetch(endpoint, { cache: 'no-store' })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error)
      setData(json.data)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Chargement impossible')
    }
  }, [endpoint])
  useEffect(() => {
    load()
  }, [load])
  return (
    <div className="space-y-5">
      <div className="flex justify-between gap-3">
        <h2 className="text-2xl font-bold">Mes matières, mes groupes et mes paiements</h2>
        <Button variant="outline" onClick={load}>
          Actualiser
        </Button>
      </div>
      {error && <p role="alert">{error}</p>}
      {!data && !error && <p>Chargement de votre dossier…</p>}
      {data && (
        <>
          <p>Période scolaire : {data.schoolYear}</p>
          <div className="grid gap-4 md:grid-cols-2">
            {data.enrollments.map(e => (
              <Card key={e.id}>
                <CardHeader>
                  <CardTitle>{e.subjectName}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  <p>
                    {e.status === 'ACTIVE'
                      ? 'Inscription active'
                      : e.status === 'SUSPENDED'
                        ? 'Suspendue'
                        : 'Arrêtée'}{' '}
                    · {e.feeAmount} DH / mois
                  </p>
                  <p>Groupe : {e.group?.name ?? 'En attente d’affectation'}</p>
                  {e.status === 'ACTIVE' &&
                    e.group?.scheduleSlots.map((s, idx) => (
                      <p key={idx} className="text-sm">
                        {days[s.dayOfWeek]} {s.startTime}–{s.endTime} ·{' '}
                        {s.room ?? 'Salle à préciser'} ·{' '}
                        {s.professor
                          ? `${s.professor.firstName ?? ''} ${s.professor.lastName ?? ''}`
                          : 'Professeur à préciser'}
                      </p>
                    ))}
                </CardContent>
              </Card>
            ))}
          </div>
          {!data.enrollments.length && (
            <p>
              Vous n’avez pas encore d’inscription matière pour cette période. Contactez le centre.
            </p>
          )}
          <Card>
            <CardHeader>
              <CardTitle>Échéances et reçus</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {data.invoices.map(i => (
                <div key={i.id} className="rounded-lg border p-4">
                  <div className="flex flex-wrap justify-between gap-2">
                    <strong>
                      {i.subjectName} · {i.yearMonth}
                    </strong>
                    <span>
                      {i.cancelledAt
                        ? 'Annulée'
                        : i.remaining
                          ? `Reste : ${i.remaining.toFixed(2)} DH`
                          : 'Réglée'}
                    </span>
                  </div>
                  <p className="text-sm">
                    Échéance : {i.dueDate.slice(0, 10)} · Tarif : {i.amount.toFixed(2)} DH · Reçu :{' '}
                    {i.paid.toFixed(2)} DH · Remise : {i.discount.toFixed(2)} DH
                  </p>
                  <div className="mt-2 flex flex-wrap gap-3">
                    {i.payments
                      .filter(p => p.receiptNumber)
                      .map(p => (
                        <a
                          className="text-blue-700 underline"
                          key={p.id}
                          target="_blank"
                          rel="noreferrer"
                          href={`${receiptBase}/${p.id}`}
                        >
                          Télécharger le reçu {p.receiptNumber}
                        </a>
                      ))}
                  </div>
                </div>
              ))}
              {!data.invoices.length && (
                <p>Le centre n’a pas encore émis d’échéance pour votre dossier.</p>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  )
}
