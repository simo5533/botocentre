/**
 * Hook to fetch attestations with React Query caching
 * OPTIMIZATION: Uses React Query for automatic caching and refetching
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '@/context/AuthContext'

interface Attestation {
  id: number
  studentId: number
  createdAt: string
  status: string
  downloadUrl: string | null
}

interface AttestationsResponse {
  success: true
  data: {
    attestations: Attestation[]
    pagination: {
      page: number
      pageSize: number
      total: number
      totalPages: number
      hasMore: boolean
    }
  }
}

/**
 * Hook to fetch attestations with pagination
 */
export function useAttestations(page: number = 1, pageSize: number = 20) {
  const { student } = useAuth()

  return useQuery({
    queryKey: ['attestations', student?.id, page, pageSize],
    queryFn: async () => {
      if (!student?.id) return null

      const res = await fetch(`/api/attestations?page=${page}&pageSize=${pageSize}`, {
        credentials: 'include',
      })
      
      if (!res.ok) {
        throw new Error('Failed to fetch attestations')
      }
      
      const data = (await res.json()) as AttestationsResponse
      return data.data
    },
    enabled: !!student?.id,
    staleTime: 2 * 60 * 1000, // 2 minutes (attestations don't change often)
    gcTime: 5 * 60 * 1000, // 5 minutes
  })
}

/**
 * Hook to generate a new attestation
 */
export function useGenerateAttestation() {
  const queryClient = useQueryClient()
  const { student } = useAuth()

  return useMutation({
    mutationFn: async () => {
      if (!student?.id) throw new Error('Not authenticated')

      const res = await fetch('/api/attestations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({}),
      })

      if (!res.ok) {
        const error = await res.json()
        throw new Error(error.error || 'Failed to generate attestation')
      }

      const data = await res.json()
      return data.data.attestation
    },
    onSuccess: () => {
      // Invalidate attestations cache to refetch
      queryClient.invalidateQueries({ queryKey: ['attestations', student?.id] })
    },
  })
}

/**
 * Hook to delete an attestation
 */
export function useDeleteAttestation() {
  const queryClient = useQueryClient()
  const { student } = useAuth()

  return useMutation({
    mutationFn: async (attestationId: number) => {
      if (!student?.id) throw new Error('Not authenticated')

      const res = await fetch(`/api/attestations/${attestationId}`, {
        method: 'DELETE',
        credentials: 'include',
      })

      if (!res.ok) {
        const error = await res.json()
        throw new Error(error.error || 'Failed to delete attestation')
      }

      return attestationId
    },
    onSuccess: () => {
      // Invalidate attestations cache to refetch
      queryClient.invalidateQueries({ queryKey: ['attestations', student?.id] })
    },
  })
}
