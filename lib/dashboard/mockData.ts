/**
 * Mock Data for Dashboard V2
 * 
 * Safe fallback data when real data is not available
 */

export interface KpiData {
  label: string
  value: string | number
  change?: number
  icon: string
  trend?: 'up' | 'down' | 'neutral'
}

export interface ActivityItem {
  id: string
  type: 'attestation' | 'chat' | 'document' | 'calendar'
  title: string
  description: string
  timestamp: Date
  icon: string
}

export interface QuickAction {
  id: string
  label: string
  icon: string
  href: string
  description: string
}

/**
 * Mock KPI data
 */
export const mockKpis: KpiData[] = [
  {
    label: 'Attestations en attente',
    value: 0,
    change: 0,
    icon: '📄',
    trend: 'neutral',
  },
  {
    label: 'Messages',
    value: 0,
    change: 0,
    icon: '💬',
    trend: 'neutral',
  },
  {
    label: 'Événements à venir',
    value: 0,
    change: 0,
    icon: '📅',
    trend: 'neutral',
  },
  {
    label: 'Documents',
    value: 0,
    change: 0,
    icon: '📁',
    trend: 'neutral',
  },
]

/**
 * Mock activity feed
 */
export const mockActivities: ActivityItem[] = []

/**
 * Quick actions
 */
export const quickActions: QuickAction[] = [
  {
    id: 'create-attestation',
    label: 'Créer une attestation',
    icon: '📄',
    href: '/dashboard?section=attestations',
    description: 'Générer une nouvelle attestation de scolarité',
  },
  {
    id: 'open-chat',
    label: 'Assistant IA',
    icon: '💬',
    href: '/dashboard?section=chat',
    description: 'Poser une question à l\'assistant',
  },
  {
    id: 'view-documents',
    label: 'Mes documents',
    icon: '📁',
    href: '/dashboard?section=documents',
    description: 'Consulter tous vos documents',
  },
  {
    id: 'calendar',
    label: 'Calendrier',
    icon: '📅',
    href: '/dashboard?section=calendar',
    description: 'Voir les événements et dates importantes',
  },
  {
    id: 'support',
    label: 'Support',
    icon: '🆘',
    href: '/dashboard?section=support',
    description: 'Obtenir de l\'aide et contacter le support',
  },
]

