import { useQuery } from '@tanstack/react-query'

interface Student {
  id: number
  firstName: string
  lastName: string
  email: string
  filiere: string
  annee: string
}

interface StudentResponse {
  success: true
  data: {
    student: Student
  }
}

/**
 * Hook to fetch current student data with React Query caching
 */
export function useStudent() {
  return useQuery({
    queryKey: ['student', 'me'],
    queryFn: async () => {
      const res = await fetch('/api/auth/me')
      if (!res.ok) {
        throw new Error('Failed to fetch student data')
      }
      const data = (await res.json()) as StudentResponse
      return data.data.student
    },
    staleTime: 10 * 60 * 1000, // 10 minutes (student data rarely changes)
    gcTime: 30 * 60 * 1000, // 30 minutes
    retry: 1,
  })
}

