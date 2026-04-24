"use client"

import { memo } from "react"
import { motion } from "framer-motion"
import { useAuth } from "@/context/AuthContext"
import { useAttestations, useGenerateAttestation } from "@/hooks/useAttestations"

// OPTIMIZATION: Memoize component to prevent unnecessary re-renders
export const AttestationPanel = memo(function AttestationPanel() {
  const { student } = useAuth()
  
  // OPTIMIZATION: Use React Query for automatic caching and refetching
  const { data: attestationsData, isLoading } = useAttestations(1, 20)
  const generateMutation = useGenerateAttestation()

  const attestations = attestationsData?.attestations || []
  const isGenerating = generateMutation.isPending

  const handleGenerateAttestation = async () => {
    if (!student) return

    try {
      await generateMutation.mutateAsync()
      // Success is handled by React Query cache invalidation
    } catch (err) {
      console.error("Error generating attestation:", err)
      alert(err instanceof Error ? err.message : "Erreur lors de la génération de l'attestation")
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.5 }}
      className="card-base p-8 flex flex-col gap-6"
    >
      {/* Header */}
      <div className="mb-2">
        <h3 className="text-xl font-bold gradient-text mb-2 leading-tight">Mes Documents</h3>
        <p className="text-sm text-[#E2FBCE]/75 leading-relaxed">
          Générez et téléchargez vos attestations de scolarité, relevés et certificats.
        </p>
      </div>

      {/* Generate Button */}
      <motion.button
        whileHover={{ scale: 1.01 }}
        whileTap={{ scale: 0.99 }}
        onClick={handleGenerateAttestation}
        disabled={isGenerating}
        className="w-full bg-gradient-to-r from-[#E3EF26] to-[#076653] px-6 py-3.5 rounded-xl text-[#06231D] font-bold text-sm smooth-transition hover:shadow-lg hover:shadow-[#E3EF26]/30 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {isGenerating ? "Génération en cours..." : "📄 Générer mon attestation"}
      </motion.button>


      {/* Attestations List */}
      <div className="space-y-3">
        <p className="text-sm font-semibold text-text-secondary">Documents récents</p>
        {isLoading ? (
          <div className="flex items-center justify-center gap-3 py-4">
            <div className="w-6 h-6 border-2 border-[#E3EF26]/30 border-t-[#E3EF26] rounded-full animate-spin" />
            <p className="text-sm text-[#E2FBCE]/70">Chargement...</p>
          </div>
        ) : attestations.length === 0 ? (
          <p className="text-sm text-text-secondary italic">Aucun document généré</p>
        ) : (
          attestations.map((att, idx) => (
            <AttestationItem key={att.id} attestation={att} index={idx} />
          ))
        )}
      </div>
    </motion.div>
  )
})

// OPTIMIZATION: Memoize individual attestation items to prevent re-renders
const AttestationItem = memo(function AttestationItem({ 
  attestation: att, 
  index: idx 
}: { 
  attestation: { id: number; createdAt: string; status: string }
  index: number 
}) {
  return (
    <motion.div
      initial={{ x: -10, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      transition={{ delay: idx * 0.05 }}
      className="glass p-4 rounded-lg flex items-center justify-between hover-lift"
    >
      <div>
        <p className="font-medium text-text">Attestation</p>
        <p className="text-xs text-text-secondary">
          {new Date(att.createdAt).toLocaleDateString("fr-FR", {
            year: "numeric",
            month: "long",
            day: "numeric",
          })}
        </p>
      </div>
      <span
        className={`text-xs px-3 py-1 rounded-full ${
          att.status === "TERMINEE" || att.status === "Terminée" 
            ? "bg-green-500/20 text-green-400" 
            : "bg-yellow-500/20 text-yellow-400"
        }`}
      >
        {att.status}
      </span>
    </motion.div>
  )
})
