"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"

export default function ParentPage() {
  const router = useRouter()
  useEffect(() => {
    fetch("/api/parent/me", { credentials: "include" })
      .then((r) => router.replace(r.ok ? "/parent/dashboard" : "/parent/login"))
      .catch(() => router.replace("/parent/login"))
  }, [router])
  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50">
      <p className="text-slate-500">Redirection…</p>
    </div>
  )
}
