import { z } from "zod"

export const galleryPhotoInputSchema = z.object({
  imageDataUrl: z.string().min(1, "Photo requise"),
  caption: z.string().max(500).optional(),
})

export const createGalleryAlbumSchema = z.object({
  title: z.string().min(1, "Titre requis").max(200),
  description: z.string().max(5000).optional(),
  status: z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]).optional(),
  targetAllClasses: z.boolean().optional(),
  classIds: z.array(z.number().int().positive()).optional(),
  visibilityStudents: z.boolean().optional(),
  visibilityParents: z.boolean().optional(),
  eventDate: z.string().optional().nullable(),
  photos: z.array(galleryPhotoInputSchema).min(1, "Ajoutez au moins une photo"),
})

export const updateGalleryAlbumSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  description: z.string().max(5000).optional().nullable(),
  status: z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]).optional(),
  targetAllClasses: z.boolean().optional(),
  classIds: z.array(z.number().int().positive()).optional(),
  visibilityStudents: z.boolean().optional(),
  visibilityParents: z.boolean().optional(),
  eventDate: z.string().optional().nullable(),
  addPhotos: z.array(galleryPhotoInputSchema).optional(),
})

export type CreateGalleryAlbumInput = z.infer<typeof createGalleryAlbumSchema>
export type UpdateGalleryAlbumInput = z.infer<typeof updateGalleryAlbumSchema>
