import { type NextRequest, NextResponse } from "next/server"
import { prisma } from "@/database/db"
import bcrypt from "bcryptjs"
import { z } from "zod"
import { generateParentToken } from "@/lib/parent/token"
import { setParentCookie } from "@/lib/parent-auth"
import { errorResponse } from "@/lib/api-response"
import { logger } from "@/lib/logger"

const schema = z.object({
  email: z.string().email("Email invalide"),
  password: z.string().min(1, "Mot de passe requis"),
})

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const parsed = schema.safeParse(body)
    if (!parsed.success) {
      const msg = parsed.error.errors.map((e) => e.message).join("; ")
      return errorResponse(msg, 400)
    }
    const { email, password } = parsed.data
    const emailNorm = email.trim().toLowerCase()
    let parent: { id: number; email: string; password: string; firstName: string | null; lastName: string | null } | null
    try {
      parent = await prisma.parent.findUnique({
        where: { email: emailNorm },
        select: { id: true, email: true, password: true, firstName: true, lastName: true },
      })
    } catch (dbError) {
      logger.error("[parent/login] DB error (Parent model?)", { error: dbError })
      return errorResponse("Service temporairement indisponible. Vérifiez que la migration Prisma a été exécutée.", 503)
    }
    if (!parent) return errorResponse("Email ou mot de passe incorrect", 401)
    const valid = await bcrypt.compare(password, parent.password)
    if (!valid) return errorResponse("Email ou mot de passe incorrect", 401)
    const token = generateParentToken({ parentId: parent.id, email: parent.email })
    const responseData = {
      success: true as const,
      data: {
        parent: {
          id: parent.id,
          email: parent.email,
          firstName: parent.firstName,
          lastName: parent.lastName,
        },
        token,
      },
      timestamp: new Date().toISOString(),
    }
    const response = NextResponse.json(responseData, { status: 200 })
    const cookieConfig = setParentCookie(token)
    response.cookies.set(cookieConfig.name, cookieConfig.value, cookieConfig.options)
    logger.info("[parent/login] Login successful", { email: parent.email })
    return response
  } catch (e) {
    logger.error("[parent/login] Error", { error: e })
    return errorResponse("Erreur serveur", 500)
  }
}
