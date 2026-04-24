/**
 * Admin API Client
 * 
 * Typed fetch wrapper for admin API routes
 */

type ApiResponse<T> = {
  success: true
  data: T
  timestamp: string
} | {
  success: false
  error: string
  code?: string
  timestamp: string
}

export async function adminFetch<T>(
  endpoint: string,
  options?: RequestInit
): Promise<ApiResponse<T>> {
  const response = await fetch(`/api/admin${endpoint}`, {
    ...options,
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...options?.headers,
    },
  })

  const data = await response.json().catch(() => null)

  if (!response.ok || !data?.success) {
    return {
      success: false,
      error: data?.error || 'Erreur serveur',
      code: data?.code,
      timestamp: data?.timestamp || new Date().toISOString(),
    }
  }

  return data as ApiResponse<T>
}

export async function adminGet<T>(endpoint: string): Promise<ApiResponse<T>> {
  return adminFetch<T>(endpoint, { method: 'GET' })
}

export async function adminPost<T>(
  endpoint: string,
  body?: unknown
): Promise<ApiResponse<T>> {
  return adminFetch<T>(endpoint, {
    method: 'POST',
    body: body ? JSON.stringify(body) : undefined,
  })
}

export async function adminPatch<T>(
  endpoint: string,
  body?: unknown
): Promise<ApiResponse<T>> {
  return adminFetch<T>(endpoint, {
    method: 'PATCH',
    body: body ? JSON.stringify(body) : undefined,
  })
}

export async function adminDelete<T>(
  endpoint: string
): Promise<ApiResponse<T>> {
  return adminFetch<T>(endpoint, { method: 'DELETE' })
}

