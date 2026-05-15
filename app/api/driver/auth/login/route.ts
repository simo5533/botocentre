import { type NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/database/db'
import bcrypt from 'bcryptjs'
import { generateAdminToken } from '@/lib/admin/token'
import { setDriverCookie } from '@/lib/driver-auth'
import { z } from 'zod'

const bodySchema = z.object({
  email: z.string().email('Email invalide'),
  password: z.string().min(1, 'Mot de passe requis'),
})

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const parsed = bodySchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: parsed.error.errors.map((e) => e.message).join(' ') },
        { status: 400 }
      )
    }
    const { email, password } = parsed.data

    const admin = await prisma.admin.findUnique({
      where: { email: email.trim().toLowerCase() },
      select: { id: true, email: true, password: true, firstName: true, lastName: true, role: true, isActive: true },
    })
    if (!admin || admin.role !== 'DRIVER') {
      return NextResponse.json({ success: false, error: 'Email ou mot de passe incorrect.' }, { status: 401 })
    }
    if (!admin.isActive) {
      return NextResponse.json({ success: false, error: 'Compte désactivé.' }, { status: 403 })
    }

    const valid = await bcrypt.compare(password, admin.password)
    if (!valid) {
      return NextResponse.json({ success: false, error: 'Email ou mot de passe incorrect.' }, { status: 401 })
    }

    const token = generateAdminToken({ adminId: admin.id, email: admin.email, role: admin.role })
    const cookieConfig = setDriverCookie(token)
    const res = NextResponse.json({
      success: true,
      data: {
        driver: {
          id: admin.id,
          email: admin.email,
          firstName: admin.firstName,
          lastName: admin.lastName,
        },
      },
    })
    res.cookies.set(cookieConfig.name, cookieConfig.value, cookieConfig.options)
    return res
  } catch {
    return NextResponse.json({ success: false, error: 'Erreur serveur.' }, { status: 500 })
  }
}
