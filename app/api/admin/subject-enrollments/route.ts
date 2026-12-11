import { type NextRequest } from "next/server"
import { z } from "zod"
import { requireAdmin } from "@/lib/admin-auth"
import { successResponse, errorResponse } from "@/lib/api-response"
import { logger } from "@/lib/logger"
import { SubjectRuleError, enrollStudentInBundle, enrollStudentInSubject } from "@/lib/subjects/enrollment"

const bodySchema = z
  .object({
    studentId: z.number().int().positive(),
    subjectId: z.number().int().positive().optional(),
    bundleId: z.number().int().positive().optional(),
    classId: z.number().int().positive().nullable().optional(),
    schoolYear: z.string().regex(/^\d{4}-\d{4}$/).optional(),
    classBySubject: z.record(z.string(), z.number().int().positive().nullable()).optional(),
  })
  .refine((value) => value.subjectId != null || value.bundleId != null, {
    message: "Choisissez une matière ou une offre.",
  })

export async function POST(req: NextRequest) {
  try {
    await requireAdmin()
    const parsed = bodySchema.safeParse(await req.json())
    if (!parsed.success) {
      return errorResponse(parsed.error.errors[0]?.message ?? "Données invalides.", 400)
    }
    if (parsed.data.bundleId != null) {
      const classBySubject: Record<number, number | null> = {}
      for (const [key, classId] of Object.entries(parsed.data.classBySubject ?? {})) {
        const subjectId = Number(key)
        if (Number.isInteger(subjectId)) classBySubject[subjectId] = classId
      }
      const result = await enrollStudentInBundle({
        studentId: parsed.data.studentId,
        bundleId: parsed.data.bundleId,
        classBySubject,
      })
      return successResponse(result, 201)
    }
    const result = await enrollStudentInSubject({
      studentId: parsed.data.studentId,
      subjectId: parsed.data.subjectId!,
      classId: parsed.data.classId,
      schoolYear: parsed.data.schoolYear,
    })
    return successResponse(result, 201)
  } catch (error) {
    if (error instanceof SubjectRuleError) return errorResponse(error.message, 400)
    logger.error("[admin/subject-enrollments] POST", { error })
    return errorResponse("Erreur lors de l'inscription", 500)
  }
}
