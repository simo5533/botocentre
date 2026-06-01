"use client"

import { useRouter } from "next/navigation"
import Link from "next/link"
import { ArrowLeft } from "lucide-react"
import { PageHeader } from "@/frontend/components/admin-ui/PageHeader"
import { Button } from "@/frontend/components/ui/button"
import { AdminPostForm, adminPostFormToPayload } from "@/frontend/components/orientation/AdminPostForm"

export default function AdminOrientationNewPage() {
  const router = useRouter()

  return (
    <div className="space-y-6 p-4 md:p-6 max-w-4xl">
      <Button asChild variant="ghost" size="sm" className="gap-2 -ml-2">
        <Link href="/admin/orientation"><ArrowLeft className="w-4 h-4" />Retour</Link>
      </Button>
      <PageHeader title="Nouvelle publication" subtitle="Concours, orientation, réunion ou document administratif." />
      <AdminPostForm
        submitLabel="Créer la publication"
        onSubmit={async (form) => {
          const res = await fetch("/api/admin/orientation", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            credentials: "include",
            body: JSON.stringify(adminPostFormToPayload(form)),
          })
          const d = await res.json()
          if (!d.success) throw new Error(d.error ?? "Erreur")
          router.push(`/admin/orientation/${d.data.id}`)
        }}
      />
    </div>
  )
}
