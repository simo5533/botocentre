"use client"

import { useAuth } from "@/context/AuthContext"
import { useRouter } from "next/navigation"
import Image from "next/image"
import { LogOut, User, Sparkles } from "lucide-react"
import { Button } from "@/components/ui/button"
import { PortalShellHeader } from "@/frontend/components/portal/PortalShellHeader"

export function Navbar() {
  const { student, logout } = useAuth()
  const router = useRouter()

  const handleLogout = async () => {
    await logout()
    router.push("/login")
  }

  return (
    <PortalShellHeader
      logoHref="/dashboard"
      showMenuButton={false}
      actions={
        <>
          <div className="hidden text-right lg:block">
            <p className="text-sm font-semibold text-slate-900">
              {student?.firstName} {student?.lastName}
            </p>
            <p className="text-xs text-slate-500">{student?.filiere}</p>
          </div>

          <div className="relative flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-blue-200 bg-blue-100 shadow-sm">
            {student?.avatar ? (
              <Image
                src={student.avatar}
                alt={student.firstName || "Avatar"}
                width={40}
                height={40}
                className="h-full w-full object-cover"
              />
            ) : (
              <User className="h-5 w-5 text-blue-600" />
            )}
          </div>

          <Button
            variant="ghost"
            size="sm"
            onClick={() => router.push("/assistant")}
            className="hidden text-blue-700 hover:bg-blue-50 hover:text-blue-900 sm:inline-flex"
          >
            <Sparkles className="mr-2 h-4 w-4" />
            <span className="hidden md:inline">Assistant IA</span>
          </Button>

          <Button
            onClick={handleLogout}
            variant="ghost"
            size="sm"
            className="text-slate-700 hover:bg-slate-100 hover:text-slate-900"
          >
            <LogOut className="mr-2 h-4 w-4" />
            <span className="hidden sm:inline">Déconnexion</span>
          </Button>
        </>
      }
    />
  )
}
