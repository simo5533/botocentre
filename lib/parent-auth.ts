import { cookies } from 'next/headers'
import type { NextRequest } from 'next/server'
import { verifyParentToken } from './parent/token'
import { prisma } from './db'
import { PARENT_AUTH_COOKIE } from './parent/auth-constants'

export interface ParentPayload {
  parentId: number
  email: string
}

/** Récupère le token depuis le cookie ou l'en-tête Authorization: Bearer (fallback si le cookie n'est pas envoyé). */
export async function requireParent(req?: NextRequest): Promise<ParentPayload> {
  let token: string | undefined
  if (req) {
    const auth = req.headers.get('authorization')
    if (auth?.startsWith('Bearer ')) token = auth.slice(7).trim()
  }
  if (!token) {
    const cookieStore = await cookies()
    token = cookieStore.get(PARENT_AUTH_COOKIE)?.value
  }
  if (!token) throw new Error('Authentification parent requise')
  const payload = verifyParentToken(token)
  const parent = await prisma.parent.findUnique({
    where: { id: payload.parentId },
    select: { id: true, email: true },
  })
  if (!parent) throw new Error('Compte parent introuvable')
  return { parentId: parent.id, email: parent.email }
}

export function setParentCookie(token: string): { name: string; value: string; options: { httpOnly: boolean; sameSite: 'lax'; path: string; secure: boolean; maxAge: number } } {
  return {
    name: PARENT_AUTH_COOKIE,
    value: token,
    options: {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      secure: process.env.NODE_ENV === 'production',
      maxAge: 60 * 60 * 24 * 30, // 30 days
    },
  }
}

export function clearParentCookie(): { name: string; options: { httpOnly: boolean; sameSite: 'lax'; path: string; secure: boolean; maxAge: number } } {
  return {
    name: PARENT_AUTH_COOKIE,
    options: { httpOnly: true, sameSite: 'lax', path: '/', secure: process.env.NODE_ENV === 'production', maxAge: 0 },
  }
}
