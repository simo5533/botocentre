"use client"

import { PortalBrandLogo } from "@/frontend/components/portal/PortalBrandLogo"
import { motion } from "framer-motion"
import type { LucideIcon } from "lucide-react"
import type { ReactNode } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/frontend/components/ui/card"
import { SocialLinksBar } from "@/frontend/components/SocialLinksBar"
import { MobileBrandBar } from "@/frontend/components/MobileBrandBar"

export interface AuthPortalScreenProps {
  spaceLabel: string
  spaceIcon: LucideIcon
  title?: string
  description: string
  children: ReactNode
  footer?: ReactNode
}

/** Écran de connexion — même style que la page /login étudiant. */
export function AuthPortalScreen({
  spaceLabel,
  spaceIcon: Icon,
  title = "Connexion",
  description,
  children,
  footer,
}: AuthPortalScreenProps) {
  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-transparent p-3 pb-8 pt-20 sm:p-4 sm:py-10">
      <div className="absolute inset-0 bg-gradient-to-b from-white/30 via-sky-50/25 to-sky-100/20" />

      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <motion.div
          animate={{
            scale: [1, 1.1, 1],
            opacity: [0.06, 0.12, 0.06],
            x: [0, 100, 0],
            y: [0, 50, 0],
          }}
          transition={{ duration: 20, repeat: Number.POSITIVE_INFINITY, ease: "easeInOut" }}
          className="absolute right-0 top-0 h-96 w-96 rounded-full bg-[#2563EB]/25 blur-3xl"
        />
        <motion.div
          animate={{
            scale: [1, 1.2, 1],
            opacity: [0.04, 0.1, 0.04],
            x: [0, -80, 0],
            y: [0, -60, 0],
          }}
          transition={{ duration: 25, repeat: Number.POSITIVE_INFINITY, ease: "easeInOut", delay: 2 }}
          className="absolute bottom-0 left-0 h-[500px] w-[500px] rounded-full bg-[#1D4ED8]/20 blur-3xl"
        />
      </div>

      <div className="pointer-events-none absolute left-0 right-0 top-3 z-20 flex justify-center px-3 sm:top-4 sm:px-4">
        <div className="pointer-events-auto flex w-full max-w-lg flex-col items-center gap-1.5 rounded-[14px] border border-[var(--bs-border)] bg-[var(--bs-surface)]/90 px-3 py-2 shadow-[var(--bs-shadow-small)] backdrop-blur-sm sm:w-auto sm:flex-row sm:gap-0 sm:rounded-full sm:py-1.5">
          <MobileBrandBar className="sm:hidden" />
          <SocialLinksBar />
        </div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10 w-full max-w-lg"
      >
        <Card className="border-[var(--bs-border)] bg-[var(--bs-surface)]/95 shadow-[var(--bs-shadow-card)] backdrop-blur-sm">
          <CardHeader className="space-y-5 pb-6 text-center">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.15 }}
              className="flex justify-center"
            >
              <PortalBrandLogo
                className="h-20 w-auto max-w-[96px] sm:h-24 sm:max-w-[112px]"
                priority
              />
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.25 }}
              className="space-y-3"
            >
              <div className="flex items-center justify-center gap-3 text-blue-900">
                <div className="rounded-xl bg-gradient-to-br from-blue-100 to-blue-50 p-2.5 shadow-inner shadow-blue-200/50">
                  <Icon className="h-6 w-6 text-blue-600" aria-hidden />
                </div>
                <span className="text-lg font-semibold tracking-tight">{spaceLabel}</span>
              </div>
              <CardTitle className="text-2xl font-bold text-slate-900 sm:text-3xl">{title}</CardTitle>
              <CardDescription className="text-base leading-relaxed text-slate-600">{description}</CardDescription>
            </motion.div>
          </CardHeader>
          <CardContent className="space-y-5">{children}</CardContent>
          {footer ? <div className="border-t border-slate-100 px-6 pb-6 pt-2">{footer}</div> : null}
        </Card>
      </motion.div>
    </div>
  )
}
