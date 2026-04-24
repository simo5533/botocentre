"use client"

import { useState } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { useAuth } from "@/context/AuthContext"
import { Bot, Phone, HelpCircle, Wrench, Mail, Clock, Send } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { SectionHeader } from "@/components/ui/section-header"
import { InfoCard } from "@/components/ui/info-card"
import { Label } from "@/components/ui/label"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog"

type SupportSectionProps = {
  onOpenChat?: () => void
}

export function SupportSection({ onOpenChat }: SupportSectionProps) {
  const { student } = useAuth()
  const [activeModal, setActiveModal] = useState<string | null>(null)
  const [infoMessage, setInfoMessage] = useState("")
  const [emailSent, setEmailSent] = useState(false)

  const supportOptions = [
    {
      title: "Assistant IA",
      description: "Posez vos questions à l'assistant intelligent du service scolarité",
      icon: Bot,
      action: "Utiliser l'assistant",
      onClick: () => onOpenChat?.(),
    },
    {
      title: "Service Scolarité",
      description: "Contactez directement le secrétariat pour vos questions administratives",
      icon: Phone,
      action: "Contacter",
      onClick: () => setActiveModal("Service Scolarité"),
    },
    {
      title: "FAQ",
      description: "Consultez les questions fréquemment posées",
      icon: HelpCircle,
      action: "Voir la FAQ",
      onClick: () => setActiveModal("FAQ"),
    },
    {
      title: "Support Technique",
      description: "Problème avec le portail ? Contactez le support IT",
      icon: Wrench,
      action: "Signaler un problème",
      onClick: () => setActiveModal("Support Technique"),
    },
  ]

  return (
    <div className="space-y-6">
      {/* Section Header */}
      <SectionHeader
        icon={HelpCircle}
        title="Support & Aide"
        description="Besoin d'aide ? Utilisez l'assistant IA ou contactez directement le service scolarité"
      />

      {/* Support Options Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {supportOptions.map((option, idx) => {
          const Icon = option.icon
          return (
            <motion.div
              key={option.title}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.05 }}
              whileHover={{ y: -2 }}
            >
              <InfoCard
                title={option.title}
                description={option.description}
                icon={<Icon className="w-5 h-5 text-emerald-600" />}
                action={
                  <Button
                    onClick={option.onClick}
                    variant="outline"
                    size="sm"
                    className="w-full"
                  >
                    {option.action}
                  </Button>
                }
                onClick={option.onClick}
                className="h-full"
              />
            </motion.div>
          )
        })}
      </div>

      {/* Contact Info */}
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center gap-3 mb-6">
            <Mail className="w-5 h-5 text-emerald-600" />
            <h3 className="text-lg font-semibold text-slate-900">Informations de contact</h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <motion.div
              whileHover={{ y: -2 }}
              className="p-4 bg-emerald-50 rounded-xl border border-emerald-100"
            >
              <div className="flex items-center gap-3 mb-3">
                <Mail className="w-5 h-5 text-emerald-600" />
                <p className="text-sm text-slate-600 font-medium">Email</p>
              </div>
              <p className="text-base font-semibold text-slate-900 mb-1">{student?.email || "scolarite@ecole.ma"}</p>
              <p className="text-xs text-slate-500">Pour les questions administratives</p>
            </motion.div>
            <motion.div
              whileHover={{ y: -2 }}
              className="p-4 bg-emerald-50 rounded-xl border border-emerald-100"
            >
              <div className="flex items-center gap-3 mb-3">
                <Clock className="w-5 h-5 text-emerald-600" />
                <p className="text-sm text-slate-600 font-medium">Horaires</p>
              </div>
              <p className="text-base font-semibold text-slate-900 mb-1">Lundi - Vendredi</p>
              <p className="text-xs text-slate-500">9h00 - 17h00</p>
            </motion.div>
          </div>
        </CardContent>
      </Card>

      {/* Quick Help */}
      <Card className="bg-emerald-50 border-emerald-200">
        <CardContent className="p-6">
          <h3 className="text-lg font-semibold text-slate-900 mb-4">Aide rapide</h3>
          <ul className="space-y-2 text-sm text-slate-700">
            <li className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              Pour générer une attestation : Section <strong className="text-slate-900">Attestations</strong>
            </li>
            <li className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              Pour consulter vos documents : Section <strong className="text-slate-900">Documents</strong>
            </li>
            <li className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              Pour les inscriptions : Section <strong className="text-slate-900">Inscriptions</strong>
            </li>
            <li className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              Pour le calendrier : Section <strong className="text-slate-900">Calendrier</strong>
            </li>
          </ul>
        </CardContent>
      </Card>

      {/* Modals */}
      <AnimatePresence>
        {activeModal === "Service Scolarité" && (
          <Dialog open={true} onOpenChange={() => setActiveModal(null)}>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>Contacter le Service Scolarité</DialogTitle>
                <DialogDescription>
                  Pour contacter le service scolarité, vous pouvez :
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4 mt-4">
                {[
                  { icon: Mail, label: "Email", value: "scolarite@ecole.ma", sub: "Réponse sous 24-48h" },
                  { icon: Phone, label: "Téléphone", value: "+212 XXX XXX XXX", sub: "Lundi - Vendredi, 9h - 17h" },
                  { icon: Clock, label: "Bureau", value: "Bâtiment A, Bureau 101", sub: "Sur rendez-vous" },
                ].map((item, idx) => {
                  const ItemIcon = item.icon
                  return (
                    <div key={idx} className="p-4 bg-slate-50 rounded-lg border border-slate-200">
                      <div className="flex items-start gap-4">
                        <ItemIcon className="w-5 h-5 text-emerald-600 flex-shrink-0 mt-1" />
                        <div>
                          <strong className="text-slate-900">{item.label} :</strong> {item.value}
                          <br />
                          <span className="text-xs text-slate-500">{item.sub}</span>
                        </div>
                      </div>
                    </div>
                  )
                })}
                {emailSent ? (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="p-4 bg-emerald-50 border border-emerald-200 rounded-lg text-center"
                  >
                    <p className="text-emerald-700 font-medium mb-2">
                      ✓ Email ouvert dans votre client email
                    </p>
                    <p className="text-sm text-emerald-600">
                      Si votre client email ne s'est pas ouvert, l'adresse <strong>scolarite@ecole.ma</strong> a été copiée dans le presse-papier.
                    </p>
                    <Button
                      type="button"
                      onClick={() => setEmailSent(false)}
                      variant="outline"
                      size="sm"
                      className="mt-3"
                    >
                      Réessayer
                    </Button>
                  </motion.div>
                ) : (
                  <Button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault()
                      e.stopPropagation()
                      
                      const email = 'scolarite@ecole.ma'
                      const subject = encodeURIComponent('Question administrative')
                      const studentName = student?.firstName && student?.lastName 
                        ? `${student.firstName} ${student.lastName}` 
                        : 'Étudiant'
                      const studentEmail = student?.email || ''
                      const body = encodeURIComponent(
                        `Bonjour,\n\nJe souhaite vous contacter concernant :\n\n\nCordialement,\n${studentName}\n${studentEmail ? `Email: ${studentEmail}` : ''}`
                      )
                      const mailtoLink = `mailto:${email}?subject=${subject}&body=${body}`
                      
                      // Show feedback immediately
                      setEmailSent(true)
                      
                      // Create a temporary anchor element to trigger mailto
                      try {
                        const link = document.createElement('a')
                        link.href = mailtoLink
                        link.style.display = 'none'
                        document.body.appendChild(link)
                        link.click()
                        document.body.removeChild(link)
                      } catch (error) {
                        console.error('Error opening email client:', error)
                      }
                      
                      // Copy email to clipboard as fallback
                      if (navigator.clipboard && navigator.clipboard.writeText) {
                        navigator.clipboard.writeText(email).catch(() => {
                          // Silent fail
                        })
                      }
                      
                      // Reset after 5 seconds
                      setTimeout(() => {
                        setEmailSent(false)
                      }, 5000)
                    }}
                    className="w-full bg-emerald-600 hover:bg-emerald-700 text-white"
                    size="lg"
                  >
                    <Mail className="w-4 h-4 mr-2" />
                    Envoyer un email
                  </Button>
                )}
              </div>
            </DialogContent>
          </Dialog>
        )}

        {activeModal === "FAQ" && (
          <Dialog open={true} onOpenChange={() => setActiveModal(null)}>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Questions Fréquemment Posées</DialogTitle>
                <DialogDescription>
                  Voici les questions les plus fréquemment posées :
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-3 mt-4">
                {[
                  {
                    q: "Comment générer une attestation de scolarité ?",
                    a: "Allez dans la section Attestations et cliquez sur 'Générer une attestation de scolarité'. Le document sera disponible immédiatement.",
                  },
                  {
                    q: "Quand sont les inscriptions pour le semestre 2 ?",
                    a: "Les inscriptions pour le semestre 2 sont ouvertes du 15 janvier au 28 février 2025. Consultez la section Inscriptions pour plus de détails.",
                  },
                  {
                    q: "Comment consulter mes notes ?",
                    a: "Vos notes sont disponibles dans la section Documents. Vous pouvez également demander un relevé de notes complet.",
                  },
                  {
                    q: "Comment justifier une absence ?",
                    a: "Vous devez fournir un justificatif (certificat médical, etc.) au service scolarité dans les 48h suivant l'absence.",
                  },
                ].map((faq, idx) => (
                  <Card key={idx}>
                    <CardContent className="p-4">
                      <p className="font-semibold text-slate-900 mb-2">{faq.q}</p>
                      <p className="text-sm text-slate-600">{faq.a}</p>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </DialogContent>
          </Dialog>
        )}

        {activeModal === "Support Technique" && (
          <Dialog open={true} onOpenChange={() => setActiveModal(null)}>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>Signaler un Problème</DialogTitle>
                <DialogDescription>
                  Signalez un problème technique avec le portail :
                </DialogDescription>
              </DialogHeader>
              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  const formData = new FormData(e.currentTarget)
                  console.log("[support] Technical issue reported:", {
                    type: formData.get("type"),
                    description: formData.get("description"),
                  })
                  setInfoMessage("Votre signalement a été envoyé. L'équipe technique vous contactera sous peu.")
                  setTimeout(() => {
                    setActiveModal(null)
                    setInfoMessage("")
                  }, 3000)
                }}
                className="space-y-4 mt-4"
              >
                <div>
                  <Label htmlFor="type">Type de problème</Label>
                  <select
                    id="type"
                    name="type"
                    className="w-full mt-1 h-10 rounded-lg border border-emerald-200 px-4 py-2 text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-400 focus:border-emerald-400 transition-all"
                  >
                    <option>Connexion / Authentification</option>
                    <option>Affichage / Interface</option>
                    <option>Téléchargement de documents</option>
                    <option>Autre</option>
                  </select>
                </div>
                <div>
                  <Label htmlFor="description">Description du problème</Label>
                  <textarea
                    id="description"
                    name="description"
                    rows={4}
                    className="w-full mt-1 rounded-lg border border-emerald-200 px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-400 focus:border-emerald-400 resize-none transition-all"
                    placeholder="Décrivez le problème en détail..."
                    required
                  />
                </div>
                {infoMessage && (
                  <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="p-4 bg-emerald-50 border border-emerald-200 rounded-lg text-emerald-700 text-sm"
                  >
                    {infoMessage}
                  </motion.div>
                )}
                <Button type="submit" className="w-full" size="lg">
                  <Send className="w-4 h-4 mr-2" />
                  Envoyer le signalement
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        )}
      </AnimatePresence>
    </div>
  )
}
