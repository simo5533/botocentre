/**
 * Chat Pro Mock Data
 * 
 * Safe fallback data for Chat Pro UI
 */

import type { Conversation, QuickPrompt } from './types'

export const mockConversations: Conversation[] = []

export const quickPrompts: QuickPrompt[] = [
  {
    id: 'attestation',
    label: 'Demander une attestation',
    prompt: 'Je souhaite demander une attestation de scolarité',
    icon: '📄',
    category: 'documents',
  },
  {
    id: 'exam-dates',
    label: 'Dates d\'examens',
    prompt: 'Quelles sont les dates des examens pour cette année ?',
    icon: '📅',
    category: 'calendar',
  },
  {
    id: 'regulations',
    label: 'Règlement / Absences',
    prompt: 'Quel est le règlement concernant les absences ?',
    icon: '📋',
    category: 'info',
  },
  {
    id: 'support',
    label: 'Contacter support',
    prompt: 'J\'ai besoin d\'aide, comment puis-je contacter le support ?',
    icon: '🆘',
    category: 'support',
  },
]

export const popularTopics = [
  {
    id: 'attestations',
    title: 'Attestations',
    description: 'Générer et télécharger vos attestations',
    icon: '📄',
    prompt: 'Comment obtenir une attestation de scolarité ?',
  },
  {
    id: 'calendar',
    title: 'Calendrier',
    description: 'Dates importantes et événements',
    icon: '📅',
    prompt: 'Quels sont les événements à venir ?',
  },
  {
    id: 'documents',
    title: 'Documents',
    description: 'Accéder à vos documents',
    icon: '📁',
    prompt: 'Où puis-je trouver mes documents ?',
  },
  {
    id: 'faq',
    title: 'FAQ',
    description: 'Questions fréquemment posées',
    icon: '❓',
    prompt: 'Quelles sont les questions fréquentes ?',
  },
]

