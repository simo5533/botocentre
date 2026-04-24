/**
 * Admin Root Page
 * 
 * Redirects to /admin/dashboard if authenticated, else /admin/login
 */

import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { ADMIN_AUTH_COOKIE } from '@/lib/admin/auth-constants'

// STEP B3: Force dynamic rendering to prevent caching
export const dynamic = 'force-dynamic'
export const revalidate = 0

export default async function AdminPage() {
  const cookieStore = await cookies()
  const token = cookieStore.get(ADMIN_AUTH_COOKIE)?.value

  // STEP C: Simple check - if cookie exists, redirect to dashboard
  // Token verification happens in API routes, not here
  if (token) {
    redirect('/admin/dashboard')
  }

  redirect('/admin/login')
}

