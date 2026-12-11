'use client'
import { useEffect, useState } from 'react'
import { CentreStudentSection } from '@/frontend/components/dashboard/CentreStudentSection'
export default function ParentPaymentsPage() {
  const [children, setChildren] = useState<{ id: number; firstName: string; lastName: string }[]>(
    []
  )
  const [studentId, setStudentId] = useState(0),
    [error, setError] = useState('')
  useEffect(() => {
    fetch('/api/parent/me', { credentials: 'include' })
      .then(r => r.json())
      .then(d => {
        if (!d.success) throw new Error(d.error)
        const children = d.data.students ?? d.data.parent?.students ?? []
        setChildren(children)
        setStudentId(children[0]?.id ?? 0)
      })
      .catch(e => setError(e.message))
  }, [])
  return (
    <div className="space-y-6 p-4 md:p-8">
      <h1 className="text-2xl font-bold">Suivi du centre et paiements de mes enfants</h1>
      {error && <p role="alert">{error}</p>}
      <label>
        Enfant
        <select
          className="ml-3 rounded-lg border p-2"
          value={studentId}
          onChange={e => setStudentId(Number(e.target.value))}
        >
          {children.map(c => (
            <option key={c.id} value={c.id}>
              {c.firstName} {c.lastName}
            </option>
          ))}
        </select>
      </label>
      {studentId > 0 && (
        <CentreStudentSection
          key={studentId}
          endpoint={`/api/parent/centre?studentId=${studentId}`}
          receiptBase="/api/parent/centre/receipts"
        />
      )}
    </div>
  )
}
