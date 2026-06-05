"use client"

import { useState, useEffect } from "react"
import { motion } from "framer-motion"
import type { AttestationRequest } from "@/lib/types"
import { useAuth } from "@/context/AuthContext"
import { FileText, CheckCircle2, Clock, Loader2 } from "lucide-react"
import { CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { StudentFeatherCard } from "@/frontend/components/portal/design/StudentFeatherCard"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"

export function AttestationPanel() {
  const { student } = useAuth()
  const [attestations, setAttestations] = useState<AttestationRequest[]>([])
  const [isGenerating, setIsGenerating] = useState(false)
  const [successMessage, setSuccessMessage] = useState("")

  useEffect(() => {
    const fetchAttestations = async () => {
      try {
        const res = await fetch(`/api/attestations`, {
          credentials: 'include',
        })
        if (res.ok) {
          const response = await res.json()
          if (response.success && response.data) {
            const attestationsData = response.data.attestations || []
            setAttestations(Array.isArray(attestationsData) ? attestationsData : [])
          } else {
            const attestationsData = response.attestations || []
            setAttestations(Array.isArray(attestationsData) ? attestationsData : [])
          }
        } else {
          setAttestations([])
        }
      } catch (err) {
        console.error("Failed to load attestations:", err)
        setAttestations([])
      }
    }

    if (student) {
      fetchAttestations()
    } else {
      setAttestations([])
    }
  }, [student])

  const handleGenerateAttestation = async () => {
    if (!student) return

    setIsGenerating(true)
    try {
      const res = await fetch("/api/attestations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: 'include',
        body: JSON.stringify({}),
      })

      if (res.ok) {
        const response = await res.json()
        const newAttestation = response.data?.attestation || response.attestation
        if (newAttestation) {
          setAttestations((prev) => [newAttestation, ...(prev || [])])
          setSuccessMessage("Demande enregistrée. Elle sera disponible après validation par l'administration.")
          setTimeout(() => setSuccessMessage(""), 3000)
        }
      } else {
        const error = await res.json()
        alert(`Erreur: ${error.error || "Impossible de générer l'attestation"}`)
      }
    } catch (err) {
      console.error("Error generating attestation:", err)
      alert("Erreur lors de la génération de l'attestation")
    } finally {
      setIsGenerating(false)
    }
  }

  return (
    <StudentFeatherCard tone="blue" className="h-full flex flex-col">
      <CardHeader>
        <div className="flex items-center gap-3 mb-2">
          <div className="w-10 h-10 rounded-xl bg-blue-100 flex items-center justify-center">
            <FileText className="w-5 h-5 text-blue-600" />
          </div>
          <div>
            <CardTitle className="text-lg">Mes Documents</CardTitle>
            <CardDescription className="text-xs">
              Générez vos attestations
            </CardDescription>
          </div>
        </div>
      </CardHeader>

      <CardContent className="flex-1 flex flex-col gap-4">
        {/* Generate Button */}
        <Button
          onClick={handleGenerateAttestation}
          disabled={isGenerating}
          className="w-full"
          variant="default"
        >
          {isGenerating ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Génération...
            </>
          ) : (
            <>
              <FileText className="w-4 h-4 mr-2" />
              Générer mon attestation
            </>
          )}
        </Button>

        {/* Success Message */}
        {successMessage && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="p-3 bg-blue-50 border border-blue-200 rounded-lg text-blue-700 text-sm text-center font-medium"
          >
            {successMessage}
          </motion.div>
        )}

        {/* Attestations List */}
        <div className="flex-1 space-y-2 overflow-y-auto">
          <p className="text-xs font-semibold text-slate-600 uppercase tracking-wide mb-3">
            Documents récents
          </p>
          {attestations.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-sm text-slate-400 italic">Aucun document généré</p>
            </div>
          ) : (
            <div className="space-y-2">
              {attestations.slice(0, 5).map((att, idx) => (
                <motion.div
                  key={att.id}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: idx * 0.05 }}
                  whileHover={{ x: 2 }}
                  className="p-3 bg-slate-50 hover:bg-white rounded-lg border border-slate-200 transition-all cursor-pointer group"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-slate-900 mb-1 truncate">
                        {att.type || "Attestation de scolarité"}
                      </p>
                      <p className="text-xs text-slate-500">
                        {new Date(att.createdAt).toLocaleDateString("fr-FR", {
                          year: "numeric",
                          month: "short",
                          day: "numeric",
                        })}
                      </p>
                    </div>
                    <Badge
                      variant={
                        att.status === "TERMINEE"
                          ? "success"
                          : att.status === "EN_COURS"
                          ? "warning"
                          : "secondary"
                      }
                      className="shrink-0"
                    >
                      {att.status === "TERMINEE" ? (
                        <CheckCircle2 className="w-3 h-3 mr-1" />
                      ) : (
                        <Clock className="w-3 h-3 mr-1" />
                      )}
                      {att.status === "TERMINEE" ? "Validée" : att.status === "EN_COURS" ? "En attente" : att.status === "ANNULEE" ? "Annulée" : att.status}
                    </Badge>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </CardContent>
    </StudentFeatherCard>
  )
}
