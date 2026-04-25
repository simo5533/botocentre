/**
 * Mic Permission Modal
 * 
 * Premium modal with steps to fix microphone permission issues
 */

"use client"

import { motion, AnimatePresence } from "framer-motion"
import { X, AlertCircle, ExternalLink } from "lucide-react"
import { Button } from "@/components/ui/button"

export interface MicPermissionModalProps {
  isOpen: boolean
  onClose: () => void
  onRetry: () => void
}

export function MicPermissionModal({
  isOpen,
  onClose,
  onRetry,
}: MicPermissionModalProps) {
  const isChrome = typeof navigator !== "undefined" && /Chrome/.test(navigator.userAgent)

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50"
          />

          {/* Modal */}
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative w-full max-w-lg bg-slate-900/95 backdrop-blur-xl border border-[#5bb450]/30 rounded-2xl shadow-2xl p-8">
              {/* Close button */}
              <button
                onClick={onClose}
                className="absolute top-4 right-4 p-2 rounded-lg hover:bg-white/10 transition-colors"
                aria-label="Fermer"
              >
                <X className="w-5 h-5 text-slate-400" />
              </button>

              {/* Icon */}
              <div className="flex justify-center mb-6">
                <div className="w-16 h-16 rounded-full bg-red-500/20 border-2 border-red-500/50 flex items-center justify-center">
                  <AlertCircle className="w-8 h-8 text-red-400" />
                </div>
              </div>

              {/* Title */}
              <h2 className="text-2xl font-bold text-white text-center mb-2">
                Accès au microphone refusé
              </h2>
              <p className="text-slate-400 text-center mb-8">
                Pour utiliser l'assistant vocal, vous devez autoriser l'accès au microphone.
              </p>

              {/* Steps */}
              <div className="space-y-4 mb-8">
                {isChrome ? (
                  <>
                    <div className="flex gap-4 p-4 rounded-lg bg-white/5 border border-white/10">
                      <div className="flex-shrink-0 w-8 h-8 rounded-full bg-[#5bb450]/20 border border-[#72bf6a]/50 flex items-center justify-center text-[#72bf6a] font-bold">
                        1
                      </div>
                      <div className="flex-1">
                        <p className="text-white font-medium mb-1">
                          Cliquez sur l'icône de cadenas
                        </p>
                        <p className="text-slate-400 text-sm">
                          Dans la barre d'adresse, à gauche de l'URL
                        </p>
                      </div>
                    </div>

                    <div className="flex gap-4 p-4 rounded-lg bg-white/5 border border-white/10">
                      <div className="flex-shrink-0 w-8 h-8 rounded-full bg-[#5bb450]/20 border border-[#72bf6a]/50 flex items-center justify-center text-[#72bf6a] font-bold">
                        2
                      </div>
                      <div className="flex-1">
                        <p className="text-white font-medium mb-1">
                          Autorisez le microphone
                        </p>
                        <p className="text-slate-400 text-sm">
                          Sélectionnez "Autoriser" dans le menu déroulant
                        </p>
                      </div>
                    </div>

                    <div className="flex gap-4 p-4 rounded-lg bg-white/5 border border-white/10">
                      <div className="flex-shrink-0 w-8 h-8 rounded-full bg-[#5bb450]/20 border border-[#72bf6a]/50 flex items-center justify-center text-[#72bf6a] font-bold">
                        3
                      </div>
                      <div className="flex-1">
                        <p className="text-white font-medium mb-1">
                          Rechargez la page
                        </p>
                        <p className="text-slate-400 text-sm">
                          Appuyez sur F5 ou cliquez sur le bouton "Réessayer"
                        </p>
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="p-4 rounded-lg bg-white/5 border border-white/10">
                    <p className="text-white mb-2">
                      Pour autoriser le microphone :
                    </p>
                    <ol className="list-decimal list-inside space-y-2 text-slate-400 text-sm">
                      <li>Ouvrez les paramètres de votre navigateur</li>
                      <li>Recherchez "Permissions" ou "Microphone"</li>
                      <li>Autorisez l'accès pour ce site</li>
                      <li>Rechargez la page</li>
                    </ol>
                  </div>
                )}
              </div>

              {/* Actions */}
              <div className="flex gap-3">
                <Button
                  onClick={onClose}
                  variant="outline"
                  className="flex-1 border-white/20 text-white hover:bg-white/10"
                >
                  Fermer
                </Button>
                <Button
                  onClick={() => {
                    onRetry()
                    onClose()
                  }}
                  className="flex-1 bg-[#5bb450] hover:bg-[#46923c] text-white"
                >
                  Réessayer
                </Button>
              </div>

              {/* Help link */}
              <p className="text-center mt-6 text-sm text-slate-500">
                Besoin d'aide ?{" "}
                <a
                  href="https://support.google.com/chrome/answer/2693767"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#72bf6a] hover:text-[#8bca84] underline inline-flex items-center gap-1"
                >
                  Guide Chrome
                  <ExternalLink className="w-3 h-3" />
                </a>
              </p>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}

