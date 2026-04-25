import { NextResponse } from "next/server"
import { clearProfCookie } from "@/lib/prof-auth"

export async function POST() {
  const config = clearProfCookie()
  const res = NextResponse.json({ success: true })
  res.cookies.set(config.name, "", config.options)
  return res
}
