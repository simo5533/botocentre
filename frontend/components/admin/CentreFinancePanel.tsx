'use client'
import { useCallback, useEffect, useState } from 'react'
import { Button } from '@/frontend/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/frontend/components/ui/card'
import { Input } from '@/frontend/components/ui/input'

type Invoice = {
  id: number
  student: { id: number; firstName: string; lastName: string }
  subjectName: string
  yearMonth: string
  dueDate: string
  remaining: number
  amount: number
  paid: number
  discount: number
  payments: { id: number; receiptNumber: string | null }[]
}
export function CentreFinancePanel() {
  const [month, setMonth] = useState(() =>
    new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Africa/Casablanca',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    })
      .format(new Date())
      .slice(0, 7)
  )
  const [invoices, setInvoices] = useState<Invoice[]>([])
  const [settings, setSettings] = useState({
    dueDay: 5,
    beforeDays: 3,
    repeatDays: 7,
    automatic: false,
  })
  const [busy, setBusy] = useState(false),
    [message, setMessage] = useState('')
  const [query, setQuery] = useState(''),
    [legacy, setLegacy] = useState<
      {
        id: number
        studentId: number
        amount: string
        remise: string
        student: { firstName: string; lastName: string }
      }[]
    >([])
  const [selected, setSelected] = useState<Invoice | null>(null)
  const [amount, setAmount] = useState(''),
    [discount, setDiscount] = useState('0'),
    [method, setMethod] = useState('CASH')
  const [key, setKey] = useState('')
  const load = useCallback(async () => {
    const res = await fetch(`/api/admin/centre-finance?yearMonth=${month}`, { cache: 'no-store' })
    const data = await res.json()
    if (!res.ok) throw new Error(data.error)
    setInvoices(data.data.invoices)
    setSettings(data.data.settings)
    setLegacy(data.data.needsReconciliation)
  }, [month])
  useEffect(() => {
    load().catch(e => setMessage(e.message))
  }, [load])
  async function act(body: unknown) {
    setBusy(true)
    setMessage('')
    try {
      const res = await fetch('/api/admin/centre-finance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      await load()
      return data.data
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Opération impossible')
      return null
    } finally {
      setBusy(false)
    }
  }
  const money = (n: number) => `${n.toFixed(2)} DH`
  const filtered = invoices.filter(i =>
    `${i.student.firstName} ${i.student.lastName} ${i.subjectName}`
      .toLowerCase()
      .includes(query.toLowerCase())
  )
  return (
    <Card>
      <CardHeader>
        <CardTitle>Échéances et reçus du centre</CardTitle>
        <p className="text-sm text-slate-600">
          Une échéance par matière et par mois. Les acomptes et remises diminuent le reste à payer.
          Les anciens encaissements restent dans l’historique ci-dessous.
        </p>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="flex flex-wrap items-end gap-3">
          <label>
            Mois
            <Input type="month" value={month} onChange={e => setMonth(e.target.value)} />
          </label>
          <Button
            disabled={busy}
            onClick={async () => {
              const result = await act({ action: 'generate', yearMonth: month })
              if (result) setMessage(`${result.created} échéance(s) créée(s).`)
            }}
          >
            Créer les échéances du mois
          </Button>
          <Button
            variant="outline"
            disabled={busy}
            onClick={async () => {
              const result = await act({ action: 'remind' })
              if (result)
                setMessage(
                  `${result.sent} rappel(s) envoyé(s) dans les portails élèves et parents.`
                )
            }}
          >
            Envoyer les rappels dus
          </Button>
        </div>
        <fieldset className="space-y-3 rounded-xl border p-4">
          <legend>Rappels de paiement</legend>
          <div className="flex flex-wrap items-end gap-4">
            <label>
              Jour d’échéance
              <Input
                type="number"
                min={1}
                max={28}
                value={settings.dueDay}
                onChange={e => setSettings({ ...settings, dueDay: Number(e.target.value) })}
              />
            </label>
            <label>
              Prévenir avant (jours)
              <Input
                type="number"
                min={0}
                max={14}
                value={settings.beforeDays}
                onChange={e => setSettings({ ...settings, beforeDays: Number(e.target.value) })}
              />
            </label>
            <label>
              Relancer après (jours)
              <Input
                type="number"
                min={1}
                max={31}
                value={settings.repeatDays}
                onChange={e => setSettings({ ...settings, repeatDays: Number(e.target.value) })}
              />
            </label>
            <label className="flex gap-2">
              <input
                type="checkbox"
                checked={settings.automatic}
                onChange={e => setSettings({ ...settings, automatic: e.target.checked })}
              />
              Activer les rappels automatiques
            </label>
            <Button
              variant="outline"
              disabled={busy}
              onClick={async () => {
                if (await act({ action: 'settings', settings }))
                  setMessage('Paramètres enregistrés. Les dates déjà émises sont conservées.')
              }}
            >
              Enregistrer les règles
            </Button>
          </div>
          <p className="text-xs text-slate-500">
            Notifications dans les portails, avant l’échéance, le jour prévu puis pendant le retard.
            Aucune relance après règlement. L’automatisation nécessite la tâche quotidienne du
            serveur.
          </p>
        </fieldset>
        {message && (
          <p role="status" className="rounded-lg bg-blue-50 p-3">
            {message}
          </p>
        )}
        {!!legacy.length && (
          <div className="space-y-2 rounded-lg bg-amber-50 p-3">
            <p>
              Encaissements historiques à rapprocher : créez les échéances du mois, puis affectez
              les anciens encaissements. Aucun mouvement de caisse supplémentaire ne sera créé. Les
              rappels et nouveaux encaissements sont bloqués pour les dossiers non rapprochés.
            </p>
            {legacy.map(p => (
              <div key={p.id} className="flex flex-wrap items-center gap-3">
                <span>
                  {p.student.lastName} {p.student.firstName} : {p.amount} DH, remise {p.remise} DH
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={busy}
                  onClick={async () => {
                    if (await act({ action: 'reconcile', paymentId: p.id }))
                      setMessage('Encaissement rapproché et reçu disponible.')
                  }}
                >
                  Répartir sur les matières du mois
                </Button>
              </div>
            ))}
          </div>
        )}
        <div className="flex flex-wrap gap-6 text-sm">
          <strong>À régler : {money(invoices.reduce((s, i) => s + i.remaining, 0))}</strong>
          <span>Encaissé : {money(invoices.reduce((s, i) => s + i.paid, 0))}</span>
          <span>Remises : {money(invoices.reduce((s, i) => s + i.discount, 0))}</span>
        </div>
        <Input
          aria-label="Rechercher une échéance"
          placeholder="Rechercher un élève ou une matière"
          value={query}
          onChange={e => setQuery(e.target.value)}
        />
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr>
                {['Élève', 'Matière', 'Échéance', 'Montant', 'Reste', 'Paiement et reçus'].map(
                  t => (
                    <th key={t} className="p-3">
                      {t}
                    </th>
                  )
                )}
              </tr>
            </thead>
            <tbody>
              {filtered.map(i => (
                <tr key={i.id} className="border-t">
                  <td className="p-3">
                    {i.student.lastName} {i.student.firstName}
                  </td>
                  <td className="p-3">{i.subjectName}</td>
                  <td className="p-3">{i.dueDate.slice(0, 10)}</td>
                  <td className="p-3">{money(i.amount)}</td>
                  <td className="p-3">{i.remaining ? money(i.remaining) : 'Réglé'}</td>
                  <td className="p-3">
                    <div className="flex flex-wrap gap-2">
                      {i.remaining > 0 && (
                        <Button
                          size="sm"
                          disabled={busy}
                          onClick={() => {
                            setSelected(i)
                            setAmount(i.remaining.toFixed(2))
                            setDiscount('0')
                            setKey(crypto.randomUUID())
                          }}
                        >
                          Encaisser
                        </Button>
                      )}
                      {i.payments
                        .filter(p => p.receiptNumber)
                        .map(p => (
                          <a
                            key={p.id}
                            className="underline"
                            href={`/api/admin/centre-finance/receipts/${p.id}`}
                            target="_blank"
                            rel="noreferrer"
                          >
                            {p.receiptNumber}
                          </a>
                        ))}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!filtered.length && (
            <p className="p-5 text-slate-500">
              Aucune échéance pour cette sélection. Créez les échéances après avoir inscrit les
              élèves aux matières.
            </p>
          )}
        </div>
        {selected && (
          <form
            className="space-y-3 rounded-xl border border-blue-200 bg-blue-50 p-5"
            onSubmit={async e => {
              e.preventDefault()
              const result = await act({
                action: 'pay',
                invoiceId: selected.id,
                amount: Number(amount),
                remise: Number(discount),
                paymentMethod: method,
                requestKey: key,
              })
              if (result) {
                setSelected(null)
                setMessage(`Paiement enregistré. Reçu ${result.receiptNumber}.`)
              }
            }}
          >
            <h3 className="font-semibold">
              Encaisser · {selected.student.firstName} {selected.student.lastName} ·{' '}
              {selected.subjectName}
            </h3>
            <div className="flex flex-wrap gap-4">
              <label>
                Montant reçu (DH)
                <Input
                  required
                  type="number"
                  min={0}
                  max={selected.remaining}
                  step="0.01"
                  value={amount}
                  onChange={e => setAmount(e.target.value)}
                />
              </label>
              <label>
                Remise (DH)
                <Input
                  required
                  type="number"
                  min={0}
                  max={selected.remaining}
                  step="0.01"
                  value={discount}
                  onChange={e => setDiscount(e.target.value)}
                />
              </label>
              <label>
                Mode
                <select
                  className="block h-10 rounded border px-3"
                  value={method}
                  onChange={e => setMethod(e.target.value)}
                >
                  <option value="CASH">Espèces</option>
                  <option value="CHEQUE">Chèque</option>
                  <option value="TRANSFER">Virement</option>
                  <option value="OTHER">Autre</option>
                </select>
              </label>
            </div>
            <Button disabled={busy} type="submit">
              {busy ? 'Enregistrement…' : 'Valider et créer le reçu'}
            </Button>{' '}
            <Button
              type="button"
              variant="outline"
              disabled={busy}
              onClick={() => setSelected(null)}
            >
              Annuler
            </Button>
          </form>
        )}
      </CardContent>
    </Card>
  )
}
