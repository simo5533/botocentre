import jwt from 'jsonwebtoken'
import { env } from '../env'

const JWT_SECRET = env.JWT_SECRET || (env.NODE_ENV === 'development'
  ? 'default-secret-change-in-production-min-32-chars-dev-only'
  : null)

export interface ParentTokenPayload {
  parentId: number
  email: string
  iat?: number
  exp?: number
  userType: 'parent'
}

export function generateParentToken(payload: { parentId: number; email: string }): string {
  if (!JWT_SECRET) throw new Error('JWT_SECRET is not configured')
  return jwt.sign(
    { ...payload, userType: 'parent' as const },
    JWT_SECRET,
    { expiresIn: '30d' }
  )
}

export function verifyParentToken(token: string): ParentTokenPayload {
  if (!JWT_SECRET) throw new Error('JWT_SECRET is not configured')
  try {
    const payload = jwt.verify(token, JWT_SECRET) as ParentTokenPayload
    if (payload.userType !== 'parent' || !payload.parentId) throw new Error('Token is not a parent token')
    return payload
  } catch (e) {
    if (e instanceof jwt.TokenExpiredError) throw new Error('Token expiré')
    if (e instanceof jwt.JsonWebTokenError) throw new Error('Token invalide')
    throw e instanceof Error ? e : new Error('Erreur de vérification du token')
  }
}
