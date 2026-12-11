"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { ArrowLeft, CheckCircle2 } from "lucide-react"
import { Button } from "@/frontend/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/frontend/components/ui/card"
import { PageHeader } from "@/frontend/components/admin-ui"
import { ApplicationAccountForm } from "@/frontend/components/inscription/ApplicationAccountForm"

export default function AdminInscriptionApplicationPage() {
  const router = useRouter()
  const [successEmail, setSuccessEmail] = useState<string | null>(null)

  if (successEmail) {
    return (
      <div className="mx-auto max-w-lg space-y-4 py-6">
        <Card collapsible={false}>
          <CardContent className="space-y-4 py-8 text-center">
            <CheckCircle2 className="mx-auto h-14 w-14 text-emerald-600" aria-hidden="true" />
            <h1 className="text-xl font-semibold text-slate-900">Compte créé</h1>
            <p className="text-sm text-slate-600">
              Le compte BotoSchool de <span className="font-medium text-slate-900">{successEmail}</span> a été créé.
              Communiquez le mot de passe initial à l&apos;élève.
            </p>
            <div className="flex flex-col gap-2 sm:flex-row sm:justify-center">
              <Button type="button" variant="outline" onClick={() => setSuccessEmail(null)}>
                Créer un autre compte
              </Button>
              <Button type="button" className="bg-[#2563EB] hover:bg-[#1D4ED8]" onClick={() => router.push("/admin/students")}>
                Voir les élèves
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <PageHeader
        title="Inscription dans l'application"
        subtitle="Créez directement le compte BotoSchool d'un élève déjà inscrit aux cours de soutien."
        actions={
          <Button type="button" variant="outline" className="min-h-11 w-full sm:w-auto" asChild>
            <Link href="/admin/dashboard">
              <ArrowLeft className="mr-2 h-4 w-4" aria-hidden="true" />
              Dashboard
            </Link>
          </Button>
        }
      />

      <Card>
        <CardHeader>
          <CardTitle>Créer un compte élève</CardTitle>
          <CardDescription>
            Cette action crée immédiatement l&apos;accès portail. Elle n&apos;apparaît pas dans les demandes
            d&apos;inscription à l&apos;école.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ApplicationAccountForm
            onCancel={() => router.push("/admin/dashboard")}
            onSuccess={async ({ email }) => setSuccessEmail(email)}
          />
        </CardContent>
      </Card>
    </div>
  )
}
