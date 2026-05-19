import type { CalendarEvent } from '@prisma/client'

export type CalendarEventDto = {
  id: number
  title: string
  date: string
  type: string
  category: string
  description: string | null
  imageUrl: string | null
  price: string | null
  location: string | null
  meetingPoint: string | null
  details: string | null
  sortOrder: number
  createdAt: Date
  updatedAt: Date
}

export function formatCalendarEvent(event: CalendarEvent): CalendarEventDto {
  return {
    id: event.id,
    title: event.title,
    date: event.date,
    type: event.type,
    category: event.category,
    description: event.description,
    imageUrl: event.imageUrl,
    price: event.price != null ? event.price.toString() : null,
    location: event.location,
    meetingPoint: event.meetingPoint,
    details: event.details,
    sortOrder: event.sortOrder,
    createdAt: event.createdAt,
    updatedAt: event.updatedAt,
  }
}

export function formatPriceLabel(price: string | null | undefined): string | null {
  if (price == null || price === '') return null
  const n = Number.parseFloat(price)
  if (!Number.isFinite(n)) return null
  return `${n.toFixed(n % 1 === 0 ? 0 : 2)} DH`
}
