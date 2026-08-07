"use client"

import { useState, type FormEvent } from "react"
import Link from "next/link"
import { PortalBrandLogo } from "@/frontend/components/portal/PortalBrandLogo"
import { ArrowLeft, FileUp, Loader2, Send, CheckCircle2 } from "lucide-react"
import { Button } from "@/frontend/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/frontend/components/ui/card"
import { Input } from "@/frontend/components/ui/input"
import { Label } from "@/frontend/components/ui/label"
import { SocialLinksBar } from "@/frontend/components/SocialLinksBar"
import { MobileBrandBar } from "@/frontend/components/MobileBrandBar"
import {
  NIVEAUX,
  ANNEE_PAR_NIVEAU,
  LABEL_NIVEAU,
  LABEL_ANNEE,
  type Niveau,
} from "@/lib/school-levels"
import {
  RegistrationTypeSelector,
  type RegistrationType,
} from "@/frontend/components/inscription/RegistrationTypeSelector"

export default function InscriptionPage() {
  const [registrationType, setRegistrationType] = useState<RegistrationType>("school")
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
  const [success, setSuccess] = useState(false)

  const isAppRegistration = registrationType === "application"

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
      if (documentFile) form.append("document", documentFile)

      if (!isAppRegistration) {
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
      } else if (tutorPhone.trim()) {
        // Téléphone du père (parcours application)
        form.append("tutorPhone", tutorPhone.trim())
        form.append("tutorRelation", "Père")
      }

      const res = await fetch("/api/public/enrollment-request", {
        method: "POST",
        body: form,
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setError(data?.error ?? "Envoi impossible")
        return
      }
      setSuccess(true)
    } catch {
      setError("Erreur réseau. Réessayez plus tard.")
    } finally {
      setSending(false)
    }
  }

  if (success) {
    return (
      <div className="flex min-h-dvh items-center justify-center p-4">
        <Card className="w-full max-w-md border-blue-100/80 bg-white/95 shadow-lg">
          <CardContent className="pt-8 pb-8 text-center space-y-4">
            <CheckCircle2 className="w-14 h-14 text-emerald-600 mx-auto" />
            <h1 className="portal-title text-xl">Inscription enregistrée</h1>
            <p className="text-sm text-slate-600">
              L&apos;administration vérifiera vos informations. Vous serez contacté par email une fois la demande
              traitée.
            </p>
            <Button asChild className="w-full bg-[#2563EB] hover:bg-[#1D4ED8]">
              <Link href="/login">Retour à la connexion</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="relative min-h-dvh px-3 py-4 sm:px-4 sm:py-8">
      <div className="max-w-2xl mx-auto space-y-4 sm:space-y-6">
        <div className="sticky top-0 z-20 -mx-3 px-3 py-2 sm:static sm:mx-0 sm:px-0 sm:py-0 bg-white/90 backdrop-blur-sm border-b border-[#2563EB]/10 sm:bg-transparent sm:backdrop-blur-none sm:border-0">
          <MobileBrandBar className="sm:hidden" />
          <div className="mt-2 flex flex-col gap-2 sm:mt-0 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
            <Link
              href="/login"
              className="inline-flex items-center text-sm text-[#2563EB] hover:underline"
            >
              <ArrowLeft className="w-4 h-4 mr-1 shrink-0" />
              Retour à la connexion
            </Link>
            <SocialLinksBar className="shrink-0 justify-center sm:justify-end" iconClassName="h-4 w-4" />
          </div>
        </div>

        <div className="flex justify-center">
          <PortalBrandLogo
            className="h-20 w-auto max-w-[96px] sm:h-24 sm:max-w-[112px]"
            priority
          />
        </div>

        <Card className="border-[#2563EB]/15 shadow-md">
          <CardHeader className="px-4 py-4 sm:px-6 sm:py-6">
            <CardTitle className="portal-title text-xl sm:text-2xl">Ajouter une inscription</CardTitle>
            <CardDescription className="text-sm">
              Remplissez le formulaire ci-dessous. L&apos;administration vérifiera vos informations avant de créer
              votre compte élève.
            </CardDescription>
          </CardHeader>
          <CardContent className="px-4 pb-4 sm:px-6 sm:pb-6">
            <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-5">
              {error && (
                <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2" role="alert">
                  {error}
                </p>
              )}

              <RegistrationTypeSelector
                value={registrationType}
                onChange={setRegistrationType}
                disabled={sending}
              />

              <div className="rounded-lg border border-[#2563EB]/15 bg-[#EFF6FF]/50 p-3 sm:p-4 space-y-3">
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
                      disabled={!filiere}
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

              <div className="rounded-lg border border-slate-200 p-3 sm:p-4 space-y-3">
                <p className="text-sm font-semibold text-slate-800">Coordonnées</p>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <Label>Prénom *</Label>
                    <Input className="mt-1" value={firstName} onChange={(e) => setFirstName(e.target.value)} required />
                  </div>
                  <div>
                    <Label>Nom *</Label>
                    <Input className="mt-1" value={lastName} onChange={(e) => setLastName(e.target.value)} required />
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <Label>Téléphone</Label>
                    <Input
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel"
                      className="mt-1"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="06 XX XX XX XX"
                    />
                  </div>
                  {isAppRegistration ? (
                    <div>
                      <Label>Code Massar</Label>
                      <Input className="mt-1" value={codeMassar} onChange={(e) => setCodeMassar(e.target.value)} />
                    </div>
                  ) : (
                    <div>
                      <Label>Date de naissance</Label>
                      <Input
                        type="date"
                        className="mt-1"
                        value={dateOfBirth}
                        onChange={(e) => setDateOfBirth(e.target.value)}
                      />
                    </div>
                  )}
                </div>

                {isAppRegistration ? (
                  <>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <Label>CIN</Label>
                        <Input className="mt-1" value={cin} onChange={(e) => setCin(e.target.value)} />
                      </div>
                      <div>
                        <Label>Email *</Label>
                        <Input
                          type="email"
                          className="mt-1"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          required
                          placeholder="vous@email.ma"
                        />
                      </div>
                    </div>

                    <div>
                      <Label className="inline-flex items-center gap-1.5">
                        <FileUp className="h-3.5 w-3.5 text-slate-500" />
                        Pièce scolaire
                      </Label>
                      <Input
                        type="file"
                        accept=".pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/*"
                        className="mt-1 cursor-pointer file:mr-3 file:rounded-md file:border-0 file:bg-blue-50 file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-blue-700"
                        onChange={(e) => setDocumentFile(e.target.files?.[0] ?? null)}
                      />
                      <p className="mt-1 text-xs text-slate-500">
                        PDF ou image (max. 8 Mo) — bulletin, certificat de scolarité, etc.
                      </p>
                      {documentFile ? (
                        <p className="mt-1 text-xs font-medium text-slate-700">{documentFile.name}</p>
                      ) : null}
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <Label>Nom du père</Label>
                        <Input className="mt-1" value={fatherName} onChange={(e) => setFatherName(e.target.value)} />
                      </div>
                      <div>
                        <Label>Téléphone du père</Label>
                        <Input
                          type="tel"
                          inputMode="tel"
                          autoComplete="tel"
                          className="mt-1"
                          value={tutorPhone}
                          onChange={(e) => setTutorPhone(e.target.value)}
                          placeholder="06 XX XX XX XX"
                        />
                      </div>
                    </div>
                  </>
                ) : (
                  <>
                    <div>
                      <Label>Email *</Label>
                      <Input
                        type="email"
                        className="mt-1"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                        placeholder="vous@email.ma"
                      />
                    </div>

                    <div>
                      <Label>Lieu de naissance</Label>
                      <Input
                        className="mt-1"
                        value={placeOfBirth}
                        onChange={(e) => setPlaceOfBirth(e.target.value)}
                        placeholder="Ville, pays…"
                      />
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <Label>Nom du père</Label>
                        <Input className="mt-1" value={fatherName} onChange={(e) => setFatherName(e.target.value)} />
                      </div>
                      <div>
                        <Label>Nom de la mère</Label>
                        <Input className="mt-1" value={motherName} onChange={(e) => setMotherName(e.target.value)} />
                      </div>
                      <div>
                        <Label>CIN</Label>
                        <Input className="mt-1" value={cin} onChange={(e) => setCin(e.target.value)} />
                      </div>
                    </div>

                    <div>
                      <Label>Adresse</Label>
                      <Input className="mt-1" value={address} onChange={(e) => setAddress(e.target.value)} />
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <Label>Code postal</Label>
                        <Input className="mt-1" value={postalCode} onChange={(e) => setPostalCode(e.target.value)} />
                      </div>
                      <div>
                        <Label>Ville</Label>
                        <Input className="mt-1" value={city} onChange={(e) => setCity(e.target.value)} />
                      </div>
                    </div>

                    <div>
                      <Label>Code Massar (si connu)</Label>
                      <Input className="mt-1" value={codeMassar} onChange={(e) => setCodeMassar(e.target.value)} />
                    </div>

                    <div>
                      <Label className="inline-flex items-center gap-1.5">
                        <FileUp className="h-3.5 w-3.5 text-slate-500" />
                        Document (optionnel)
                      </Label>
                      <Input
                        type="file"
                        accept=".pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/*"
                        className="mt-1 cursor-pointer file:mr-3 file:rounded-md file:border-0 file:bg-blue-50 file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-blue-700"
                        onChange={(e) => setDocumentFile(e.target.files?.[0] ?? null)}
                      />
                      <p className="mt-1 text-xs text-slate-500">
                        PDF ou image (max. 8 Mo) — CIN, acte de naissance, etc.
                      </p>
                      {documentFile ? (
                        <p className="mt-1 text-xs font-medium text-slate-700">{documentFile.name}</p>
                      ) : null}
                    </div>
                  </>
                )}
              </div>

              {!isAppRegistration ? (
                <>
                  <div className="rounded-lg border border-slate-200 p-3 sm:p-4 space-y-3">
                    <p className="text-sm font-semibold text-slate-700">Responsable / parent (optionnel)</p>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <Label>Lien avec l&apos;élève</Label>
                        <select
                          className="mt-1 flex h-9 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm shadow-xs outline-none focus-visible:ring-2 focus-visible:ring-blue-500/20"
                          value={tutorRelation || "_none"}
                          onChange={(e) => setTutorRelation(e.target.value === "_none" ? "" : e.target.value)}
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
                        <Input
                          className="mt-1"
                          value={tutorFullName}
                          onChange={(e) => setTutorFullName(e.target.value)}
                        />
                      </div>
                      <div>
                        <Label>Téléphone responsable</Label>
                        <Input
                          type="tel"
                          inputMode="tel"
                          autoComplete="tel"
                          className="mt-1"
                          value={tutorPhone}
                          onChange={(e) => setTutorPhone(e.target.value)}
                          placeholder="06 XX XX XX XX"
                        />
                      </div>
                    </div>
                    <div>
                      <Label>Email parent (compte portail parent)</Label>
                      <Input
                        type="email"
                        className="mt-1"
                        value={parentEmail}
                        onChange={(e) => setParentEmail(e.target.value)}
                        placeholder="parent@email.ma"
                      />
                    </div>
                  </div>

                  <div>
                    <Label>Message pour l&apos;administration</Label>
                    <textarea
                      className="mt-1 w-full min-h-[80px] rounded-md border border-slate-200 px-3 py-2 text-sm"
                      value={applicantMessage}
                      onChange={(e) => setApplicantMessage(e.target.value)}
                      placeholder="Informations complémentaires…"
                    />
                  </div>
                </>
              ) : null}

              <Button
                type="submit"
                disabled={sending}
                className="w-full h-11 bg-[#2563EB] hover:bg-[#1D4ED8]"
              >
                {sending ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin mr-2" />
                    Envoi…
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4 mr-2" />
                    Envoyer l&apos;inscription
                  </>
                )}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
