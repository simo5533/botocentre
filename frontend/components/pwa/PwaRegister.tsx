"use client"

import { useEffect } from "react"

/** Enregistre le service worker (critère Chrome pour « Installer l’application »). */
export function PwaRegister() {
  useEffect(() => {
    if (typeof window === "undefined" || !("serviceWorker" in navigator)) return
    if (process.env.NODE_ENV === "development") return

    navigator.serviceWorker.register("/sw.js?v=20260808", { scope: "/" }).catch(() => {
      // Non bloquant
    })
  }, [])

  return null
}
