/**
 * Admin Root Page
 * 
 * Redirects to /admin/dashboard if authenticated, else /admin/login
 */

import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { verifyAdminToken } from '@/lib/admin/token'
import { ADMIN_AUTH_COOKIE } from '@/lib/admin/auth-constants'

export default async function AdminPage() {
  const cookieStore = await cookies()
  const token = cookieStore.get(ADMIN_AUTH_COOKIE)?.value

  if (token) {
    try {
      verifyAdminToken(token)
      // Token is valid, redirect to dashboard
      redirect('/admin/dashboard')
    } catch (error) {
      // Invalid token, redirect to login
      if (process.env.NODE_ENV === 'development') {
        console.log('[admin/page] Invalid token, redirecting to login')
      }
    }
  }

  redirect('/admin/login')
}

