/**
 * Chat Pro Shell Component
 * 
 * Main orchestrator for Chat Pro UI
 */

"use client"

import { memo, useState, useCallback, useEffect, useRef } from 'react'
import dynamic from 'next/dynamic'
import { cn } from '@/lib/utils'
import { ChatSidebar } from './ChatSidebar'
import { ChatHeader } from './ChatHeader'
import { MessageList } from './MessageList'
import { Composer } from './Composer'
import { QuickPrompts } from './QuickPrompts'
import { PopularTopics } from './PopularTopics'
import { VoiceOrb } from './VoiceOrb'
import { SettingsDrawer } from './SettingsDrawer'
import { MemoryIndicator } from './MemoryIndicator'
import type { ChatMessage, Conversation, VoiceState, ChatSettings } from '@/lib/chat-pro/types'
import type { ToolResult } from './ToolResultCard'
import { quickPrompts, popularTopics } from '@/lib/chat-pro/mock'
import { safeFetch } from '@/lib/chat-pro/safeFetch'
import { stripMarkdownForSpeech } from '@/lib/chat-voice-helpers'
import { listenToSpeech, stopSpeechRecognition, speakText, stopSpeechSynthesis, getBestFrenchVoice, isSpeechSynthesisSupported } from '@/lib/voice-utils'
import { PerformanceMonitor } from '@/lib/chat-pro/performance'

// Lazy load CinematicBackground
const CinematicBackgroundLazy = dynamic(
  () => import('./CinematicBackground').then((mod) => ({ default: mod.CinematicBackground })),
  { ssr: false }
)

export interface ChatProShellProps {
  isFullscreen?: boolean
  onClose?: () => void
  className?: string
}

export const ChatProShell = memo(function ChatProShell({
  onClose,
  className,
}: ChatProShellProps) {
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null)
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [input, setInput] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [isThinking, setIsThinking] = useState(false)
  const [retryingMessageId, setRetryingMessageId] = useState<string | null>(null)
  const [toolResults] = useState<Map<string, ToolResult[]>>(new Map())
  const [hasMemory] = useState(false)
  const [voiceState, setVoiceState] = useState<VoiceState>({
    isListening: false,
    isThinking: false,
    isSpeaking: false,
  })
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [settings, setSettings] = useState<ChatSettings>({
    theme: 'auto',
    effectsLevel: 'high',
    voiceAutoplay: true,
    ttsVoice: 'default',
  })
  const [voiceEnabled, setVoiceEnabled] = useState(true)
  const sendRef = useRef<((retryMessageId?: string, messageText?: string) => Promise<void>) | null>(null)

  // Create new conversation
  const handleNewConversation = useCallback(() => {
    const newId = `conv-${Date.now()}`
    const newConv: Conversation = {
      id: newId,
      title: 'Nouvelle conversation',
      createdAt: new Date(),
      updatedAt: new Date(),
      pinned: false,
      messageCount: 0,
    }
    setConversations((prev) => [newConv, ...prev])
    setActiveConversationId(newId)
    setMessages([])
  }, [])

  // Send message
  const handleSend = useCallback(async (retryMessageId?: string, messageText?: string) => {
    const messageContent = retryMessageId
      ? messages.find((m) => m.id === retryMessageId)?.content || ''
      : (messageText ?? input).trim()

    if (!messageContent || isLoading) return

    // If retrying, remove the error message
    if (retryMessageId) {
      setMessages((prev) => prev.filter((m) => m.id !== retryMessageId))
      setRetryingMessageId(retryMessageId)
    } else {
      const userMessage: ChatMessage = {
        id: `msg-${Date.now()}`,
        role: 'user',
        content: messageContent,
        timestamp: new Date(),
      }
      setMessages((prev) => [...prev, userMessage])
      setInput('')
    }

    setIsLoading(true)
    setIsThinking(true)

    try {
      const { data, error } = await safeFetch<{
        success: boolean
        data: {
          answer: string
          metadata?: {
            ragCitations?: Array<{
              index: number
              title: string
              source?: string
              category: string
            }>
          }
        }
      }>(
        '/api/chat',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ question: messageContent }),
          credentials: 'include',
        }
      )

      if (error || !data?.success) {
        throw error || new Error('Erreur lors de l\'envoi')
      }

      const responseText = data.data.answer || ''
      const citations = data.data.metadata?.ragCitations || []

      const assistantMessage: ChatMessage = {
        id: `msg-${Date.now()}-assistant`,
        role: 'assistant',
        content: responseText,
        timestamp: new Date(),
        metadata: citations.length > 0 ? {
          citations: citations.map((c, i) => ({
            id: `citation-${c.index || i}`,
            title: c.title,
            snippet: '',
            source: c.source || c.category,
          })),
        } : undefined,
      }

      setMessages((prev) => [...prev, assistantMessage])

      if (voiceEnabled && settings.voiceAutoplay && isSpeechSynthesisSupported()) {
        const plain = stripMarkdownForSpeech(responseText)
        if (plain) {
          setVoiceState((prev) => ({ ...prev, isSpeaking: true }))
          try {
            stopSpeechSynthesis()
            const voice = getBestFrenchVoice()
            await speakText(plain, {
              lang: 'fr-FR',
              rate: 0.92,
              pitch: 1,
              volume: 1,
              voice: voice || undefined,
            })
          } catch (err) {
            console.error('TTS error:', err)
          } finally {
            setVoiceState((prev) => ({ ...prev, isSpeaking: false }))
          }
        }
      }

      // Note: Tool results and memory summary would come from backend if implemented
      // For now, we handle citations from metadata.ragCitations
    } catch (error) {
      console.error('Chat error:', error)
      // Show error message
      const errorMessage: ChatMessage = {
        id: `msg-${Date.now()}-error`,
        role: 'assistant',
        content: 'Désolé, une erreur est survenue. Veuillez réessayer.',
        timestamp: new Date(),
      }
      setMessages((prev) => [...prev, errorMessage])
    } finally {
      setIsLoading(false)
      setIsThinking(false)
      setRetryingMessageId(null)
    }
  }, [input, isLoading, messages, voiceEnabled, settings.voiceAutoplay])

  sendRef.current = handleSend

  // Voice input
  const handleVoiceStart = useCallback(async () => {
    setVoiceState((prev) => ({ ...prev, isListening: true }))

    try {
      const result = await listenToSpeech('fr-FR', (interim) => {
        setInput(interim)
      })
      setInput(result.transcript)
      setVoiceState((prev) => ({ ...prev, isListening: false }))

      if (result.transcript.trim() && result.confidence > 0.5) {
        const text = result.transcript.trim()
        setInput('')
        setTimeout(() => {
          void sendRef.current?.(undefined, text)
        }, 200)
      }
    } catch (error) {
      console.error('Voice error:', error)
      setVoiceState((prev) => ({ ...prev, isListening: false }))
    }
  }, [])

  const handleVoiceStop = useCallback(() => {
    stopSpeechRecognition()
    setVoiceState((prev) => ({ ...prev, isListening: false }))
  }, [])

  const handleToggleVoice = useCallback(() => {
    setVoiceEnabled((prev) => {
      if (prev) stopSpeechSynthesis()
      return !prev
    })
  }, [])

  useEffect(() => {
    return () => {
      stopSpeechRecognition()
      stopSpeechSynthesis()
    }
  }, [])

  // Quick prompt
  const handleQuickPrompt = useCallback((prompt: typeof quickPrompts[0]) => {
    setInput(prompt.prompt)
  }, [])

  // Popular topic
  const handlePopularTopic = useCallback((topic: typeof popularTopics[0]) => {
    setInput(topic.prompt)
  }, [])

  // Performance monitoring
  useEffect(() => {
    PerformanceMonitor.mark('chat-pro-render-start')
    return () => {
      PerformanceMonitor.mark('chat-pro-render-end')
      PerformanceMonitor.measure('chat-pro-render', 'chat-pro-render-start', 'chat-pro-render-end')
    }
  }, [])

  return (
    <div
      className={cn(
        'relative flex flex-col h-full',
        'bg-gradient-to-br from-slate-50 via-blue-50/30 to-slate-50',
        'dark:from-slate-950 dark:via-blue-950/20 dark:to-slate-950',
        className
      )}
      data-testid="chat-pro-shell"
    >
      {/* Cinematic Background - Lazy loaded */}
      <CinematicBackgroundLazy />

      {/* Main Layout */}
      <div className="relative z-10 flex flex-1 min-h-0">
        {/* Sidebar */}
        <ChatSidebar
          conversations={conversations}
          activeConversationId={activeConversationId || undefined}
          onSelectConversation={setActiveConversationId}
          onNewConversation={handleNewConversation}
          onDeleteConversation={(id) => {
            setConversations((prev) => prev.filter((c) => c.id !== id))
            if (activeConversationId === id) {
              setActiveConversationId(null)
              setMessages([])
            }
          }}
        />

        {/* Main Chat Area */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Header */}
          <div className="border-b border-blue-500/20">
            <ChatHeader
              status={isThinking ? 'thinking' : 'online'}
              onClose={onClose}
              onSettings={() => setSettingsOpen(true)}
              showVoiceToggle={isSpeechSynthesisSupported()}
              voiceEnabled={voiceEnabled}
              onToggleVoice={handleToggleVoice}
            />
            {hasMemory && (
              <div className="px-4 pb-2">
                <MemoryIndicator hasMemory={hasMemory} />
              </div>
            )}
          </div>

          {/* Messages */}
          <MessageList
            messages={messages}
            isThinking={isThinking}
            toolResults={toolResults}
            onCopy={(id) => {
              const msg = messages.find((m) => m.id === id)
              if (msg) {
                navigator.clipboard.writeText(msg.content)
              }
            }}
            onRetry={handleSend}
            retryingMessageId={retryingMessageId}
          />

          {/* Empty State with Prompts */}
          {messages.length === 0 && !isThinking && (
            <div className="flex-1 flex flex-col items-center justify-center p-8 space-y-6">
              <VoiceOrb state={voiceState} size="lg" />
              <div className="w-full max-w-2xl space-y-4">
                <QuickPrompts prompts={quickPrompts} onSelect={handleQuickPrompt} />
                <div>
                  <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-3">
                    Sujets populaires
                  </h3>
                  <PopularTopics topics={popularTopics} onSelect={handlePopularTopic} />
                </div>
              </div>
            </div>
          )}

          {/* Composer */}
          <div className="p-4 border-t border-blue-500/20 bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl">
            <Composer
              value={input}
              onChange={setInput}
              onSubmit={handleSend}
              onVoiceStart={handleVoiceStart}
              onVoiceStop={handleVoiceStop}
              isVoiceActive={voiceState.isListening}
              isDisabled={isLoading}
            />
          </div>
        </div>
      </div>

      {/* Settings Drawer */}
      <SettingsDrawer
        open={settingsOpen}
        onOpenChange={setSettingsOpen}
        settings={settings}
        onSettingsChange={setSettings}
      />
    </div>
  )
})

