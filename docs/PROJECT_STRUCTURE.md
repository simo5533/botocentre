# 📁 Structure du Projet

Documentation de la structure complète du projet **Assistant Scolarité**.

## 📂 Vue d'ensemble

```
student-portal-app/
├── app/                      # Next.js App Router
├── components/               # Composants React
├── context/                  # Contextes React
├── lib/                      # Utilitaires et logique métier
├── prisma/                   # Prisma ORM
├── public/                   # Fichiers statiques
├── scripts/                  # Scripts utilitaires
├── docs/                     # Documentation
├── hooks/                    # React hooks personnalisés
└── styles/                   # Styles globaux
```

## 📁 Détails par dossier

### `/app` - Next.js App Router

Structure des routes et pages de l'application.

#### Routes publiques
- `/` - Redirection automatique
- `/login` - Connexion étudiant
- `/admin/login` - Connexion administrateur
- `/verify/attestation/[id]` - Vérification d'attestation

#### Routes étudiant (protégées)
- `/dashboard` - Tableau de bord principal
- `/assistant` - Assistant vocal avec robot 3D
- `/settings` - Paramètres utilisateur

#### Routes administrateur (protégées)
- `/admin/dashboard` - Tableau de bord admin
- `/admin/students` - Gestion des étudiants
- `/admin/attestations` - Gestion des attestations
- `/admin/messages` - Gestion des messages
- `/admin/kb` - Base de connaissances
- `/admin/audit-logs` - Logs d'audit
- `/admin/settings` - Paramètres système

#### API Routes (`/app/api`)
- `/api/auth/*` - Authentification
- `/api/admin/auth/*` - Authentification admin
- `/api/chat` - Chat avec l'assistant IA
- `/api/tts` - Text-to-Speech
- `/api/attestations/*` - Gestion des attestations
- `/api/admin/*` - Routes administrateur
- `/api/health` - Health check
- `/api/metrics` - Métriques Prometheus

### `/components` - Composants React

**Structure organisée par feature avec exports centralisés via `index.ts`**

#### `/components/ui`
Composants UI de base (shadcn/ui) : Button, Card, Input, Dialog, etc.

#### `/components/dashboard`
Composants du tableau de bord :
- `hero-card.tsx` - Carte de bienvenue
- `stats-row.tsx` - Ligne de statistiques
- `attestation-panel.tsx` - Panneau d'attestations
- `AttestationsSection.tsx` - Section attestations
- `DocumentsSection.tsx` - Section documents
- `InscriptionsSection.tsx` - Section inscriptions
- `CalendarSection.tsx` - Section calendrier
- `SupportSection.tsx` - Section support
- `index.ts` - Exports centralisés

#### `/components/chat-core`
Composants de chat principaux :
- `ChatAssistant.tsx` - Assistant de chat principal
- `ChatMessageItem.tsx` - Item de message
- `index.ts` - Exports centralisés

#### `/components/assistant`
Composants de l'assistant conversationnel avancé :
- `ChatBubble.tsx` - Bulle de chat
- `PremiumAssistant.tsx` - Assistant premium
- `RobotAssistant.tsx` - Assistant avec robot
- `VoiceOrb.tsx` - Orbe vocal animé
- `/chat/` - Composants de chat (Composer, MessageList)
- `/layout/` - Layout de l'assistant
- `index.ts` - Exports centralisés

#### `/components/assistant-voice`
Composants de l'assistant vocal :
- `MicButton.tsx` - Bouton micro
- `MicPermissionModal.tsx` - Modal de permission micro
- `RobotAvatar.tsx` - Avatar robot
- `RobotOrb.tsx` - Orbe robot

#### `/components/chat-pro`
Composants du chat professionnel :
- `ChatProShell.tsx` - Shell principal
- `Composer.tsx` - Zone de saisie
- `MessageList.tsx` - Liste des messages
- `MessageBubble.tsx` - Bulle de message
- `StreamingText.tsx` - Texte en streaming
- `ThinkingIndicator.tsx` - Indicateur de réflexion

#### `/components/admin-ui`
Composants spécifiques au panneau admin :
- `EmptyState.tsx` - État vide
- `GlassCard.tsx` - Carte avec effet glass
- `PageHeader.tsx` - En-tête de page
- `StatCard.tsx` - Carte de statistique
- `index.ts` - Exports centralisés

#### `/components/dashboard-v2`
Composants du dashboard V2 :
- `DashboardV2.tsx` - Dashboard principal
- `DashboardShell.tsx` - Shell du dashboard
- `KpiCard.tsx` - Carte KPI
- `ActivityFeed.tsx` - Flux d'activité
- `QuickActions.tsx` - Actions rapides

#### `/components/effects`
Effets visuels :
- `AnimatedBackground.tsx` - Arrière-plan animé
- `HolographicCard.tsx` - Carte holographique
- `PageTransition.tsx` - Transition de page
- `ScrollReveal.tsx` - Révélation au scroll

#### Composants racine
- `ErrorBoundary.tsx` - Gestion des erreurs
- `ProtectedRoute.tsx` - Route protégée
- `navbar.tsx` - Barre de navigation
- `sidebar.tsx` - Barre latérale
- `index.ts` - Exports centralisés (tous les composants)

### `/lib` - Utilitaires et logique métier

#### `/lib/admin`
Utilitaires administrateur :
- `api.ts` - Helpers API admin
- `auth-constants.ts` - Constantes d'authentification
- `rbac.ts` - Contrôle d'accès basé sur les rôles
- `session.ts` - Gestion de session
- `token.ts` - Gestion des tokens

#### `/lib/api`
Helpers API :
- `api-middleware.ts` - Middleware API
- `csrf-middleware.ts` - Protection CSRF
- `metrics-middleware.ts` - Métriques
- `request-helpers.ts` - Helpers de requête

#### `/lib/voice`
Logique assistant vocal :
- `tts.ts` - Text-to-Speech
- `stt.ts` - Speech-to-Text
- `stateMachine.ts` - Machine d'états
- `text-utils.ts` - Utilitaires texte
- `tts-controls.ts` - Contrôles TTS

#### `/lib/rag`
RAG (Retrieval Augmented Generation) :
- `chunking.ts` - Découpage de texte
- `embeddings.ts` - Génération d'embeddings
- `ingestion.ts` - Ingestion de documents
- `retrieval.ts` - Récupération de contexte

#### Fichiers racine
- `db.ts` - Instance Prisma
- `env.ts` - Validation des variables d'environnement
- `types.ts` - Types TypeScript
- `utils.ts` - Utilitaires généraux
- `auth.ts` - Authentification
- `logger.ts` - Logging
- `rate-limit.ts` - Rate limiting

### `/prisma` - Prisma ORM

- `schema.prisma` - Schéma de base de données
- `seed.ts` - Script de seed
- `migrations/` - Migrations de base de données
- `dev.db` - Base de données SQLite (dev)

### `/public` - Fichiers statiques

- `/models/` - Modèles 3D (robot.glb)
- `emsi-logo.png` - Logo EMSI
- `/attestations/` - Attestations générées

### `/scripts` - Scripts utilitaires

- `create-admin.ts` - Créer un compte admin
- `organize-project.ps1` - Organiser la structure du projet
- `db-check.ts` - Vérifier la base de données
- `reset-rate-limit.ts` - Réinitialiser les rate limits
- `generate-openapi.ts` - Générer la documentation OpenAPI

### `/docs` - Documentation

#### `/docs/archive`
Fichiers archivés (historique) :
- `/admin` - Documentation admin
- `/chat` - Documentation chat
- `/dashboard` - Documentation dashboard
- `/fixes` - Documentation des correctifs
- `/guides` - Guides archivés
- `/phases` - Documentation des phases
- `/reports` - Rapports archivés
- `/misc` - Divers

#### Documentation principale
- `ARCHITECTURE.md` - Architecture du projet
- `INSTALLATION.md` - Guide d'installation
- `SECURITY.md` - Sécurité
- `ASSISTANT_VOICE.md` - Guide assistant vocal
- `ASSISTANT_DESIGN.md` - Design system
- `PROJECT_STRUCTURE.md` - Ce fichier

### `/hooks` - React hooks personnalisés

- `useAttestations.ts` - Hook pour les attestations
- `useChatHistory.ts` - Hook pour l'historique de chat
- `useStudent.ts` - Hook pour les données étudiant
- `usePreferences.ts` - Hook pour les préférences
- `useClickToTalk.ts` - Hook pour le click-to-talk

### `/styles` - Styles globaux

- `assistant-voice.css` - Styles assistant vocal

## 🔄 Conventions de nommage

### Fichiers
- **Composants** : PascalCase (`HeroCard.tsx`)
- **Hooks** : camelCase avec préfixe `use` (`useStudent.ts`)
- **Utilitaires** : camelCase (`text-utils.ts`)
- **Types** : PascalCase (`types.ts`)

### Dossiers
- **Routes** : kebab-case (`/admin/students`)
- **Composants** : kebab-case (`/components/admin-ui`)
- **API Routes** : kebab-case (`/api/auth/login`)

## 📝 Notes importantes

- Les fichiers avec majuscules (`HeroCard.tsx`) sont les versions actives
- Les fichiers avec minuscules (`hero-card.tsx`) sont des versions alternatives/anciennes
- Les fichiers dans `/docs/archive` sont archivés et ne sont plus maintenus
- Les composants UI dans `/components/ui` sont générés par shadcn/ui

## 🚀 Prochaines améliorations

- [ ] Organiser les composants par feature plutôt que par type
- [ ] Créer des index.ts pour faciliter les imports
- [ ] Documenter les props de chaque composant
- [ ] Ajouter des tests unitaires pour les composants critiques

