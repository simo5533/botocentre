"use client"

import { useState } from "react"
import { motion } from "framer-motion"
import { useAuth } from "@/context/AuthContext"
import { GraduationCap, Calendar, FileCheck, CheckCircle2 } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { SectionHeader } from "@/components/ui/section-header"

type InscriptionsSectionProps = {
  onOpenChat?: () => void
}

export function InscriptionsSection({ onOpenChat }: InscriptionsSectionProps) {
  const { student } = useAuth()
  const [infoMessage, setInfoMessage] = useState("")

  return (
    <div className="space-y-6">
      {/* Section Header */}
      <SectionHeader
        icon={GraduationCap}
        title="Inscriptions & Réinscriptions"
        description="Gérez vos inscriptions et réinscriptions pour chaque semestre et année académique"
      />

      {/* Current Status */}
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center gap-3 mb-6">
            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
            <h3 className="text-lg font-semibold text-slate-900">Votre situation actuelle</h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <motion.div
              whileHover={{ y: -2 }}
              className="p-4 bg-emerald-50 rounded-xl border border-emerald-100"
            >
              <p className="text-xs text-slate-600 mb-2 font-medium">Filière</p>
              <p className="text-2xl font-bold text-slate-900">{student?.filiere || "Non renseigné"}</p>
            </motion.div>
            <motion.div
              whileHover={{ y: -2 }}
              className="p-4 bg-emerald-50 rounded-xl border border-emerald-100"
            >
              <p className="text-xs text-slate-600 mb-2 font-medium">Année</p>
              <p className="text-2xl font-bold text-slate-900">{student?.annee || "Non renseigné"}</p>
            </motion.div>
          </div>
        </CardContent>
      </Card>

      {/* Next Inscription */}
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center gap-3 mb-6">
            <Calendar className="w-5 h-5 text-emerald-600" />
            <h3 className="text-lg font-semibold text-slate-900">Prochaine inscription</h3>
          </div>
          <motion.div
            whileHover={{ y: -2 }}
            className="p-6 bg-emerald-50 rounded-xl border border-emerald-100"
          >
            <div className="flex items-center justify-between mb-4">
              <div>
                <p className="text-lg font-semibold text-slate-900 mb-1">Semestre 2 - Année académique 2024-2025</p>
                <p className="text-sm text-slate-600">Inscription pour le second semestre</p>
              </div>
              <Badge variant="warning" className="shrink-0">
                À venir
              </Badge>
            </div>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-slate-600 mb-1">Date d'ouverture</p>
                <p className="text-slate-900 font-semibold">15 janvier 2025</p>
              </div>
              <div>
                <p className="text-slate-600 mb-1">Date de clôture</p>
                <p className="text-slate-900 font-semibold">28 février 2025</p>
              </div>
            </div>
          </motion.div>
        </CardContent>
      </Card>

      {/* Required Documents */}
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center gap-3 mb-6">
            <FileCheck className="w-5 h-5 text-emerald-600" />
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
                <div className="w-5 h-5 rounded-full bg-emerald-100 flex items-center justify-center flex-shrink-0">
                  <CheckCircle2 className="w-3 h-3 text-emerald-600" />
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
            Les inscriptions en ligne seront disponibles à partir du <strong className="text-slate-900">15 janvier 2025</strong>
          </p>
          <Button
            onClick={() => {
              const today = new Date()
              const openingDate = new Date("2025-01-15")
              if (today < openingDate) {
                setInfoMessage(
                  `Les inscriptions en ligne seront disponibles à partir du 15 janvier 2025. Pour plus d'informations, contactez le service scolarité ou utilisez l'assistant IA.`
                )
                setTimeout(() => setInfoMessage(""), 6000)
              } else {
                setInfoMessage("Redirection vers le formulaire d'inscription...")
                setTimeout(() => setInfoMessage(""), 3000)
              }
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
