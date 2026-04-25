/**
 * Components - Main Export
 * Centralized exports for all components
 */

// Core components
export { ErrorBoundary } from "./ErrorBoundary"
export { ProtectedRoute } from "./ProtectedRoute"
export { Navbar } from "./navbar"
export { Sidebar } from "./sidebar"
export { SidebarMobile } from "./SidebarMobile"
export { ThemeProvider } from "./theme-provider"

// Dashboard components
export * from "./dashboard"

// Chat components
export * from "./chat-core"

// Admin components
export { PageHeader, StatCard, EmptyState } from "./admin-ui"
export { GlassCard as AdminGlassCard, PageTransition as AdminPageTransition } from "./admin-ui"

// Assistant components
export { Surface, ChatBubble, QuickSuggestions, WaveformRing, ModeToggle, PremiumAssistant, RobotAssistant } from "./assistant"
export { GlassCard as AssistantGlassCard, VoiceOrb as AssistantVoiceOrb, RobotAvatar as AssistantRobotAvatar } from "./assistant"

// Assistant voice components
export { MicButton, MicPermissionModal } from "./assistant-voice"
export { RobotAvatar as VoiceRobotAvatar, RobotOrb } from "./assistant-voice"

// Chat Pro components
export { ChatProShell, ChatHeader, ChatSidebar, Composer, MessageList, MessageBubble, MessageCard, QuickPrompts, PopularTopics, SettingsDrawer, MemoryIndicator, SourcesPanel, StreamingText, ThinkingIndicator, ToolResultCard, RetryButton, CinematicBackground } from "./chat-pro"
export { VoiceOrb as ChatProVoiceOrb } from "./chat-pro"

// Dashboard V2 components
export * from "./dashboard-v2"

// Effects
export { AnimatedBackground, EffectsProvider, HolographicCard, ScrollReveal } from "./effects"
export { PageTransition as EffectsPageTransition } from "./effects"

