"use client"

import Image from "next/image"
import { motion } from "framer-motion"
import type { LucideIcon } from "lucide-react"
import type { ReactNode } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/frontend/components/ui/card"

export interface AuthPortalScreenProps {
  spaceLabel: string
  spaceIcon: LucideIcon
  title?: string
  description: string
  children: ReactNode
  footer?: ReactNode
}

/** Écran de connexion unifié — fond digital, carte glass, motion. */
export function AuthPortalScreen({
  spaceLabel,
  spaceIcon: Icon,
  title = "Connexion",
  description,
  children,
  footer,
}: AuthPortalScreenProps) {
  return (
    <div className="relative flex min-h-dvh items-center justify-center p-3 pb-[max(1rem,env(safe-area-inset-bottom))] sm:p-4">
      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-blue-200/40 via-transparent to-transparent"
        aria-hidden
      />
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10 w-full max-w-md"
      >
        <Card className="portal-card admin-data-card overflow-hidden border-blue-100/80 shadow-xl shadow-blue-600/10">
          <div className="h-1.5 w-full bg-gradient-to-r from-blue-600 via-blue-500 to-indigo-600" />
          <CardHeader className="space-y-3 pb-2">
            <motion.div
              initial={{ scale: 0.96, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.06 }}
              className="flex justify-center"
            >
              <Image
                src="/botoschool-logo-wide-v1.png"
                alt="BoToSchool"
                width={248}
                height={82}
                className="h-auto w-full max-w-[228px] object-contain"
                priority
              />
            </motion.div>
            <div className="flex items-center gap-3 text-blue-900">
              <div className="rounded-xl bg-gradient-to-br from-blue-100 to-blue-50 p-2.5 shadow-inner shadow-blue-200/50">
                <Icon className="h-7 w-7 text-blue-600" aria-hidden />
              </div>
              <span className="text-lg font-semibold tracking-tight">{spaceLabel}</span>
            </div>
            <CardTitle className="pt-1 text-xl">{title}</CardTitle>
            <CardDescription className="text-slate-600 leading-relaxed">{description}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">{children}</CardContent>
          {footer ? <div className="border-t border-slate-100 px-6 pb-6 pt-2">{footer}</div> : null}
        </Card>
      </motion.div>
    </div>
  )
}
