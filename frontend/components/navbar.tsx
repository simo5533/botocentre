"use client"

import { useAuth } from "@/context/AuthContext"
import { useRouter } from "next/navigation"
import { motion } from "framer-motion"
import { LogOut, User, Search, Sparkles } from "lucide-react"
import Image from "next/image"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { SocialLinksBar } from "@/frontend/components/SocialLinksBar"

export function Navbar() {
  const { student, logout } = useAuth()
  const router = useRouter()

  const handleLogout = async () => {
    await logout()
    router.push("/login")
  }

  return (
    <motion.nav
      initial={{ y: -20, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.3 }}
      className="sticky top-0 z-40 border-b border-blue-200/60 bg-white/95 shadow-md shadow-blue-900/5 backdrop-blur-xl"
      role="navigation"
      aria-label="Barre de navigation principale"
    >
      <div className="px-6 py-4 flex items-center justify-between h-16">
        {/* Left: Logo */}
        <motion.div
          initial={{ opacity: 0, x: -10 }}
          animate={{ opacity: 1, x: 0 }}
          className="flex items-center gap-3"
        >
          <div className="relative p-1.5 bg-white/80 rounded-lg border border-blue-100 shadow-sm">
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
            <h1 className="text-sm font-bold text-slate-900 leading-tight">BoToSchool</h1>
            <p className="text-xs text-slate-500">Portail scolaire</p>
          </div>
        </motion.div>

        {/* Center: Search Bar */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.1 }}
          className="flex-1 max-w-md mx-8 hidden md:block"
        >
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <Input
              type="search"
              placeholder="Rechercher..."
              className="pl-10 bg-white/80 border-blue-200 focus:bg-white"
            />
          </div>
        </motion.div>

        {/* Right: Social + User & Actions */}
        <div className="flex items-center gap-3">
          <SocialLinksBar className="flex shrink-0" iconClassName="h-4 w-4" />

          {/* User Info */}
          <div className="text-right hidden lg:block">
            <p className="text-sm font-semibold text-slate-900">
              {student?.firstName} {student?.lastName}
            </p>
            <p className="text-xs text-slate-500">{student?.filiere}</p>
          </div>

          {/* Avatar */}
          <motion.div
            whileHover={{ scale: 1.05 }}
            className="relative"
          >
            <div className="w-10 h-10 rounded-full bg-blue-100 border-2 border-blue-200 flex items-center justify-center shadow-sm overflow-hidden">
              {student?.avatar ? (
                <Image
                  src={student.avatar}
                  alt={student.firstName || 'Avatar'}
                  width={40}
                  height={40}
                  className="w-full h-full object-cover"
                />
              ) : (
                <User className="w-5 h-5 text-blue-600" />
              )}
            </div>
            <div className="absolute bottom-0 right-0 w-3 h-3 bg-blue-500 rounded-full border-2 border-white shadow-sm" />
          </motion.div>

          {/* Assistant Link */}
          <Button
            variant="ghost"
            size="sm"
            onClick={() => router.push("/assistant")}
            className="text-blue-700 hover:text-blue-900 hover:bg-blue-50"
          >
            <Sparkles className="w-4 h-4 mr-2" />
            <span className="hidden sm:inline">Assistant IA</span>
          </Button>

          {/* Logout Button */}
          <Button
            onClick={handleLogout}
            variant="ghost"
            size="sm"
            className="text-slate-700 hover:text-slate-900 hover:bg-slate-100"
          >
            <LogOut className="w-4 h-4 mr-2" />
            <span className="hidden sm:inline">Déconnexion</span>
          </Button>
        </div>
      </div>
    </motion.nav>
  )
}


