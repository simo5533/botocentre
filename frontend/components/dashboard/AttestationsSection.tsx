"use client"

import { useState } from "react"
import { motion } from "framer-motion"
import { useAttestations, useGenerateAttestation, useDeleteAttestation } from "@/hooks/useAttestations"
import { FileText, Download, CheckCircle2, Loader2, Trash2 } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { SectionHeader } from "@/components/ui/section-header"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog"

// Type for API response (createdAt is string from API)
type AttestationRequestAPI = {
  id: number
  status: string
  createdAt: string
  type?: string
}

export function AttestationsSection() {
  const { data: attestationsData, isLoading, error: fetchError } = useAttestations(1, 20)
  const attestations = attestationsData?.attestations || []
  const generateMutation = useGenerateAttestation()
  const deleteMutation = useDeleteAttestation()
  
  const [successMessage, setSuccessMessage] = useState("")
  const [infoMessage, setInfoMessage] = useState("")
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [attestationToDelete, setAttestationToDelete] = useState<AttestationRequestAPI | null>(null)
  
  const isGenerating = generateMutation.isPending
  const isDeleting = deleteMutation.isPending

  const handleGenerateAttestation = async () => {
    setSuccessMessage("")
    try {
      await generateMutation.mutateAsync()
      setSuccessMessage("✓ Attestation générée avec succès!")
      setTimeout(() => setSuccessMessage(""), 3000)
    } catch (err) {
      console.error("Error generating attestation:", err)
      setInfoMessage("Erreur lors de la génération. Veuillez réessayer.")
      setTimeout(() => setInfoMessage(""), 5000)
    }
  }

  const handleDownload = async (attestation: AttestationRequestAPI) => {
    try {
      const res = await fetch(`/api/attestations/${attestation.id}/download`)
      
      if (!res.ok) {
        throw new Error("Failed to download PDF")
      }

      const blob = await res.blob()
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      a.download = `attestation-scolarite-${attestation.id}.pdf`
      document.body.appendChild(a)
      a.click()
      
      window.URL.revokeObjectURL(url)
      document.body.removeChild(a)
      
      setInfoMessage("✓ PDF téléchargé avec succès !")
      setTimeout(() => setInfoMessage(""), 4000)
    } catch (error) {
      console.error("[attestations] Download error:", error)
      setInfoMessage("Erreur lors du téléchargement.")
      setTimeout(() => setInfoMessage(""), 5000)
    }
  }

  const handleDeleteClick = (attestation: AttestationRequestAPI) => {
    setAttestationToDelete(attestation)
    setDeleteDialogOpen(true)
  }

  const handleDeleteConfirm = async () => {
    if (!attestationToDelete) return

    try {
      await deleteMutation.mutateAsync(attestationToDelete.id)
      setSuccessMessage("✓ Attestation supprimée avec succès!")
      setDeleteDialogOpen(false)
      setAttestationToDelete(null)
      setTimeout(() => setSuccessMessage(""), 3000)
    } catch (err) {
      console.error("Error deleting attestation:", err)
      setInfoMessage("Erreur lors de la suppression. Veuillez réessayer.")
      setTimeout(() => setInfoMessage(""), 5000)
    }
  }

  return (
    <div className="space-y-6">
      {/* Section Header */}
      <SectionHeader
        icon={FileText}
        title="Mes Attestations"
        description="Générez et téléchargez vos attestations de scolarité, relevés de notes et certificats"
        action={
          <Button
            onClick={handleGenerateAttestation}
            disabled={isGenerating}
            size="lg"
          >
            {isGenerating ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Génération...
              </>
            ) : (
              <>
                <FileText className="w-4 h-4 mr-2" />
                Générer une attestation
              </>
            )}
          </Button>
        }
      />

      {/* Success Message */}
      {successMessage && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          className="p-4 bg-blue-50 border border-blue-200 rounded-lg text-blue-700 text-sm text-center font-medium"
        >
          {successMessage}
        </motion.div>
      )}

      {/* Info Message */}
      {infoMessage && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          className="p-4 bg-blue-50 border border-blue-200 rounded-lg text-blue-700 text-sm"
        >
          {infoMessage}
        </motion.div>
      )}

      {/* Attestations List */}
      <Card>
        <CardContent className="p-6">
          <h3 className="text-lg font-semibold text-slate-900 mb-6">Mes documents</h3>
          
          {isLoading ? (
            <div className="text-center py-12" role="status" aria-live="polite">
              <Loader2 className="w-8 h-8 animate-spin text-blue-500 mx-auto mb-4" />
              <p className="text-sm text-slate-600">Chargement des attestations...</p>
            </div>
          ) : fetchError ? (
            <div className="text-center py-12" role="alert">
              <p className="text-red-600 text-sm mb-2">Erreur lors du chargement</p>
              <p className="text-slate-500 text-xs">Veuillez réessayer plus tard</p>
            </div>
          ) : attestations.length === 0 ? (
            <div className="text-center py-12" role="status" aria-live="polite">
              <p className="text-slate-600 text-sm mb-2">Aucun document généré</p>
              <p className="text-slate-500 text-xs">Générez votre première attestation en cliquant sur le bouton ci-dessus</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4" role="list">
              {attestations.map((att, idx) => (
                <motion.div
                  key={att.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.05 }}
                  whileHover={{ y: -2 }}
                >
                  <Card className="h-full hover:shadow-lg transition-shadow cursor-pointer">
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between gap-3 mb-3">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <h4 className="text-sm font-semibold text-slate-900">
                              Attestation de scolarité
                            </h4>
                            {att.status === "EN_COURS" && (
                              <Badge variant="outline" className="text-xs">
                                <Loader2 className="w-3 h-3 mr-1 animate-spin" />
                                En cours
                              </Badge>
                            )}
                            {att.status === "TERMINEE" && (
                              <Badge variant="default" className="text-xs bg-blue-500">
                                <CheckCircle2 className="w-3 h-3 mr-1" />
                                Prête
                              </Badge>
                            )}
                            {att.status === "ANNULEE" && (
                              <Badge variant="destructive" className="text-xs">
                                Annulée
                              </Badge>
                            )}
                          </div>
                          <p className="text-xs text-slate-500">
                            {new Date(att.createdAt).toLocaleDateString("fr-FR", {
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                            })}
                          </p>
                        </div>
                      </div>
                      
                      <div className="flex gap-2">
                        <Button
                          onClick={() => handleDownload(att)}
                          variant="outline"
                          size="sm"
                          className="flex-1"
                          disabled={att.status !== "TERMINEE"}
                        >
                          <Download className="w-4 h-4 mr-2" />
                          {att.status === "EN_COURS" ? "En attente de validation" : att.status === "TERMINEE" ? "Télécharger" : "—"}
                        </Button>
                        <Button
                          onClick={() => handleDeleteClick(att)}
                          variant="outline"
                          size="sm"
                          className="text-red-600 hover:text-red-700 hover:bg-red-50 border-red-200"
                          disabled={isDeleting}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Supprimer l'attestation</DialogTitle>
            <DialogDescription>
              Êtes-vous sûr de vouloir supprimer cette attestation ? Cette action est irréversible.
            </DialogDescription>
          </DialogHeader>
          {attestationToDelete && (
            <div className="py-4">
              <p className="text-sm text-slate-600 mb-2">
                <strong>Date :</strong>{" "}
                {new Date(attestationToDelete.createdAt).toLocaleDateString("fr-FR", {
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                })}
              </p>
              <p className="text-sm text-slate-600">
                <strong>Statut :</strong> {attestationToDelete.status}
              </p>
            </div>
          )}
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setDeleteDialogOpen(false)
                setAttestationToDelete(null)
              }}
              disabled={isDeleting}
            >
              Annuler
            </Button>
            <Button
              variant="destructive"
              onClick={handleDeleteConfirm}
              disabled={isDeleting}
            >
              {isDeleting ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Suppression...
                </>
              ) : (
                <>
                  <Trash2 className="w-4 h-4 mr-2" />
                  Supprimer
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
