"use client"

import { useState } from "react"
import Link from "next/link"
import { PortalBrandLogo } from "@/frontend/components/portal/PortalBrandLogo"
import { ArrowLeft, CheckCircle2 } from "lucide-react"
import { Button } from "@/frontend/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/frontend/components/ui/card"
import { SocialLinksBar } from "@/frontend/components/SocialLinksBar"
import { MobileBrandBar } from "@/frontend/components/MobileBrandBar"
import { SchoolRegistrationRequestForm } from "@/frontend/components/inscription/SchoolRegistrationRequestForm"

/** Valeur backend pour « Inscription dans l'application » (z.enum school | application). */
const APPLICATION_REGISTRATION_TYPE = "application" as const

export default function InscriptionPage() {
  const [success, setSuccess] = useState(false)

  if (success) {
    return (
      <div className="flex min-h-dvh items-center justify-center p-4">
        <Card className="w-full max-w-md border-blue-100/80 bg-white/95 shadow-lg">
          <CardContent className="space-y-4 pt-8 pb-8 text-center">
            <CheckCircle2 className="mx-auto h-14 w-14 text-emerald-600" aria-hidden="true" />
            <h1 className="portal-title text-xl">Inscription enregistrée</h1>
            <p className="text-sm text-slate-600">
              L&apos;inscription dans l&apos;application BotoSchool a bien été enregistrée. Vous pourrez vous
              connecter dès que l&apos;accès élève sera activé.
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
      <div className="mx-auto max-w-2xl space-y-4 sm:space-y-6">
        <div className="sticky top-0 z-20 -mx-3 border-b border-[#2563EB]/10 bg-white/90 px-3 py-2 backdrop-blur-sm sm:static sm:mx-0 sm:border-0 sm:bg-transparent sm:px-0 sm:py-0 sm:backdrop-blur-none">
          <MobileBrandBar className="sm:hidden" />
          <div className="mt-2 flex flex-col gap-2 sm:mt-0 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
            <Link
              href="/login"
              className="inline-flex items-center text-sm text-[#2563EB] hover:underline"
            >
              <ArrowLeft className="mr-1 h-4 w-4 shrink-0" aria-hidden="true" />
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
            <CardDescription className="mt-1.5 text-sm leading-6 sm:mt-2">
              Remplissez le formulaire ci-dessous pour créer directement le compte BotoSchool de l&apos;élève.
            </CardDescription>
          </CardHeader>
          <CardContent className="px-4 pb-4 sm:px-6 sm:pb-6">
            <SchoolRegistrationRequestForm
              registrationType={APPLICATION_REGISTRATION_TYPE}
              submitLabel="Ajouter l'inscription"
              submittingLabel="Ajout en cours…"
              onSuccess={async () => setSuccess(true)}
            />
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
