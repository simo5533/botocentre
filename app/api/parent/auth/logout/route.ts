import { NextResponse } from "next/server"
import { clearParentCookie } from "@/lib/parent-auth"

export async function POST() {
  const res = NextResponse.json({ success: true, message: "Déconnexion réussie" })
  const cookie = clearParentCookie()
  res.cookies.set(cookie.name, "", cookie.options)
  return res
}
