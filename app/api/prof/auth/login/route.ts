/**
 * Professor login – only Admin with role PROFESSEUR (created in Personnel)
 */

import { type NextRequest, NextResponse } from "next/server"
import { prisma } from "@/database/db"
import bcrypt from "bcryptjs"
import { generateAdminToken } from "@/lib/admin/token"
import { setProfCookie } from "@/lib/prof-auth"
import { z } from "zod"

const bodySchema = z.object({
  email: z.string().email("Email invalide"),
  password: z.string().min(1, "Mot de passe requis"),
})

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const parsed = bodySchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: parsed.error.errors.map((e) => e.message).join(" ") },
        { status: 400 }
      )
    }
    const { email, password } = parsed.data

    const admin = await prisma.admin.findUnique({
      where: { email: email.trim().toLowerCase() },
      select: { id: true, email: true, password: true, firstName: true, lastName: true, role: true, isActive: true },
    })
    if (!admin || admin.role !== "PROFESSEUR") {
      return NextResponse.json(
        { success: false, error: "Email ou mot de passe incorrect." },
        { status: 401 }
      )
    }
    if (!admin.isActive) {
      return NextResponse.json(
        { success: false, error: "Compte désactivé." },
        { status: 403 }
      )
    }

    const valid = await bcrypt.compare(password, admin.password)
    if (!valid) {
      return NextResponse.json(
        { success: false, error: "Email ou mot de passe incorrect." },
        { status: 401 }
      )
    }

    const token = generateAdminToken({
      adminId: admin.id,
      email: admin.email,
      role: admin.role,
    })
    const cookieConfig = setProfCookie(token)
    const res = NextResponse.json({
      success: true,
      data: {
        prof: {
          id: admin.id,
          email: admin.email,
          firstName: admin.firstName,
          lastName: admin.lastName,
        },
      },
    })
    res.cookies.set(cookieConfig.name, cookieConfig.value, cookieConfig.options)
    return res
  } catch (e) {
    return NextResponse.json({ success: false, error: "Erreur serveur." }, { status: 500 })
  }
}
