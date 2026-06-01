import { prisma } from "@/database/db"
import { logger } from "@/lib/logger"
import { notifyAllAdmins } from "@/lib/notifications/admin-notifications"
import { notifyStudents, notifyParentsOfStudents } from "@/lib/notifications/student-parent-notifications"
import { filterPostsForStudent } from "./access"

export async function notifyNewOrientationPost(postId: number): Promise<void> {
  try {
    const post = await prisma.orientationPost.findUnique({
      where: { id: postId },
    })
    if (!post || post.status !== "PUBLISHED") return

    const students = await prisma.student.findMany({
      select: { id: true, filiere: true, annee: true, parentId: true },
    })
    const visibleIds = students
      .filter((s) => filterPostsForStudent([post], s).length > 0)
      .map((s) => s.id)

    const link = `/dashboard/orientation/${postId}`

    if (post.visibilityStudents && visibleIds.length > 0) {
      await notifyStudents(visibleIds, {
        type: "orientation",
        title: `Nouvelle annonce : ${post.title}`,
        message: categoryLabelSafe(post.category),
        linkUrl: link,
        entityType: "OrientationPost",
        entityId: postId,
      })
      await prisma.orientationNotification.createMany({
        data: visibleIds.map((studentId) => ({
          postId,
          targetRole: "STUDENT",
          targetStudentId: studentId,
          type: "NEW_POST",
          title: `Nouvelle annonce : ${post.title}`,
          message: null,
        })),
      })
    }

    if (post.visibilityParents && visibleIds.length > 0) {
      await notifyParentsOfStudents(visibleIds, {
        type: "orientation",
        title: `Annonce orientation : ${post.title}`,
        message: "Consultez l'espace Orientation & Concours pour votre enfant.",
      })
      const parentIds = new Set<number>()
      for (const sid of visibleIds) {
        const st = students.find((s) => s.id === sid)
        if (st?.parentId) parentIds.add(st.parentId)
      }
      if (parentIds.size > 0) {
        await prisma.orientationNotification.createMany({
          data: [...parentIds].map((parentId) => ({
            postId,
            targetRole: "PARENT",
            targetParentId: parentId,
            type: "NEW_POST",
            title: `Annonce : ${post.title}`,
            message: null,
          })),
        })
      }
    }
  } catch (e) {
    logger.error("[orientation] notifyNewOrientationPost failed", { error: e, postId })
  }
}

function categoryLabelSafe(cat: string): string {
  const labels: Record<string, string> = {
    CONCOURS: "Concours",
    ANNONCE: "Annonce importante",
  }
  return labels[cat] ?? "Orientation & Concours"
}

export async function notifyAdminsOrientationHelp(params: {
  postId: number
  postTitle: string
  studentName: string
  kind: "NOT_UNDERSTOOD" | "MEETING" | "QUESTION"
}): Promise<void> {
  const { postId, postTitle, studentName, kind } = params
  const titles = {
    NOT_UNDERSTOOD: `Élève en difficulté : ${postTitle}`,
    MEETING: `Demande de réunion — ${studentName}`,
    QUESTION: `Question orientation — ${studentName}`,
  }
  await notifyAllAdmins({
    type: "autre",
    title: titles[kind],
    message: `${studentName} — publication « ${postTitle} »`,
    linkUrl: kind === "MEETING" ? "/admin/orientation/reunions" : "/admin/orientation/questions",
    entityType: "OrientationPost",
    entityId: postId,
  })
}

export async function notifyStudentMeetingUpdate(studentId: number, title: string, message: string): Promise<void> {
  await notifyStudents([studentId], {
    type: "orientation",
    title,
    message,
    linkUrl: "/dashboard/orientation/mes-demandes",
  })
  await prisma.orientationNotification.create({
    data: {
      targetRole: "STUDENT",
      targetStudentId: studentId,
      type: "MEETING_UPDATE",
      title,
      message,
    },
  })
}

export async function notifyParentMeetingUpdate(parentId: number, title: string, message: string): Promise<void> {
  await prisma.parentNotification.create({
    data: { parentId, type: "orientation", title, message },
  })
  await prisma.orientationNotification.create({
    data: {
      targetRole: "PARENT",
      targetParentId: parentId,
      type: "MEETING_UPDATE",
      title,
      message,
    },
  })
}
