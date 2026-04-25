"use client"

import { useState, useEffect, useCallback } from "react"
import { motion } from "framer-motion"
import { GraduationCap, Calendar, FileCheck, CheckCircle2, Loader2, RefreshCw } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { SectionHeader } from "@/components/ui/section-header"

type StudentInfo = {
  id: number
  firstName: string
  lastName: string
  email: string
  filiere: string | null
  annee: string | null
  classe?: { id: number; name: string } | null
}

type InscriptionsSectionProps = {
  onOpenChat?: () => void
}

export function InscriptionsSection({ onOpenChat }: InscriptionsSectionProps) {
  const [infoMessage, setInfoMessage] = useState("")
  const [studentInfo, setStudentInfo] = useState<StudentInfo | null>(null)
  const [currentSchoolYear, setCurrentSchoolYear] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)

  const fetchFromDb = useCallback(async (showRefreshing = false) => {
    if (showRefreshing) setRefreshing(true)
    else setLoading(true)
    try {
      const res = await fetch("/api/auth/me", { credentials: "include", cache: "no-store" })
      if (res.ok) {
        const data = await res.json()
        const payload = data.data ?? data
        setStudentInfo(payload.student ?? null)
        setCurrentSchoolYear(payload.currentSchoolYear ?? null)
      } else {
        setStudentInfo(null)
        setCurrentSchoolYear(null)
      }
    } catch {
      setStudentInfo(null)
      setCurrentSchoolYear(null)
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [])

  useEffect(() => {
    fetchFromDb()
  }, [fetchFromDb])

  return (
    <div className="space-y-6">
      {/* Section Header */}
      <SectionHeader
        icon={GraduationCap}
        title="Inscriptions & Réinscriptions"
        description="Gérez vos inscriptions et réinscriptions pour chaque semestre et année académique. Données actualisées depuis votre dossier."
      />

      {/* Current Status - données depuis la BDD */}
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center justify-between gap-3 mb-6">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="w-5 h-5 text-blue-600" />
              <h3 className="text-lg font-semibold text-slate-900">Votre situation actuelle</h3>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => fetchFromDb(true)}
              disabled={refreshing || loading}
              className="shrink-0"
            >
              {refreshing ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
              {refreshing ? "Actualisation…" : "Actualiser"}
            </Button>
          </div>
          {loading ? (
            <div className="flex items-center gap-2 py-6 text-slate-500">
              <Loader2 className="w-5 h-5 animate-spin" />
              Chargement depuis le serveur…
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <motion.div
                whileHover={{ y: -2 }}
                className="p-4 bg-blue-50 rounded-xl border border-blue-100"
              >
                <p className="text-xs text-slate-600 mb-2 font-medium">Filière / Niveau</p>
                <p className="text-2xl font-bold text-slate-900">{studentInfo?.filiere ?? "Non renseigné"}</p>
              </motion.div>
              <motion.div
                whileHover={{ y: -2 }}
                className="p-4 bg-blue-50 rounded-xl border border-blue-100"
              >
                <p className="text-xs text-slate-600 mb-2 font-medium">Classe (année)</p>
                <p className="text-2xl font-bold text-slate-900">{studentInfo?.annee ?? "Non renseigné"}</p>
              </motion.div>
              <motion.div
                whileHover={{ y: -2 }}
                className="p-4 bg-blue-50 rounded-xl border border-blue-100"
              >
                <div className="flex flex-wrap items-center gap-2 mb-2">
                  <p className="text-xs text-slate-600 font-medium">Groupe / Classe</p>
                  <span
                    className="inline-flex items-center rounded-md border border-blue-200/80 bg-white/80 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-blue-700"
                    title="Emploi du temps (EDT) lié à votre classe — voir aussi la section Calendrier / emploi du temps"
                  >
                    EDT
                  </span>
                </div>
                <p className="text-2xl font-bold text-slate-900">{studentInfo?.classe?.name ?? "–"}</p>
              </motion.div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Next Inscription - année scolaire depuis la BDD */}
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center gap-3 mb-6">
            <Calendar className="w-5 h-5 text-blue-600" />
            <h3 className="text-lg font-semibold text-slate-900">Prochaine inscription</h3>
          </div>
          <motion.div
            whileHover={{ y: -2 }}
            className="p-6 bg-blue-50 rounded-xl border border-blue-100"
          >
            <div className="flex items-center justify-between mb-4">
              <div>
                <p className="text-lg font-semibold text-slate-900 mb-1">
                  Semestre 2 – Année académique {currentSchoolYear ?? "…"}
                </p>
                <p className="text-sm text-slate-600">Inscription pour le second semestre</p>
              </div>
              <Badge variant="secondary" className="shrink-0">
                À venir
              </Badge>
            </div>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-slate-600 mb-1">Date d&apos;ouverture</p>
                <p className="text-slate-900 font-semibold">À définir par la scolarité</p>
              </div>
              <div>
                <p className="text-slate-600 mb-1">Date de clôture</p>
                <p className="text-slate-900 font-semibold">À définir par la scolarité</p>
              </div>
            </div>
          </motion.div>
        </CardContent>
      </Card>

      {/* Required Documents */}
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center gap-3 mb-6">
            <FileCheck className="w-5 h-5 text-blue-600" />
            <h3 className="text-lg font-semibold text-slate-900">Documents nécessaires</h3>
          </div>
          <ul className="space-y-3">
            {[
              "Attestation de scolarité (générable depuis ce portail)",
              "Relevé de notes du semestre précédent",
              "Pièce d'identité (carte nationale ou passeport)",
              "Photo d'identité récente",
              "Formulaire d'inscription rempli",
            ].map((doc, idx) => (
              <motion.li
                key={idx}
                initial={{ x: -10, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                transition={{ delay: idx * 0.05 }}
                className="flex items-center gap-3 text-slate-700"
              >
                <div className="w-5 h-5 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0">
                  <CheckCircle2 className="w-3 h-3 text-blue-600" />
                </div>
                <span className="text-sm">{doc}</span>
              </motion.li>
            ))}
          </ul>
        </CardContent>
      </Card>

      {/* Action Button */}
      <Card>
        <CardContent className="p-6 text-center">
          <p className="text-slate-700 mb-6">
            Année académique affichée : <strong className="text-slate-900">{currentSchoolYear ?? "—"}</strong>. Les dates d&apos;ouverture des inscriptions sont fixées par la scolarité.
          </p>
          <Button
            onClick={() => {
              setInfoMessage(
                "Les dates d'inscription sont communiquées par le service scolarité. Consultez les actualités ou contactez le secrétariat. Vous pouvez aussi utiliser l'assistant pour plus d'infos."
              )
              setTimeout(() => setInfoMessage(""), 6000)
            }}
            size="lg"
          >
            Vérifier la disponibilité des inscriptions
          </Button>
          
          {infoMessage && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-lg text-blue-700 text-sm"
            >
              {infoMessage}
              {infoMessage.includes("assistant IA") && (
                <Button
                  onClick={() => onOpenChat?.()}
                  variant="outline"
                  size="sm"
                  className="mt-3"
                >
                  Ouvrir l'assistant IA →
                </Button>
              )}
            </motion.div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
