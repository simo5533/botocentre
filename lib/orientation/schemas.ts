import { z } from "zod"
import { NIVEAUX } from "@/lib/school-levels"
import { ORIENTATION_CATEGORIES, ORIENTATION_STATUSES, MEETING_WITH_OPTIONS, HELP_TYPES, COMPREHENSION_ANSWERS } from "./constants"

const categoryValues = ORIENTATION_CATEGORIES.map((c) => c.value) as [string, ...string[]]
const statusValues = ORIENTATION_STATUSES.map((s) => s.value) as [string, ...string[]]
const meetingWithValues = MEETING_WITH_OPTIONS.map((m) => m.value) as [string, ...string[]]
const helpTypeValues = HELP_TYPES.map((h) => h.value) as [string, ...string[]]
const comprehensionValues = COMPREHENSION_ANSWERS.map((c) => c.value) as [string, ...string[]]

export const attachmentSchema = z.object({
  fileName: z.string().min(1).max(255),
  fileUrl: z.string().min(1),
  mimeType: z.string().optional().nullable(),
})

export const createPostSchema = z.object({
  title: z.string().min(1, "Titre requis").max(300),
  description: z.string().min(1, "Description requise").max(50000),
  category: z.enum(categoryValues),
  targetNiveau: z.enum(NIVEAUX).nullable().optional(),
  targetAnnees: z.array(z.string()).optional().nullable(),
  publishedAt: z.string().nullable().optional(),
  deadlineAt: z.string().nullable().optional(),
  status: z.enum(statusValues).optional().default("DRAFT"),
  externalLink: z.string().max(2000).nullable().optional(),
  visibilityStudents: z.boolean().optional().default(true),
  visibilityParents: z.boolean().optional().default(true),
  visibilityTeachers: z.boolean().optional().default(false),
  comprehensionQuestion: z.string().max(500).nullable().optional(),
  attachments: z.array(attachmentSchema).optional().default([]),
})

export const updatePostSchema = createPostSchema.partial()

export const understandingSchema = z.object({
  status: z.enum(["UNDERSTOOD", "NOT_UNDERSTOOD"]),
  helpType: z.enum(helpTypeValues).optional(),
  message: z.string().max(5000).optional(),
})

export const comprehensionSchema = z.object({
  answer: z.enum(comprehensionValues),
  message: z.string().max(5000).optional(),
})

export const questionSchema = z.object({
  question: z.string().min(1).max(5000),
})

export const meetingRequestSchema = z.object({
  postId: z.number().int().positive().optional().nullable(),
  requestedWith: z.enum(meetingWithValues),
  subject: z.string().min(1).max(300),
  message: z.string().min(1).max(5000),
  proposedAvailability: z.string().max(2000).optional(),
})

export const meetingUpdateSchema = z.object({
  status: z.enum(["PENDING", "ACCEPTED", "REJECTED", "COMPLETED"]),
  confirmedAt: z.string().nullable().optional(),
  meetingLink: z.string().max(2000).nullable().optional(),
  meetingLocation: z.string().max(500).nullable().optional(),
  adminResponse: z.string().max(5000).nullable().optional(),
})

export const answerQuestionSchema = z.object({
  answer: z.string().min(1).max(10000),
  status: z.enum(["ANSWERED", "CLOSED"]).optional().default("ANSWERED"),
})
