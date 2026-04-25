import { useQuery } from '@tanstack/react-query'

interface ChatMessage {
  id: number
  sender: 'USER' | 'ASSISTANT'
  text: string
  createdAt: string
}

interface ChatHistoryResponse {
  success: true
  data: {
    messages: ChatMessage[]
  }
  pagination?: {
    page: number
    pageSize: number
    total: number
    totalPages: number
    hasMore: boolean
  }
}

/**
 * Hook to fetch chat history with React Query caching
 */
export function useChatHistory(page: number = 1, pageSize: number = 30) {
  return useQuery({
    queryKey: ['chat-history', page, pageSize],
    queryFn: async () => {
      const res = await fetch(`/api/chat/history?page=${page}&pageSize=${pageSize}`)
      if (!res.ok) {
        throw new Error('Failed to fetch chat history')
      }
      const data = (await res.json()) as ChatHistoryResponse
      return data.data.messages
    },
    staleTime: 3 * 60 * 1000, // 3 minutes (chat history changes, but not that frequently)
    gcTime: 10 * 60 * 1000, // 10 minutes (keep in cache longer)
  })
}

