/**
 * Next.js Middleware
 * 
 * Handles authentication and authorization for admin routes
 * 
 * IMPORTANT: Middleware runs in Edge runtime and CANNOT verify JWT signatures.
 * We only check if the cookie exists. JWT verification happens in API routes/server components.
 */

import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { ADMIN_AUTH_COOKIE } from './lib/admin/auth-constants'

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl
  
  // STEP B2: Bypass ALL /api/* routes first - middleware should NEVER interfere with /api/*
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

  // STEP A: Diagnostic log
  const hasCookie = request.cookies.has(ADMIN_AUTH_COOKIE)
  if (process.env.NODE_ENV !== 'production') {
    console.log(`[middleware] ${pathname} cookiePresent=${hasCookie}`)
  }

  // STEP B2: Admin login page - redirect to dashboard if cookie exists
  // NO JWT verification here - just check cookie exists
  if (pathname === '/admin/login') {
    if (hasCookie) {
      if (process.env.NODE_ENV !== 'production') {
        console.log('[middleware] /admin/login - cookie exists, redirecting to dashboard')
      }
      return NextResponse.redirect(new URL('/admin/dashboard', request.url))
    }
    if (process.env.NODE_ENV !== 'production') {
      console.log('[middleware] /admin/login - no cookie, allowing login')
    }
    return NextResponse.next()
  }

  // STEP B2: Admin routes protection (everything under /admin except /admin/login)
  // NO JWT verification here - just check cookie exists
  // Security is enforced in API routes with requireAdmin()
  if (!hasCookie) {
    if (process.env.NODE_ENV !== 'production') {
      console.log(`[middleware] ${pathname} - no cookie, redirecting to login`)
    }
    return NextResponse.redirect(new URL('/admin/login', request.url))
  }

  // Cookie exists, allow access
  if (process.env.NODE_ENV !== 'production') {
    console.log(`[middleware] ${pathname} - cookie exists, allowing access`)
  }
  return NextResponse.next()
}

export const config = {
  matcher: [
    '/admin/:path*',
  ],
}
