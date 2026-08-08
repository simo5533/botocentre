"use client"

import { useState, type FormEvent } from "react"
import { FileUp, Loader2, UserRoundPlus } from "lucide-react"
import { Button } from "@/frontend/components/ui/button"
import { Input } from "@/frontend/components/ui/input"
import { Label } from "@/frontend/components/ui/label"
import {
  NIVEAUX,
  ANNEE_PAR_NIVEAU,
  LABEL_NIVEAU,
  LABEL_ANNEE,
  type Niveau,
} from "@/lib/school-levels"

export type ApplicationAccountFormProps = {
  onCancel?: () => void
  onSuccess?: (payload: { studentId?: number; email: string }) => void | Promise<void>
}

/**
 * Création directe d’un compte BotoSchool (élève déjà admis).
 * Ne crée pas de demande en attente — POST /api/admin/students.
 */
export function ApplicationAccountForm({ onCancel, onSuccess }: ApplicationAccountFormProps) {
  const [filiere, setFiliere] = useState<Niveau | "">("")
  const [annee, setAnnee] = useState("")
  const [firstName, setFirstName] = useState("")
  const [lastName, setLastName] = useState("")
  const [email, setEmail] = useState("")
  const [phone, setPhone] = useState("")
  const [password, setPassword] = useState("")
  const [codeMassar, setCodeMassar] = useState("")
  const [cin, setCin] = useState("")
  const [fatherName, setFatherName] = useState("")
  const [tutorPhone, setTutorPhone] = useState("")
  const [sending, setSending] = useState(false)
  const [error, setError] = useState("")

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError("")
    if (!filiere || !annee) {
      setError("Choisissez le niveau scolaire et la classe.")
      return
    }
    if (password.trim().length < 6) {
      setError("Le mot de passe initial doit contenir au moins 6 caractères.")
      return
    }
    setSending(true)
    try {
      const res = await fetch("/api/admin/students", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          email: email.trim(),
          password: password.trim(),
          phone: phone.trim() || undefined,
          codeMassar: codeMassar.trim() || undefined,
          cin: cin.trim() || undefined,
          fatherName: fatherName.trim() || undefined,
          tutorPhone: tutorPhone.trim() || undefined,
          tutorRelation: tutorPhone.trim() || fatherName.trim() ? "Père" : undefined,
          filiere,
          annee,
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setError(
          typeof data?.error === "string" && data.error.trim()
            ? data.error
            : "Impossible de créer le compte. Vérifiez les informations et les doublons éventuels.",
        )
        return
      }
      await onSuccess?.({
        studentId: data?.data?.id ?? data?.data?.student?.id,
        email: email.trim(),
      })
    } catch {
      setError("Erreur réseau. Réessayez plus tard.")
    } finally {
      setSending(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-5">
      {error ? (
        <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">
          {error}
        </p>
      ) : null}

      <div className="space-y-3 rounded-lg border border-[#2563EB]/15 bg-[#EFF6FF]/50 p-3 sm:p-4">
        <p className="text-sm font-semibold text-slate-800">Niveau scolaire</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <Label>{LABEL_NIVEAU}</Label>
            <select
              className="mt-1 flex h-10 w-full rounded-md border border-slate-200 bg-white px-3 text-sm"
              value={filiere}
              onChange={(e) => {
                setFiliere(e.target.value as Niveau)
                setAnnee("")
              }}
              required
              disabled={sending}
            >
              <option value="">— Choisir —</option>
              {NIVEAUX.map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </div>
          <div>
            <Label>{LABEL_ANNEE}</Label>
            <select
              className="mt-1 flex h-10 w-full rounded-md border border-slate-200 bg-white px-3 text-sm"
              value={annee}
              onChange={(e) => setAnnee(e.target.value)}
              required
              disabled={!filiere || sending}
            >
              <option value="">— Choisir —</option>
              {(filiere ? ANNEE_PAR_NIVEAU[filiere] : []).map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="space-y-3 rounded-lg border border-slate-200 p-3 sm:p-4">
        <p className="text-sm font-semibold text-slate-800">Compte élève</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <Label>Prénom *</Label>
            <Input className="mt-1" value={firstName} onChange={(e) => setFirstName(e.target.value)} required disabled={sending} />
          </div>
          <div>
            <Label>Nom *</Label>
            <Input className="mt-1" value={lastName} onChange={(e) => setLastName(e.target.value)} required disabled={sending} />
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <Label>Email *</Label>
            <Input type="email" className="mt-1" value={email} onChange={(e) => setEmail(e.target.value)} required disabled={sending} />
          </div>
          <div>
            <Label>Mot de passe initial *</Label>
            <Input
              type="password"
              className="mt-1"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={6}
              disabled={sending}
              placeholder="Min. 6 caractères"
            />
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <Label>Téléphone</Label>
            <Input type="tel" className="mt-1" value={phone} onChange={(e) => setPhone(e.target.value)} disabled={sending} />
          </div>
          <div>
            <Label>Code Massar</Label>
            <Input className="mt-1" value={codeMassar} onChange={(e) => setCodeMassar(e.target.value)} disabled={sending} />
          </div>
          <div>
            <Label>CIN</Label>
            <Input className="mt-1" value={cin} onChange={(e) => setCin(e.target.value)} disabled={sending} />
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <Label>Nom du père</Label>
            <Input className="mt-1" value={fatherName} onChange={(e) => setFatherName(e.target.value)} disabled={sending} />
          </div>
          <div>
            <Label>Téléphone du père</Label>
            <Input type="tel" className="mt-1" value={tutorPhone} onChange={(e) => setTutorPhone(e.target.value)} disabled={sending} />
          </div>
        </div>
        <p className="flex items-start gap-2 text-xs text-slate-500">
          <FileUp className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          Les pièces scolaires peuvent être ajoutées ensuite depuis la fiche élève.
        </p>
      </div>

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        {onCancel ? (
          <Button type="button" variant="outline" className="min-h-11 w-full sm:w-auto" onClick={onCancel} disabled={sending}>
            Annuler
          </Button>
        ) : null}
        <Button type="submit" disabled={sending} className="min-h-11 w-full bg-[#2563EB] hover:bg-[#1D4ED8] sm:w-auto sm:min-w-[12rem]">
          {sending ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
              Création en cours…
            </>
          ) : (
            <>
              <UserRoundPlus className="mr-2 h-4 w-4" aria-hidden="true" />
              Créer le compte
            </>
          )}
        </Button>
      </div>
    </form>
  )
}
