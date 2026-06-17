"use client"

import { useCallback, useEffect, useState } from "react"
import { Download, Share, Smartphone, X } from "lucide-react"
import { Button } from "@/frontend/components/ui/button"
import { cn } from "@/lib/utils"

const DISMISS_KEY = "botoschool_pwa_install_dismissed"

function isStandalone(): boolean {
  if (typeof window === "undefined") return false
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (window.navigator as Navigator & { standalone?: boolean }).standalone === true
  )
}

function isIos(): boolean {
  if (typeof navigator === "undefined") return false
  return /iPhone|iPad|iPod/i.test(navigator.userAgent)
}

function isMobile(): boolean {
  if (typeof window === "undefined") return false
  return window.innerWidth < 1024 || /Android|iPhone|iPad|iPod/i.test(navigator.userAgent)
}

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>
}

export function InstallPwaBanner({ className }: { className?: string }) {
  const [visible, setVisible] = useState(false)
  const [ios, setIos] = useState(false)
  const [installEvent, setInstallEvent] = useState<BeforeInstallPromptEvent | null>(null)
  const [installing, setInstalling] = useState(false)

  useEffect(() => {
    if (!isMobile() || isStandalone()) return
    if (localStorage.getItem(DISMISS_KEY) === "1") return

    setIos(isIos())
    setVisible(true)

    const onBip = (e: Event) => {
      e.preventDefault()
      setInstallEvent(e as BeforeInstallPromptEvent)
    }

    window.addEventListener("beforeinstallprompt", onBip)
    return () => window.removeEventListener("beforeinstallprompt", onBip)
  }, [])

  const dismiss = useCallback(() => {
    localStorage.setItem(DISMISS_KEY, "1")
    setVisible(false)
  }, [])

  const handleInstall = useCallback(async () => {
    if (!installEvent) return
    setInstalling(true)
    try {
      await installEvent.prompt()
      await installEvent.userChoice
      dismiss()
    } finally {
      setInstalling(false)
      setInstallEvent(null)
    }
  }, [installEvent, dismiss])

  if (!visible) return null

  return (
    <div
      className={cn(
        "fixed bottom-0 left-0 right-0 z-[100] border-t border-blue-200/80 bg-white/95 p-4 shadow-[0_-8px_32px_rgba(11,58,103,0.12)] backdrop-blur-xl safe-bottom",
        className,
      )}
      role="region"
      aria-label="Installer BoToSchool"
    >
      <div className="mx-auto flex max-w-lg flex-col gap-3">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-100">
            <Smartphone className="h-5 w-5 text-blue-600" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-slate-900">Installer BoToSchool sur votre téléphone</p>
            {ios ? (
              <ol className="mt-2 list-decimal space-y-1 pl-4 text-xs text-slate-600">
                <li>
                  Appuyez sur <Share className="inline h-3.5 w-3.5 align-text-bottom text-blue-600" />{" "}
                  <strong>Partager</strong> (en bas de Safari)
                </li>
                <li>
                  Choisissez <strong>« Sur l&apos;écran d&apos;accueil »</strong>
                </li>
                <li>
                  Appuyez sur <strong>Ajouter</strong>
                </li>
              </ol>
            ) : installEvent ? (
              <p className="mt-1 text-xs text-slate-600">
                Installez l&apos;application en un clic pour un accès rapide depuis l&apos;écran d&apos;accueil.
              </p>
            ) : (
              <ol className="mt-2 list-decimal space-y-1 pl-4 text-xs text-slate-600">
                <li>
                  Menu <strong>⋮</strong> (3 points en haut à droite de Chrome)
                </li>
                <li>
                  <strong>« Installer l&apos;application »</strong> ou{" "}
                  <strong>« Ajouter à l&apos;écran d&apos;accueil »</strong>
                </li>
              </ol>
            )}
            {ios && (
              <p className="mt-2 text-[11px] text-amber-700">
                Sur iPhone, utilisez obligatoirement <strong>Safari</strong> (pas Chrome).
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={dismiss}
            className="shrink-0 rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            aria-label="Fermer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {!ios && installEvent && (
          <Button
            type="button"
            className="w-full gap-2 bg-blue-600 hover:bg-blue-700"
            disabled={installing}
            onClick={handleInstall}
          >
            <Download className="h-4 w-4" />
            {installing ? "Installation…" : "Installer l'application"}
          </Button>
        )}
      </div>
    </div>
  )
}
