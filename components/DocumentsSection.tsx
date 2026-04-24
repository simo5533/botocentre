"use client"

import { motion } from "framer-motion"
import { FileText, FileCheck, Award, FileSignature, Hospital, Folder, Lightbulb } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { SectionHeader } from "@/components/ui/section-header"
import { InfoCard } from "@/components/ui/info-card"

export function DocumentsSection() {
  const documentCategories = [
    {
      title: "Attestations",
      description: "Attestations de scolarité, de présence, etc.",
      icon: FileText,
      count: "3",
    },
    {
      title: "Relevés de notes",
      description: "Bulletins et relevés de notes par semestre",
      icon: FileCheck,
      count: "8",
    },
    {
      title: "Certificats",
      description: "Certificats de réussite, diplômes",
      icon: Award,
      count: "2",
    },
    {
      title: "Conventions",
      description: "Conventions de stage, contrats",
      icon: FileSignature,
      count: "1",
    },
    {
      title: "Justificatifs",
      description: "Justificatifs d'absence, certificats médicaux",
      icon: Hospital,
      count: "5",
    },
    {
      title: "Autres",
      description: "Autres documents administratifs",
      icon: Folder,
      count: "0",
    },
  ]

  return (
    <div className="space-y-6">
      {/* Section Header */}
      <SectionHeader
        icon={Folder}
        title="Mes Documents"
        description="Consultez et gérez tous vos documents administratifs et académiques"
      />

      {/* Documents Categories Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {documentCategories.map((category, idx) => {
          const Icon = category.icon
          return (
            <motion.div
              key={category.title}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.05 }}
              whileHover={{ y: -2 }}
            >
              <InfoCard
                title={category.title}
                description={category.description}
                icon={<Icon className="w-5 h-5 text-emerald-600" />}
                className="h-full"
              >
                <div className="flex items-center justify-between mt-4 pt-4 border-t border-emerald-100">
                  <span className="text-xs text-slate-500">Documents</span>
                  <span className="text-lg font-bold text-slate-900">{category.count}</span>
                </div>
              </InfoCard>
            </motion.div>
          )
        })}
      </div>

      {/* Info Card */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
      >
        <Card className="bg-emerald-50 border-emerald-200">
          <CardContent className="p-6">
            <div className="flex items-start gap-4">
              <div className="w-10 h-10 rounded-xl bg-emerald-100 flex items-center justify-center flex-shrink-0">
                <Lightbulb className="w-5 h-5 text-emerald-600" />
              </div>
              <div>
                <p className="text-sm text-slate-700 leading-relaxed">
                  <strong className="text-slate-900">Astuce :</strong> Pour générer une nouvelle attestation, accédez à la section{" "}
                  <strong className="text-emerald-700">Attestations</strong> dans le menu latéral.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  )
}
