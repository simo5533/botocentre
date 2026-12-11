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
import { PROF_AUTH_COOKIE } from './lib/prof/auth-constants'
// These route families belong to school services retired from the centre edition.
const retiredServices = new Set([
  'association', 'association-parents', 'parent-association', 'canteen', 'gallery',
  'objets-perdus', 'lost-found', 'orientation', 'transport', 'transport-live',
  'bulletin',
  'kb', 'archives', 'archive', 'base-donnees', 'attestations',
])
const portalRoots = new Set(['admin', 'dashboard', 'student', 'parent', 'prof'])

function isRetiredService(pathname: string) {
  const parts = pathname.split('/').filter(Boolean)
  if (parts[0] === 'api') parts.shift()
  if (parts[0] === 'driver') return true
  if (portalRoots.has(parts[0])) parts.shift()
  return retiredServices.has(parts[0])
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl
  
  if (isRetiredService(pathname)) {
    const message = 'Ce service est désactivé dans le centre de soutien.'
    return pathname.startsWith('/api/')
      ? NextResponse.json({ success: false, error: message }, { status: 410 })
      : new NextResponse(message, { status: 410, headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
  }

  // Active APIs enforce authentication in their route handlers.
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

  // Professor routes: protect everything except /prof/login
  if (pathname.startsWith('/prof')) {
    const hasProfCookie = request.cookies.has(PROF_AUTH_COOKIE)
    if (pathname === '/prof/login' || pathname === '/prof/login/') {
      if (hasProfCookie) return NextResponse.redirect(new URL('/prof/dashboard', request.url))
      return NextResponse.next()
    }
    if (!hasProfCookie) {
      return NextResponse.redirect(new URL('/prof/login', request.url))
    }
    return NextResponse.next()
  }

  // Admin routes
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
    '/prof/:path*',
    '/driver/:path*',
    '/api/:service(driver|transport|canteen)/:path*',
    '/api/:portal(admin|student|parent|prof)/:service(association|parent-association|canteen|gallery|lost-found|orientation|transport|transport-live|bulletin|kb|archives|archive|base-donnees|attestations)/:path*',
    '/api/attestations/:path*',
    '/parent/:path*',
    '/dashboard/:path*',
  ],
}
