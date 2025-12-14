/**
 * Next.js Middleware
 * 
 * Handles authentication and authorization for admin routes
 */

import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { verifyAdminToken } from './lib/admin/token'
import { ADMIN_AUTH_COOKIE } from './lib/admin/auth-constants'

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl
  
  // CRITICAL: ALWAYS bypass API routes first - middleware should NEVER interfere with /api/*
  if (pathname.startsWith('/api/')) {
    return NextResponse.next()
  }

  // Bypass static assets and Next.js internals
  if (
    pathname.startsWith('/_next/') ||
    pathname.startsWith('/favicon.ico') ||
    pathname.match(/\.(ico|png|jpg|jpeg|svg|css|js|woff|woff2|ttf|eot)$/)
  ) {
    return NextResponse.next()
  }

  // Only process admin routes
  if (!pathname.startsWith('/admin')) {
    return NextResponse.next()
  }

  // Get token from cookies
  const token = request.cookies.get(ADMIN_AUTH_COOKIE)?.value

  // Admin login page - redirect to dashboard if already authenticated
  if (pathname === '/admin/login') {
    if (token) {
      try {
        const payload = verifyAdminToken(token)
        if (process.env.NODE_ENV === 'development') {
          console.log('[middleware] /admin/login - authenticated, redirecting to dashboard', { adminId: payload.adminId })
        }
        return NextResponse.redirect(new URL('/admin/dashboard', request.url))
      } catch (error) {
        // Invalid token, allow access to login page
        if (process.env.NODE_ENV === 'development') {
          console.log('[middleware] /admin/login - invalid token, allowing login', { 
            error: error instanceof Error ? error.message : String(error) 
          })
        }
      }
    }
    return NextResponse.next()
  }

  // Admin routes protection (everything under /admin except /admin/login)
  if (!token) {
    if (process.env.NODE_ENV === 'development') {
      console.log('[middleware] /admin/* - no token, redirecting to login', { pathname })
    }
    return NextResponse.redirect(new URL('/admin/login', request.url))
  }

  try {
    const payload = verifyAdminToken(token)
    if (process.env.NODE_ENV === 'development') {
      console.log('[middleware] /admin/* - token valid, allowing access', { pathname, adminId: payload.adminId })
    }
    // Token is valid, allow access
    return NextResponse.next()
  } catch (error) {
    // Invalid token, redirect to login
    if (process.env.NODE_ENV === 'development') {
      console.log('[middleware] /admin/* - invalid token, redirecting to login', { 
        pathname, 
        error: error instanceof Error ? error.message : String(error)
      })
    }
    return NextResponse.redirect(new URL('/admin/login', request.url))
  }
}

export const config = {
  matcher: [
    '/admin/:path*',
  ],
}
