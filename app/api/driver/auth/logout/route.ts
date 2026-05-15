import { NextResponse } from 'next/server'
import { clearDriverCookie } from '@/lib/driver-auth'

export async function POST() {
  const cookie = clearDriverCookie()
  const res = NextResponse.json({ success: true })
  res.cookies.set(cookie.name, '', cookie.options)
  return res
}
