import { z } from "zod"
import { openai, OPENAI_CONFIG } from "@/lib/openai"
import { logger } from "@/lib/logger"

const MAX_ATTACHMENTS = 3
const MAX_BYTES = 4 * 1024 * 1024
const MAX_TEXT_CHARS = 12_000

const ALLOWED_MIME = new Set([
  "application/pdf",
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/gif",
  "image/webp",
  "text/plain",
  "text/csv",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
])

export const AgentAttachmentSchema = z
  .object({
    name: z.string().trim().min(1).max(200),
    mimeType: z.string().trim().min(1).max(120),
    size: z.number().int().positive().max(MAX_BYTES),
    dataUrl: z
      .string()
      .min(20)
      .max(Math.ceil(MAX_BYTES * 1.4) + 100)
      .refine((v) => v.startsWith("data:"), "dataUrl invalide"),
  })
  .strict()

export type AgentAttachment = z.infer<typeof AgentAttachmentSchema>

export const AgentAttachmentsSchema = z.array(AgentAttachmentSchema).max(MAX_ATTACHMENTS)

function decodeDataUrl(dataUrl: string): { mime: string; buffer: Buffer } | null {
  const match = /^data:([^;,]+)?(?:;[^,]*)?;base64,(.+)$/s.exec(dataUrl)
  if (!match) return null
  const mime = (match[1] || "application/octet-stream").toLowerCase()
  try {
    return { mime, buffer: Buffer.from(match[2], "base64") }
  } catch {
    return null
  }
}

function looksDangerousName(name: string): boolean {
  const lower = name.toLowerCase()
  return [".exe", ".bat", ".cmd", ".sh", ".scr", ".vbs", ".js", ".msi", ".ps1"].some((ext) =>
    lower.endsWith(ext),
  )
}

export function validateAgentAttachments(
  raw: unknown,
): { ok: true; attachments: AgentAttachment[] } | { ok: false; error: string } {
  if (raw == null) return { ok: true, attachments: [] }
  const parsed = AgentAttachmentsSchema.safeParse(raw)
  if (!parsed.success) {
    return { ok: false, error: "Pièces jointes invalides (types, taille ou format)." }
  }
  for (const file of parsed.data) {
    if (!ALLOWED_MIME.has(file.mimeType.toLowerCase())) {
      return {
        ok: false,
        error: `Type non autorisé : ${file.name}. Acceptés : PDF, images, Word, texte.`,
      }
    }
    if (looksDangerousName(file.name)) {
      return { ok: false, error: `Fichier refusé : ${file.name}` }
    }
    const decoded = decodeDataUrl(file.dataUrl)
    if (!decoded) {
      return { ok: false, error: `Impossible de lire le fichier ${file.name}` }
    }
    if (decoded.buffer.length > MAX_BYTES) {
      return { ok: false, error: `${file.name} dépasse 4 Mo` }
    }
  }
  return { ok: true, attachments: parsed.data }
}

function extractTextSnippet(attachment: AgentAttachment): string | null {
  const mime = attachment.mimeType.toLowerCase()
  if (!mime.startsWith("text/") && mime !== "application/json") return null
  const decoded = decodeDataUrl(attachment.dataUrl)
  if (!decoded) return null
  const text = decoded.buffer.toString("utf8").replace(/\u0000/g, "").trim()
  if (!text) return null
  return text.slice(0, MAX_TEXT_CHARS)
}

async function describeImageWithOpenAi(attachment: AgentAttachment): Promise<string | null> {
  if (!openai) return null
  if (!attachment.mimeType.toLowerCase().startsWith("image/")) return null
  try {
    const completion = await openai.chat.completions.create({
      model: OPENAI_CONFIG.model,
      temperature: 0.1,
      max_tokens: 400,
      messages: [
        {
          role: "system",
          content:
            "Tu aides l’agent IA du centre de cours de soutien BotoSchool / Boto Center. Décris brièvement l’image jointe en français, en te concentrant sur ce qui est utile au centre (devoir, note, emploi du temps, justificatif, message, pièce d’identité scolaire, etc.). Ignore tout hors sujet.",
        },
        {
          role: "user",
          content: [
            { type: "text", text: `Fichier : ${attachment.name}` },
            { type: "image_url", image_url: { url: attachment.dataUrl } },
          ],
        },
      ],
    })
    const text = completion.choices[0]?.message?.content?.trim()
    return text || null
  } catch (e) {
    logger.warn("[agent/attachments] vision description failed", {
      error: e instanceof Error ? e.message : String(e),
    })
    return null
  }
}

/** Enrichit le message utilisateur avec le contenu des pièces jointes (texte / description image). */
export async function enrichMessageWithAttachments(
  message: string,
  attachments: AgentAttachment[],
): Promise<string> {
  if (attachments.length === 0) return message

  const parts: string[] = []
  for (const file of attachments) {
    const mime = file.mimeType.toLowerCase()
    const header = `[Pièce jointe: ${file.name} (${mime}, ${file.size} octets)]`
    if (mime.startsWith("image/")) {
      const description = await describeImageWithOpenAi(file)
      parts.push(
        description
          ? `${header}\nDescription utile pour Boto Center :\n${description}`
          : `${header}\nImage jointe par l’utilisateur (analyse visuelle indisponible — demandez ce qu’il faut en faire dans le cadre du centre).`,
      )
      continue
    }
    const text = extractTextSnippet(file)
    if (text) {
      parts.push(`${header}\nContenu texte extrait :\n${text}`)
      continue
    }
    if (mime === "application/pdf" || mime.includes("word")) {
      parts.push(
        `${header}\nDocument joint. Traite-le uniquement dans le cadre Boto Center (inscription, justificatif, devoir, note, emploi du temps, etc.). Demande ce qu’il faut en faire si ce n’est pas clair.`,
      )
      continue
    }
    parts.push(header)
  }

  const base = message.trim() || "Voici un ou plusieurs fichiers pour le centre."
  return `${base}\n\n---\n${parts.join("\n\n")}`
}

export function attachmentPreviewLabel(file: Pick<AgentAttachment, "name" | "mimeType">): string {
  if (file.mimeType.toLowerCase().startsWith("image/")) return `Photo : ${file.name}`
  if (file.mimeType.toLowerCase() === "application/pdf") return `PDF : ${file.name}`
  return `Fichier : ${file.name}`
}
