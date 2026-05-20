import { successResponse, errorResponse } from '@/lib/api-response'
import { getSocialLinks } from '@/lib/social-links/get-social-links'

export async function GET() {
  try {
    const links = await getSocialLinks()
    return successResponse(links)
  } catch {
    return errorResponse('Impossible de charger les liens', 500)
  }
}
