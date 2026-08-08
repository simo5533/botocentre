"use client"

import { useState, type FormEvent } from "react"
import { FileUp, Loader2, Send } from "lucide-react"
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

export type EnrollmentRegistrationType = "school" | "application"

export type SchoolRegistrationRequestFormProps = {
  /** Libellé du bouton principal */
  submitLabel?: string
  submittingLabel?: string
  cancelLabel?: string
  onCancel?: () => void
  onSuccess?: () => void | Promise<void>
  /** Endpoint de soumission (défaut : API publique) */
  endpoint?: string
  /**
   * Type d’inscription envoyé au backend.
   * Défaut : « school » (demandes d’admission).
   */
  registrationType?: EnrollmentRegistrationType
}

/**
 * Formulaire d’inscription (champs dossier élève).
 * Le type est fixé par props — aucun sélecteur UI.
 */
export function SchoolRegistrationRequestForm({
  submitLabel = "Envoyer l’inscription",
  submittingLabel = "Envoi…",
  cancelLabel = "Annuler",
  onCancel,
  onSuccess,
  endpoint = "/api/public/enrollment-request",
  registrationType = "school",
}: SchoolRegistrationRequestFormProps) {
  const [filiere, setFiliere] = useState<Niveau | "">("")
  const [annee, setAnnee] = useState("")
  const [firstName, setFirstName] = useState("")
  const [lastName, setLastName] = useState("")
  const [email, setEmail] = useState("")
  const [phone, setPhone] = useState("")
  const [fatherName, setFatherName] = useState("")
  const [motherName, setMotherName] = useState("")
  const [dateOfBirth, setDateOfBirth] = useState("")
  const [placeOfBirth, setPlaceOfBirth] = useState("")
  const [cin, setCin] = useState("")
  const [address, setAddress] = useState("")
  const [postalCode, setPostalCode] = useState("")
  const [city, setCity] = useState("")
  const [codeMassar, setCodeMassar] = useState("")
  const [documentFile, setDocumentFile] = useState<File | null>(null)
  const [tutorFullName, setTutorFullName] = useState("")
  const [tutorPhone, setTutorPhone] = useState("")
  const [tutorRelation, setTutorRelation] = useState("")
  const [parentEmail, setParentEmail] = useState("")
  const [applicantMessage, setApplicantMessage] = useState("")
  const [sending, setSending] = useState(false)
  const [error, setError] = useState("")

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError("")
    if (!filiere || !annee) {
      setError("Choisissez le niveau scolaire et la classe.")
      return
    }
    setSending(true)
    try {
      const form = new FormData()
      form.append("registrationType", registrationType)
      form.append("firstName", firstName.trim())
      form.append("lastName", lastName.trim())
      form.append("email", email.trim())
      form.append("filiere", filiere)
      form.append("annee", annee)
      if (phone.trim()) form.append("phone", phone.trim())
      if (cin.trim()) form.append("cin", cin.trim())
      if (codeMassar.trim()) form.append("codeMassar", codeMassar.trim())
      if (fatherName.trim()) form.append("fatherName", fatherName.trim())
      if (motherName.trim()) form.append("motherName", motherName.trim())
      if (dateOfBirth) form.append("dateOfBirth", dateOfBirth)
      if (placeOfBirth.trim()) form.append("placeOfBirth", placeOfBirth.trim())
      if (address.trim()) form.append("address", address.trim())
      if (postalCode.trim()) form.append("postalCode", postalCode.trim())
      if (city.trim()) form.append("city", city.trim())
      if (tutorFullName.trim()) form.append("tutorFullName", tutorFullName.trim())
      if (tutorPhone.trim()) form.append("tutorPhone", tutorPhone.trim())
      if (tutorRelation.trim()) form.append("tutorRelation", tutorRelation.trim())
      if (parentEmail.trim()) form.append("parentEmail", parentEmail.trim())
      if (applicantMessage.trim()) form.append("applicantMessage", applicantMessage.trim())
      if (documentFile) form.append("document", documentFile)

      const res = await fetch(endpoint, {
        method: "POST",
        body: form,
        credentials: "include",
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setError(
          typeof data?.error === "string" && data.error.trim()
            ? data.error
            : "Impossible d’enregistrer la demande. Vérifiez les informations et réessayez.",
        )
        return
      }
      await onSuccess?.()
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
        <p className="text-sm font-semibold text-slate-800">Coordonnées</p>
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
            <Label>Téléphone</Label>
            <Input type="tel" inputMode="tel" className="mt-1" value={phone} onChange={(e) => setPhone(e.target.value)} disabled={sending} />
          </div>
          <div>
            <Label>Date de naissance</Label>
            <Input type="date" className="mt-1" value={dateOfBirth} onChange={(e) => setDateOfBirth(e.target.value)} disabled={sending} />
          </div>
        </div>
        <div>
          <Label>Email *</Label>
          <Input type="email" className="mt-1" value={email} onChange={(e) => setEmail(e.target.value)} required disabled={sending} />
        </div>
        <div>
          <Label>Lieu de naissance</Label>
          <Input className="mt-1" value={placeOfBirth} onChange={(e) => setPlaceOfBirth(e.target.value)} disabled={sending} />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <Label>Nom du père</Label>
            <Input className="mt-1" value={fatherName} onChange={(e) => setFatherName(e.target.value)} disabled={sending} />
          </div>
          <div>
            <Label>Nom de la mère</Label>
            <Input className="mt-1" value={motherName} onChange={(e) => setMotherName(e.target.value)} disabled={sending} />
          </div>
          <div>
            <Label>CIN</Label>
            <Input className="mt-1" value={cin} onChange={(e) => setCin(e.target.value)} disabled={sending} />
          </div>
        </div>
        <div>
          <Label>Adresse</Label>
          <Input className="mt-1" value={address} onChange={(e) => setAddress(e.target.value)} disabled={sending} />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <Label>Code postal</Label>
            <Input className="mt-1" value={postalCode} onChange={(e) => setPostalCode(e.target.value)} disabled={sending} />
          </div>
          <div>
            <Label>Ville</Label>
            <Input className="mt-1" value={city} onChange={(e) => setCity(e.target.value)} disabled={sending} />
          </div>
        </div>
        <div>
          <Label>Code Massar (si connu)</Label>
          <Input className="mt-1" value={codeMassar} onChange={(e) => setCodeMassar(e.target.value)} disabled={sending} />
        </div>
        <div>
          <Label className="inline-flex items-center gap-1.5">
            <FileUp className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
            Document (optionnel)
          </Label>
          <Input
            type="file"
            accept=".pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/*"
            className="mt-1 cursor-pointer file:mr-3 file:rounded-md file:border-0 file:bg-blue-50 file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-blue-700"
            onChange={(e) => setDocumentFile(e.target.files?.[0] ?? null)}
            disabled={sending}
          />
          {documentFile ? <p className="mt-1 text-xs font-medium text-slate-700">{documentFile.name}</p> : null}
        </div>
      </div>

      <div className="space-y-3 rounded-lg border border-slate-200 p-3 sm:p-4">
        <p className="text-sm font-semibold text-slate-700">Responsable / parent (optionnel)</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <Label>Lien avec l&apos;élève</Label>
            <select
              className="mt-1 flex h-9 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm"
              value={tutorRelation || "_none"}
              onChange={(e) => setTutorRelation(e.target.value === "_none" ? "" : e.target.value)}
              disabled={sending}
            >
              <option value="_none">Non précisé</option>
              <option value="Père">Père</option>
              <option value="Mère">Mère</option>
              <option value="Tuteur légal">Tuteur légal</option>
              <option value="Autre personne">Autre personne</option>
            </select>
          </div>
          <div>
            <Label>Nom du responsable</Label>
            <Input className="mt-1" value={tutorFullName} onChange={(e) => setTutorFullName(e.target.value)} disabled={sending} />
          </div>
          <div>
            <Label>Téléphone responsable</Label>
            <Input type="tel" className="mt-1" value={tutorPhone} onChange={(e) => setTutorPhone(e.target.value)} disabled={sending} />
          </div>
        </div>
        <div>
          <Label>Email parent (compte portail parent)</Label>
          <Input type="email" className="mt-1" value={parentEmail} onChange={(e) => setParentEmail(e.target.value)} disabled={sending} />
        </div>
      </div>

      <div>
        <Label>Message pour l&apos;administration</Label>
        <textarea
          className="mt-1 min-h-[80px] w-full rounded-md border border-slate-200 px-3 py-2 text-sm"
          value={applicantMessage}
          onChange={(e) => setApplicantMessage(e.target.value)}
          disabled={sending}
        />
      </div>

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        {onCancel ? (
          <Button type="button" variant="outline" className="min-h-11 w-full sm:w-auto" onClick={onCancel} disabled={sending}>
            {cancelLabel}
          </Button>
        ) : null}
        <Button type="submit" disabled={sending} className="min-h-11 w-full bg-[#2563EB] hover:bg-[#1D4ED8] sm:w-auto sm:min-w-[12rem]">
          {sending ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
              {submittingLabel}
            </>
          ) : (
            <>
              <Send className="mr-2 h-4 w-4" aria-hidden="true" />
              {submitLabel}
            </>
          )}
        </Button>
      </div>
    </form>
  )
}
