import { Prisma } from '@prisma/client'
import { z } from 'zod'
import { parseOptionalLostFoundImage } from '@/lib/lost-found/parse-image'

export const excursionFieldsSchema = z.object({
  imageUrl: z.unknown().optional(),
  price: z.union([z.number().finite().min(0).max(999_999.99), z.null()]).optional(),
  location: z.string().max(500).nullable().optional(),
  meetingPoint: z.string().max(500).nullable().optional(),
  details: z.string().max(8000).nullable().optional(),
})

export type ExcursionFieldsInput = z.infer<typeof excursionFieldsSchema>

export function parseExcursionFields(body: unknown):
  | { ok: true; data: ExcursionDbFields }
  | { ok: false; error: string } {
  const parsed = excursionFieldsSchema.safeParse(body)
  if (!parsed.success) {
    const msg = parsed.error.errors.map((e) => e.message).join('; ')
    return { ok: false, error: msg }
  }
  const d = parsed.data
  const hasImage = d.imageUrl !== undefined
  let imageUrl: string | null | undefined = undefined
  if (hasImage) {
    const img = parseOptionalLostFoundImage(d.imageUrl)
    if ('error' in img) return { ok: false, error: img.error }
    imageUrl = img.imageUrl
  }

  return {
    ok: true,
    data: {
      ...(hasImage ? { imageUrl: imageUrl ?? null } : {}),
      ...(d.price !== undefined
        ? {
            price:
              d.price === null ? null : new Prisma.Decimal(d.price.toFixed(2)),
          }
        : {}),
      ...(d.location !== undefined ? { location: d.location?.trim() || null } : {}),
      ...(d.meetingPoint !== undefined
        ? { meetingPoint: d.meetingPoint?.trim() || null }
        : {}),
      ...(d.details !== undefined ? { details: d.details?.trim() || null } : {}),
    },
  }
}

export type ExcursionDbFields = {
  imageUrl?: string | null
  price?: Prisma.Decimal | null
  location?: string | null
  meetingPoint?: string | null
  details?: string | null
}
