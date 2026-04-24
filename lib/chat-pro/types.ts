/**
 * Chat Pro Types
 */

export interface ChatMessage {
  id: string
  role: 'user' | 'assistant' | 'system'
  content: string
  timestamp: Date
  metadata?: {
    tokens?: number
    model?: string
    tools?: string[]
    citations?: Citation[]
  }
}

export interface Citation {
  id: string
  title: string
  snippet: string
  source: string
  url?: string
}

export interface Conversation {
  id: string
  title: string
  createdAt: Date
  updatedAt: Date
  pinned: boolean
  messageCount: number
  lastMessage?: ChatMessage
}

export interface QuickPrompt {
  id: string
  label: string
  prompt: string
  icon?: string
  category?: string
}

export interface VoiceState {
  isListening: boolean
  isThinking: boolean
  isSpeaking: boolean
  transcript?: string
}

export interface ChatSettings {
  theme: 'light' | 'dark' | 'auto'
  effectsLevel: 'off' | 'low' | 'high'
  voiceAutoplay: boolean
  ttsVoice: string
}

