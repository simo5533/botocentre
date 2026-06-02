"use client"

import { motion } from "framer-motion"
import Image from "next/image"
import { LogOut, Search, User } from "lucide-react"
import { Button } from "@/frontend/components/ui/button"
import { Input } from "@/frontend/components/ui/input"
import { SocialLinksBar } from "@/frontend/components/SocialLinksBar"

interface PortalTopNavbarProps {
  displayName: string
  subtitle?: string
  onLogout: () => void
}

export function PortalTopNavbar({ displayName, subtitle, onLogout }: PortalTopNavbarProps) {
  return (
    <motion.nav
      initial={{ y: -20, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.3 }}
      className="sticky top-0 z-40 border-b border-blue-200/60 bg-white/95 shadow-md shadow-blue-900/5 backdrop-blur-xl"
      role="navigation"
      aria-label="Barre de navigation principale"
    >
      <div className="flex h-16 items-center justify-between px-6 py-4">
        <motion.div
          initial={{ opacity: 0, x: -10 }}
          animate={{ opacity: 1, x: 0 }}
          className="flex items-center gap-3"
        >
          <div className="relative rounded-lg border border-blue-100 bg-white/80 p-1.5 shadow-sm">
            <Image
              src="/botoschool-logo-wide-v1.png"
              alt="BoToSchool"
              width={220}
              height={70}
              className="h-10 w-auto max-w-[184px] object-contain"
              priority
            />
          </div>
          <div className="hidden sm:block">
            <h1 className="text-sm font-bold leading-tight text-slate-900">BoToSchool</h1>
            <p className="text-xs text-slate-500">Portail scolaire</p>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.1 }}
          className="mx-8 hidden max-w-md flex-1 md:block"
        >
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              type="search"
              placeholder="Rechercher..."
              className="border-blue-200 bg-white/80 pl-10 focus:bg-white"
            />
          </div>
        </motion.div>

        <div className="flex items-center gap-3">
          <SocialLinksBar className="flex shrink-0" iconClassName="h-4 w-4" />

          <div className="hidden text-right lg:block">
            <p className="text-sm font-semibold text-slate-900">{displayName}</p>
            {subtitle && <p className="text-xs text-slate-500">{subtitle}</p>}
          </div>

          <div className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-full border-2 border-blue-200 bg-blue-100 shadow-sm">
            <User className="h-5 w-5 text-blue-600" />
          </div>

          <Button
            onClick={onLogout}
            variant="ghost"
            size="sm"
            className="text-slate-700 hover:bg-slate-100 hover:text-slate-900"
          >
            <LogOut className="mr-2 h-4 w-4" />
            <span className="hidden sm:inline">Déconnexion</span>
          </Button>
        </div>
      </div>
    </motion.nav>
  )
}
