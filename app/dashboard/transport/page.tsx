"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { motion, AnimatePresence } from "framer-motion"
import { Bus, ArrowLeft, Check, Loader2, MapPin, Route } from "lucide-react"
import { ProtectedRoute } from "@/frontend/components/ProtectedRoute"
import { Button } from "@/frontend/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/frontend/components/ui/card"
import { Checkbox } from "@/frontend/components/ui/checkbox"
import { Label } from "@/frontend/components/ui/label"

const PRIX_TRANSPORT = "300 DH"

type MyChoice = {
  wantsTransport: boolean
  address: string
  transportAccepted?: boolean
  transportGroup?: number | null
  acceptedAddress?: string | null
  chosenAt: string
} | null

type LiveRoute = { id: number; name: string } | null

export default function TransportPage() {
  const [myChoice, setMyChoice] = useState<MyChoice>(null)
  const [liveRoute, setLiveRoute] = useState<LiveRoute>(null)
  const [schoolYear, setSchoolYear] = useState<string>("")
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null)

  const [wantsTransport, setWantsTransport] = useState(false)
  const [address, setAddress] = useState("")
  const [dossierAddress, setDossierAddress] = useState("")

  const loadAll = async () => {
    setLoading(true)
    try {
      const trRes = await fetch("/api/student/transport", { credentials: "include" })
      const trJson = trRes.ok ? await trRes.json() : null

      if (trJson?.success && trJson.data) {
        const d = trJson.data
        const doss = String(d.dossierAddress ?? "").trim()
        setDossierAddress(doss)
        setSchoolYear(d.schoolYear ?? "")
        setMyChoice(d.myChoice ?? null)
        setLiveRoute(d.liveRoute ?? null)
        if (d.myChoice) {
          setWantsTransport(d.myChoice.wantsTransport)
        } else {
          setWantsTransport(false)
        }
        const resolved = (d.myChoice?.address ?? "").trim() || doss
        setAddress(resolved)
      }
    } catch {
      setMessage({ type: "error", text: "Impossible de charger vos choix." })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadAll()
  }, [])

  const saveChoice = async () => {
    setMessage(null)
    setSaving(true)
    try {
      const res = await fetch("/api/student/transport", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          wantsTransport,
          wantsHebergement: false,
          address: wantsTransport ? address : "",
        }),
      })
      const json = await res.json()
      if (res.ok && json.success) {
        setMyChoice(json.data?.myChoice ?? null)
        if (json.data?.liveRoute !== undefined) setLiveRoute(json.data.liveRoute)
        if (json.data?.myChoice?.address != null) {
          setAddress(json.data.myChoice.address)
        }
        setMessage({ type: "success", text: "Vos choix ont bien été enregistrés." })
      } else {
        setMessage({ type: "error", text: json?.error ?? "Erreur lors de l'enregistrement." })
      }
    } catch {
      setMessage({ type: "error", text: "Erreur réseau." })
    } finally {
      setSaving(false)
    }
  }

  const effectiveAddress = wantsTransport ? address : ""
  const savedEffectiveAddress = myChoice?.wantsTransport ? (myChoice.address ?? "") : ""

  const hasChanges =
    myChoice
      ? wantsTransport !== myChoice.wantsTransport || effectiveAddress !== savedEffectiveAddress
      : wantsTransport

  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-gradient-to-br from-white/30 via-sky-50/20 to-slate-50/15 dark:from-slate-950/90 dark:via-blue-950/40 dark:to-slate-950/90">
        <div className="max-w-2xl mx-auto px-4 sm:px-6 py-8">
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-8"
          >
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors mb-6"
            >
              <ArrowLeft className="w-4 h-4" />
              Retour au tableau de bord
            </Link>
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-blue-500/10 dark:bg-blue-500/20 flex items-center justify-center">
                <Bus className="w-7 h-7 text-blue-600 dark:text-blue-400" />
              </div>
              <div>
                <h1 className="portal-title-invert">
                  Transport
                </h1>
                <p className="text-slate-600 dark:text-slate-400 mt-1">
                  Indiquez vos besoins pour l&apos;année {schoolYear || "scolaire"}.
                </p>
              </div>
            </div>
          </motion.div>

          <AnimatePresence>
            {message && (
              <motion.div
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className={`mb-6 rounded-xl px-4 py-3 text-sm font-medium ${
                  message.type === "success"
                    ? "bg-blue-50 dark:bg-blue-900/30 text-blue-800 dark:text-blue-200 border border-blue-200 dark:border-blue-800"
                    : "bg-red-50 dark:bg-red-900/30 text-red-800 dark:text-red-200 border border-red-200 dark:border-red-800"
                }`}
              >
                {message.text}
              </motion.div>
            )}
          </AnimatePresence>

          {loading ? (
            <div className="flex flex-col items-center justify-center py-20">
              <Loader2 className="w-10 h-10 animate-spin text-blue-500 mb-4" />
              <p className="text-slate-600 dark:text-slate-400">Chargement…</p>
            </div>
          ) : (
            <Card className="border-slate-200 dark:border-slate-700">
              <CardHeader>
                <CardTitle className="text-slate-900 dark:text-white">
                  Vos options pour l&apos;année {schoolYear || "scolaire"}
                </CardTitle>
                <CardDescription className="text-slate-600 dark:text-slate-400">
                  Indiquez si vous souhaitez le transport. Vous pourrez modifier ce choix plus tard.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <label className="flex items-start gap-4 rounded-xl border border-slate-200 dark:border-slate-700 p-4 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                  <Checkbox
                    id="transport"
                    checked={wantsTransport}
                    onCheckedChange={(v) => setWantsTransport(v === true)}
                    className="mt-0.5"
                  />
                  <div className="flex-1 flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-blue-500/10 dark:bg-blue-500/20 flex items-center justify-center shrink-0">
                      <Bus className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <span className="font-medium text-slate-900 dark:text-white">Transport</span>
                      <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                        Navette ou transport scolaire — <span className="font-semibold text-blue-600 dark:text-blue-400">{PRIX_TRANSPORT}</span>
                      </p>
                    </div>
                  </div>
                </label>

                <div className="space-y-2">
                  <Label htmlFor="city" className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                    <MapPin className="w-4 h-4" />
                    Adresse utilisée pour le transport
                  </Label>
                  <div
                    id="city"
                    className="w-full rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/50 px-3 py-2 text-sm text-slate-700 dark:text-slate-200"
                  >
                    {address || "Aucune adresse enregistrée sur votre dossier."}
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Cette adresse provient de votre dossier administratif.
                  </p>
                </div>

                {myChoice?.wantsTransport && (
                  <motion.div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-800/40 p-4 space-y-2 text-sm">
                    <p className="font-medium text-slate-900 dark:text-white">Suivi de votre demande</p>
                    {!myChoice.transportAccepted ? (
                      <p className="text-amber-800 dark:text-amber-200">
                        Demande enregistrée — en attente de validation par l&apos;administration.
                      </p>
                    ) : (
                      <>
                        <p className="text-blue-800 dark:text-blue-200 flex items-center gap-2">
                          <Check className="w-4 h-4 shrink-0" />
                          Transport accepté
                          {myChoice.transportGroup != null ? ` (groupe ${myChoice.transportGroup})` : ""}
                        </p>
                        {(myChoice.acceptedAddress ?? "").trim() && (
                          <p className="flex items-start gap-2 text-slate-700 dark:text-slate-300">
                            <MapPin className="w-4 h-4 shrink-0 mt-0.5" />
                            <span>
                              <span className="text-slate-500 dark:text-slate-400">Adresse retenue : </span>
                              {myChoice.acceptedAddress}
                            </span>
                          </p>
                        )}
                        {liveRoute ? (
                          <p className="flex items-center gap-2 text-emerald-800 dark:text-emerald-200">
                            <Route className="w-4 h-4 shrink-0" />
                            Ligne : {liveRoute.name}
                          </p>
                        ) : (
                          <p className="text-slate-500 dark:text-slate-400">
                            Ligne de transport : pas encore affectée.
                          </p>
                        )}
                      </>
                    )}
                  </motion.div>
                )}

                <Button
                  onClick={saveChoice}
                  disabled={saving || !hasChanges}
                  className="w-full"
                >
                  {saving ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin mr-2" />
                      Enregistrement…
                    </>
                  ) : (
                    <>
                      <Check className="w-4 h-4 mr-2" />
                      Enregistrer mes choix
                    </>
                  )}
                </Button>

                {myChoice && !hasChanges && (
                  <p className="text-center text-sm text-slate-500 dark:text-slate-400">
                    Dernière mise à jour enregistrée.
                  </p>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </ProtectedRoute>
  )
}
