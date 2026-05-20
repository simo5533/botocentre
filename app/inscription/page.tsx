"use client"

import { useState, type FormEvent } from "react"
import Link from "next/link"
import Image from "next/image"
import { ArrowLeft, Loader2, Send, CheckCircle2 } from "lucide-react"
import { Button } from "@/frontend/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/frontend/components/ui/card"
import { Input } from "@/frontend/components/ui/input"
import { Label } from "@/frontend/components/ui/label"
import { SocialLinksBar } from "@/frontend/components/SocialLinksBar"
import {
  NIVEAUX,
  ANNEE_PAR_NIVEAU,
  LABEL_NIVEAU,
  LABEL_ANNEE,
  type Niveau,
} from "@/lib/school-levels"

export default function InscriptionPage() {
  const [filiere, setFiliere] = useState<Niveau | "">("")
  const [annee, setAnnee] = useState("")
  const [firstName, setFirstName] = useState("")
  const [lastName, setLastName] = useState("")
  const [email, setEmail] = useState("")
  const [phone, setPhone] = useState("")
  const [fatherName, setFatherName] = useState("")
  const [dateOfBirth, setDateOfBirth] = useState("")
  const [cin, setCin] = useState("")
  const [address, setAddress] = useState("")
  const [postalCode, setPostalCode] = useState("")
  const [city, setCity] = useState("")
  const [codeMassar, setCodeMassar] = useState("")
  const [tutorFullName, setTutorFullName] = useState("")
  const [tutorPhone, setTutorPhone] = useState("")
  const [parentEmail, setParentEmail] = useState("")
  const [applicantMessage, setApplicantMessage] = useState("")
  const [sending, setSending] = useState(false)
  const [error, setError] = useState("")
  const [success, setSuccess] = useState(false)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError("")
    if (!filiere || !annee) {
      setError("Choisissez le niveau scolaire et la classe.")
      return
    }
    setSending(true)
    try {
      const res = await fetch("/api/public/enrollment-request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          email: email.trim(),
          phone: phone.trim() || undefined,
          fatherName: fatherName.trim() || undefined,
          dateOfBirth: dateOfBirth || undefined,
          cin: cin.trim() || undefined,
          address: address.trim() || undefined,
          postalCode: postalCode.trim() || undefined,
          city: city.trim() || undefined,
          codeMassar: codeMassar.trim() || undefined,
          filiere,
          annee,
          tutorFullName: tutorFullName.trim() || undefined,
          tutorPhone: tutorPhone.trim() || undefined,
          parentEmail: parentEmail.trim() || undefined,
          applicantMessage: applicantMessage.trim() || undefined,
        }),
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
      <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-b from-white via-sky-50/30 to-slate-50">
        <Card className="max-w-md w-full border-[#2563EB]/20">
          <CardContent className="pt-8 pb-8 text-center space-y-4">
            <CheckCircle2 className="w-14 h-14 text-emerald-600 mx-auto" />
            <h1 className="text-xl font-bold text-slate-900">Demande enregistrée</h1>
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
    <div className="min-h-screen py-8 px-4 bg-gradient-to-b from-white via-sky-50/25 to-slate-50 relative">
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="flex items-center justify-between gap-4">
          <Link
            href="/login"
            className="inline-flex items-center text-sm text-[#2563EB] hover:underline"
          >
            <ArrowLeft className="w-4 h-4 mr-1" />
            Retour à la connexion
          </Link>
          <SocialLinksBar className="shrink-0" iconClassName="h-4 w-4" />
        </div>

        <div className="flex justify-center">
          <Image
            src="/botoschool-logo-wide-v1.png"
            alt="BoToSchool"
            width={280}
            height={80}
            className="h-auto w-full max-w-[260px]"
            priority
          />
        </div>

        <Card className="border-[#2563EB]/15 shadow-md">
          <CardHeader>
            <CardTitle className="text-2xl">Demande d&apos;inscription</CardTitle>
            <CardDescription>
              Remplissez le formulaire ci-dessous. L&apos;administration vérifiera vos informations avant de créer
              votre compte étudiant.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-5">
              {error && (
                <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2" role="alert">
                  {error}
                </p>
              )}

              <div className="rounded-lg border border-[#2563EB]/15 bg-[#EFF6FF]/50 p-4 space-y-3">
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

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <Label>Téléphone</Label>
                  <Input className="mt-1" value={phone} onChange={(e) => setPhone(e.target.value)} />
                </div>
                <div>
                  <Label>Date de naissance</Label>
                  <Input
                    type="date"
                    className="mt-1"
                    value={dateOfBirth}
                    onChange={(e) => setDateOfBirth(e.target.value)}
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <Label>Nom du père / tuteur légal</Label>
                  <Input className="mt-1" value={fatherName} onChange={(e) => setFatherName(e.target.value)} />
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

              <div className="rounded-lg border border-slate-200 p-4 space-y-3">
                <p className="text-sm font-semibold text-slate-700">Responsable / parent (optionnel)</p>
                <div className="grid gap-3 sm:grid-cols-2">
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
                    <Input className="mt-1" value={tutorPhone} onChange={(e) => setTutorPhone(e.target.value)} />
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
                    Envoyer la demande
                  </>
                )}
              </Button>
            </form>
          </CardContent>
        </Card>
        <div className="mt-6 flex flex-col items-center gap-2">
          <SocialLinksBar />
        </div>
      </div>
    </div>
  )
}
