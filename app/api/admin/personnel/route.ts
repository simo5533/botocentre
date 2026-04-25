/**
 * Admin Personnel API
 * GET: Liste des membres du personnel (secrétaires SCOLARITE, professeurs PROFESSEUR)
 * POST: Créer un secrétaire ou un professeur
 */

import { type NextRequest } from "next/server"
import { requireAdmin, requireSuperAdmin } from "@/lib/admin-auth"
import { prisma } from "@/database/db"
import { z } from "zod"
import bcrypt from "bcryptjs"

const ROLES_PERSONNEL = ["SCOLARITE", "PROFESSEUR"] as const

const createPersonnelSchema = z.object({
  role: z
    .string()
    .min(1, "Le rôle est requis")
    .transform((s) => s.trim().toUpperCase())
    .refine((s) => s === "SCOLARITE" || s === "PROFESSEUR", { message: "Rôle invalide (SCOLARITE ou PROFESSEUR)" }),
  email: z.string().email("Email invalide"),
  password: z.string().min(6, "Le mot de passe doit contenir au moins 6 caractères"),
  firstName: z.string().min(1, "Le prénom est requis"),
  lastName: z.string().min(1, "Le nom est requis"),
  phone: z.string().optional(),
  department: z.string().optional(),
  modules: z.string().optional(),
})

export async function GET(req: NextRequest) {
  try {
    await requireAdmin()

    const { searchParams } = req.nextUrl
    const roleFilter = searchParams.get("role") ?? undefined

    const where: { role: string } | { role: { in: readonly string[] } } =
      roleFilter && (roleFilter === "SCOLARITE" || roleFilter === "PROFESSEUR")
        ? { role: roleFilter }
        : { role: { in: [...ROLES_PERSONNEL] } }

    const list = await prisma.admin.findMany({
      where,
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
        isActive: true,
        phone: true,
        department: true,
        modules: true,
        createdAt: true,
      },
      orderBy: [{ role: "asc" }, { lastName: "asc" }],
    })

    return Response.json({ success: true, data: list })
  } catch (err) {
    const message = err instanceof Error ? err.message : "Erreur serveur"
    return Response.json({ success: false, error: message }, { status: 401 })
  }
}

export async function POST(req: NextRequest) {
  try {
    await requireSuperAdmin()

    const body = await req.json()
    const parsed = createPersonnelSchema.safeParse(body)
    if (!parsed.success) {
      const first = parsed.error.errors[0]
      return Response.json(
        { success: false, error: first?.message ?? "Données invalides" },
        { status: 400 }
      )
    }

    const { role, email, password, firstName, lastName, phone, department, modules } = parsed.data
    // Toujours enregistrer le rôle en majuscules (SCOLARITE / PROFESSEUR)
    const roleNormalized = role.trim().toUpperCase() as "SCOLARITE" | "PROFESSEUR"

    const existing = await prisma.admin.findUnique({ where: { email } })
    if (existing) {
      return Response.json(
        { success: false, error: "Un compte avec cet email existe déjà." },
        { status: 400 }
      )
    }

    const hashedPassword = await bcrypt.hash(password, 10)

    const admin = await prisma.admin.create({
      data: {
        email,
        password: hashedPassword,
        firstName,
        lastName,
        role: roleNormalized,
        isActive: true,
        ...(phone?.trim() && { phone: phone.trim() }),
        ...(roleNormalized === "PROFESSEUR" && {
          ...(department?.trim() && { department: department.trim() }),
          ...(modules?.trim() && { modules: modules.trim() }),
        }),
      },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
        isActive: true,
        phone: true,
        department: true,
        modules: true,
        createdAt: true,
      },
    })

    return Response.json({ success: true, data: admin })
  } catch (err) {
    const message = err instanceof Error ? err.message : "Erreur serveur"
    return Response.json({ success: false, error: message }, { status: 500 })
  }
}
