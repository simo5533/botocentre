import type { OrientationPost, Student } from "@prisma/client"
import { getNiveauForAnnee } from "@/lib/school-levels"

type PostTarget = Pick<OrientationPost, "targetNiveau" | "targetAnnees" | "status" | "visibilityStudents" | "visibilityParents" | "visibilityTeachers">

function parseTargetAnnees(raw: unknown): string[] {
  if (!raw) return []
  if (Array.isArray(raw)) return raw.filter((a): a is string => typeof a === "string")
  return []
}

/** Publication visible pour un élève (niveau + année + statut publié) */
export function isPostVisibleToStudent(post: PostTarget, student: Pick<Student, "filiere" | "annee">): boolean {
  if (post.status !== "PUBLISHED" || !post.visibilityStudents) return false
  if (post.targetNiveau && post.targetNiveau !== student.filiere) return false
  const annees = parseTargetAnnees(post.targetAnnees)
  if (annees.length > 0 && !annees.includes(student.annee)) return false
  return true
}

export function isPostVisibleToParent(post: PostTarget, child: Pick<Student, "filiere" | "annee">): boolean {
  if (post.status !== "PUBLISHED" || !post.visibilityParents) return false
  if (post.targetNiveau && post.targetNiveau !== child.filiere) return false
  const annees = parseTargetAnnees(post.targetAnnees)
  if (annees.length > 0 && !annees.includes(child.annee)) return false
  return true
}

export function isPostVisibleToTeacher(post: PostTarget): boolean {
  return post.status === "PUBLISHED" && post.visibilityTeachers
}

export function buildStudentPostWhere(student: Pick<Student, "filiere" | "annee">) {
  return {
    status: "PUBLISHED" as const,
    visibilityStudents: true,
    OR: [{ targetNiveau: null }, { targetNiveau: student.filiere }],
  }
}

/** Prisma JSON filter fallback — filtre côté app si array_contains indisponible */
export function filterPostsForStudent<T extends PostTarget>(posts: T[], student: Pick<Student, "filiere" | "annee">): T[] {
  return posts.filter((p) => isPostVisibleToStudent(p, student))
}

export function filterPostsForParentChild<T extends PostTarget>(posts: T[], child: Pick<Student, "filiere" | "annee">): T[] {
  return posts.filter((p) => isPostVisibleToParent(p, child))
}

export function resolveNiveauFromAnnee(annee: string): string | null {
  return getNiveauForAnnee(annee)
}
