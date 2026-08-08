/**
 * Admin – Base de données : extraction bulletin scanné PDF → Excel
 */

"use client"

import { useEffect, useState } from "react"
import { Database, FileSpreadsheet, Loader2, Upload } from "lucide-react"
import { Button } from "@/frontend/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/frontend/components/ui/card"
import { Label } from "@/frontend/components/ui/label"
import { PageHeader } from "@/frontend/components/admin-ui"

type FlashMessage = { type: "error" | "success"; text: string }

function toUserMessage(value: unknown, fallback: string): string {
  if (typeof value === "string" && value.trim()) return value.trim()
  if (typeof value === "number" && !Number.isNaN(value)) return String(value)
  if (value === true) return fallback
  return fallback
}

function parseApiErrorBody(body: unknown, fallback: string): string {
  if (body && typeof body === "object") {
    const record = body as Record<string, unknown>
    const fromMessage = toUserMessage(record.message, "")
    if (fromMessage && record.message !== true) return fromMessage
    const fromError = toUserMessage(record.error, "")
    if (fromError && record.error !== true) return fromError
  }
  return fallback
}

export default function AdminBaseDonneesPage() {
  const [pdfMessage, setPdfMessage] = useState<FlashMessage | null>(null)
  const [pdfExtractLoading, setPdfExtractLoading] = useState(false)
  const [pdfExtractFile, setPdfExtractFile] = useState<File | null>(null)
  const [extractConfig, setExtractConfig] = useState<{
    ready: boolean
    pdfCoConfigured: boolean
    openAiConfigured: boolean
    pdfCoValid: boolean
    pdfCoMessage: string
  } | null>(null)

  useEffect(() => {
    fetch("/api/admin/bulletin/extract-pdf", { credentials: "include" })
      .then((r) => r.json())
      .then((d) => {
        if (d.success && d.data) {
          setExtractConfig({
            ready: Boolean(d.data.ready),
            pdfCoConfigured: Boolean(d.data.pdfCoConfigured),
            openAiConfigured: Boolean(d.data.openAiConfigured),
            pdfCoValid: Boolean(d.data.pdfCoValid),
            pdfCoMessage: String(d.data.pdfCoMessage ?? ""),
          })
        }
      })
      .catch(() => {})
  }, [])

  return (
    <div className="space-y-6">
      <PageHeader
        title="Base de données"
        subtitle="Outils d’extraction et de structuration des données scolaires (bulletins scannés, exports)."
      />

      <Card className="admin-data-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <FileSpreadsheet className="h-5 w-5" aria-hidden="true" />
            Importer un bulletin scanné (PDF → Excel)
          </CardTitle>
          <CardDescription>
            Téléversez un bulletin papier scanné en PDF. L&apos;OCR (pdf.co) et l&apos;IA extraient les infos
            élève et le tableau des notes, puis génèrent un fichier Excel (.xlsx) à télécharger. Cela
            n&apos;importe pas automatiquement les notes dans le portail.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {extractConfig?.ready === false && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950">
              <p className="font-medium">Configuration serveur requise (PDF.co + OpenAI)</p>
              {!extractConfig.pdfCoConfigured && (
                <p className="mt-1 text-amber-900">PDF_CO_API_KEY manquante côté serveur.</p>
              )}
              {!extractConfig.openAiConfigured && (
                <p className="mt-1 text-amber-900">OPENAI_API_KEY manquante côté serveur.</p>
              )}
              <ol className="mt-2 list-inside list-decimal space-y-1 text-amber-900">
                <li>
                  <strong>Production (Vercel)</strong> :{" "}
                  <a
                    href="https://vercel.com/dashboard"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline underline-offset-2"
                  >
                    vercel.com
                  </a>{" "}
                  → projet → Settings → Environment Variables
                </li>
                <li>
                  Ajoutez <code className="text-xs">PDF_CO_API_KEY</code> et{" "}
                  <code className="text-xs">OPENAI_API_KEY</code> (sans guillemets)
                </li>
                <li>
                  Clé PDF.co :{" "}
                  <a
                    href="https://app.pdf.co/account"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline underline-offset-2"
                  >
                    app.pdf.co/account
                  </a>
                </li>
                <li>
                  <strong>Redeploy</strong> obligatoire après ajout des variables
                </li>
                <li>
                  <strong>Local</strong> : fichier <code className="text-xs">.env.local</code> à la
                  racine, puis redémarrer <code className="text-xs">npm run dev</code>
                </li>
              </ol>
            </div>
          )}
          {extractConfig?.ready && !extractConfig.pdfCoValid && extractConfig.pdfCoMessage ? (
            <p className="text-sm text-slate-600">
              Note : {extractConfig.pdfCoMessage} Vous pouvez quand même tenter l&apos;import.
            </p>
          ) : null}
          {pdfMessage ? (
            <p
              className={`text-sm ${pdfMessage.type === "error" ? "text-red-600" : "text-blue-600"}`}
              role="status"
            >
              {pdfMessage.text}
            </p>
          ) : null}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="flex-1 space-y-2">
              <Label htmlFor="base-donnees-pdf-extract">Fichier PDF</Label>
              <input
                id="base-donnees-pdf-extract"
                type="file"
                accept="application/pdf,.pdf"
                className="block w-full text-sm text-slate-600 file:mr-3 file:rounded-md file:border file:border-slate-200 file:bg-white file:px-3 file:py-2 file:text-sm file:font-medium hover:file:bg-slate-50"
                onChange={(e) => setPdfExtractFile(e.target.files?.[0] ?? null)}
              />
            </div>
            <Button
              type="button"
              className="w-full gap-2 sm:w-auto"
              disabled={!pdfExtractFile || pdfExtractLoading || extractConfig?.ready === false}
              onClick={async () => {
                if (!pdfExtractFile) return
                setPdfExtractLoading(true)
                setPdfMessage(null)
                try {
                  const form = new FormData()
                  form.append("file", pdfExtractFile)
                  const res = await fetch("/api/admin/bulletin/extract-pdf", {
                    method: "POST",
                    credentials: "include",
                    body: form,
                  })
                  const contentType = res.headers.get("content-type") ?? ""
                  if (!res.ok || contentType.includes("application/json")) {
                    const err = await res.json().catch(() => null)
                    throw new Error(parseApiErrorBody(err, `Extraction impossible (${res.status}).`))
                  }
                  const blob = await res.blob()
                  if (blob.size === 0) {
                    throw new Error("Le fichier Excel généré est vide.")
                  }
                  const url = URL.createObjectURL(blob)
                  const a = document.createElement("a")
                  a.href = url
                  a.download = `${pdfExtractFile.name.replace(/\.pdf$/i, "")}_extrait.xlsx`
                  a.click()
                  URL.revokeObjectURL(url)
                  setPdfMessage({
                    type: "success",
                    text: "Bulletin extrait : fichier Excel téléchargé.",
                  })
                } catch (e) {
                  setPdfMessage({
                    type: "error",
                    text: e instanceof Error ? e.message : "Erreur lors de l'extraction PDF.",
                  })
                } finally {
                  setPdfExtractLoading(false)
                }
              }}
            >
              {pdfExtractLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Upload className="h-4 w-4" aria-hidden="true" />
              )}
              {pdfExtractLoading ? "Extraction en cours…" : "Extraire en Excel"}
            </Button>
          </div>
          <p className="flex items-start gap-2 text-xs text-slate-500">
            <Database className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            Nécessite PDF_CO_API_KEY et OPENAI_API_KEY côté serveur (.env.local en local, variables
            Vercel en production). Durée typique : 30 s à 2 min selon le scan.
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
