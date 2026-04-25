/**
 * Admin – Export liste des étudiants qui ont la cantine (réservations ou abonnements)
 * GET: retourne un CSV téléchargeable
 */

import { NextResponse } from "next/server"
import { requireAdmin } from "@/lib/admin-auth"
import { prisma } from "@/database/db"
import { logger } from "@/lib/logger"

function escapeCsv(value: string | number): string {
  const s = String(value ?? "")
  if (s.includes(",") || s.includes('"') || s.includes("\n")) {
    return `"${s.replace(/"/g, '""')}"`
  }
  return s
}

export async function GET() {
  try {
    await requireAdmin()
  } catch {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 })
  }

  try {
    const [reservations, subscriptions] = await Promise.all([
      prisma.canteenReservation.findMany({
        include: { student: { select: { id: true, firstName: true, lastName: true, email: true } } },
      }),
      prisma.canteenSubscription.findMany({
        include: { student: { select: { id: true, firstName: true, lastName: true, email: true } } },
      }),
    ])

    const byStudent = new Map<
      number,
      { firstName: string; lastName: string; email: string; meals: number; months: string[] }
    >()

    for (const r of reservations) {
      const student = r.student
      if (!student) continue
      const key = student.id
      if (!byStudent.has(key)) {
        byStudent.set(key, {
          firstName: student.firstName ?? "",
          lastName: student.lastName ?? "",
          email: student.email ?? "",
          meals: 0,
          months: [],
        })
      }
      const row = byStudent.get(key)
      if (row) row.meals += 1
    }

    for (const s of subscriptions) {
      const student = s.student
      if (!student) continue
      const key = student.id
      if (!byStudent.has(key)) {
        byStudent.set(key, {
          firstName: student.firstName ?? "",
          lastName: student.lastName ?? "",
          email: student.email ?? "",
          meals: 0,
          months: [],
        })
      }
      const row = byStudent.get(key)
      if (row && !row.months.includes(s.month)) row.months.push(s.month)
    }

    const rows = Array.from(byStudent.entries())
      .map(([, v]) => ({
        ...v,
        monthsStr: v.months.sort().join(" ; "),
      }))
      .sort((a, b) => (a.lastName + a.firstName).localeCompare(b.lastName + b.firstName))

    const header = "Prénom,Nom,Email,Nombre de repas réservés,Mois abonnés"
    const lines = [
      header,
      ...rows.map((r) =>
        [r.firstName, r.lastName, r.email, String(r.meals), r.monthsStr].map(escapeCsv).join(",")
      ),
    ]
    const csv = lines.join("\n")
    const bom = "\uFEFF"
    const filename = `liste-cantine-etudiants-${new Date().toISOString().slice(0, 10)}.csv`
    return new NextResponse(bom + csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store",
      },
    })
  } catch (e) {
    logger.error("[admin/canteen/export] GET Error", { error: e })
    return NextResponse.json({ error: "Erreur lors de l'export" }, { status: 500 })
  }
}
