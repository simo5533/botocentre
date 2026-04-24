# Assistant Scolarité

**Assistant Scolarité** – portail étudiant avec assistant intelligent (Phase 2: base de données réelle, API Next.js, interface luxe).

## Description

Application web fullstack développée avec Next.js (App Router) permettant aux étudiants de :
- Se connecter avec authentification sécurisée (email + mot de passe hashé)
- Consulter et générer des attestations de scolarité
- Interagir avec un assistant conversationnel pour leurs questions administratives
- Accéder à leurs documents dans un tableau de bord moderne

## Architecture

- **Frontend**: Next.js 16 (App Router) + React 19 + TypeScript
- **Backend**: API Routes Next.js
- **Base de données**: Prisma ORM + SQLite
- **Authentification**: bcryptjs pour le hashage des mots de passe
- **IA**: OpenAI API (GPT-4o-mini) pour l'assistant conversationnel
- **UI**: Tailwind CSS + Framer Motion + Radix UI

### Structure des API Routes

- `/api/auth/login` - Authentification (POST)
- `/api/auth/me` - Récupération du profil utilisateur (GET)
- `/api/auth/logout` - Déconnexion (POST)
- `/api/chat` - Chat avec l'assistant (GET pour l'historique, POST pour envoyer un message)
- `/api/attestations` - Gestion des attestations (GET pour la liste, POST pour créer)

### Frontend

- `/login` - Page de connexion avec design luxe (gradient, glassmorphism)
- `/dashboard` - Tableau de bord avec :
  - Sidebar de navigation
  - Carte de bienvenue personnalisée
  - Assistant conversationnel
  - Panneau de gestion des attestations

### Base de données

Modèles Prisma :
- `Student` - Informations des étudiants (avec mot de passe hashé)
- `AttestationRequest` - Demandes d'attestations
- `ChatMessage` - Messages de conversation avec l'assistant

## Installation et Configuration

### Prérequis

- Node.js 18+ et npm/pnpm
- TypeScript

### Étapes d'installation

1. **Installer les dépendances**

   ```bash
   npm install
   ```

2. **Configurer la base de données et l'API OpenAI**

   Créer un fichier `.env` à la racine du projet :

   ```env
   DATABASE_URL="file:./dev.db"
   OPENAI_API_KEY=your_api_key_here
   ```

   **Note** : Pour obtenir une clé API OpenAI :
   - Créez un compte sur [platform.openai.com](https://platform.openai.com)
   - Allez dans "API keys" et créez une nouvelle clé
   - Copiez la clé dans votre fichier `.env`
   
   **Important** : Si `OPENAI_API_KEY` n'est pas définie, l'assistant utilisera un **fallback local intelligent** basé sur une base de connaissances (FAQ). Voir la section "Assistant IA – Modes de fonctionnement" ci-dessous.

3. **Initialiser la base de données**

   ```bash
   npx prisma migrate dev --name init
   ```

4. **Générer le client Prisma**

   ```bash
   npx prisma generate
   ```

5. **Remplir la base de données avec des données de test**

   ```bash
   npx prisma db seed
   ```

   Ou directement :

   ```bash
   npm run prisma:seed
   ```

6. **Lancer le serveur de développement**

   ```bash
   npm run dev
   ```

   L'application sera accessible sur [http://localhost:3000](http://localhost:3000)

## Développement local

### Problème `.next\dev\lock`

Si vous rencontrez l'erreur `Unable to acquire lock at .next\dev\lock, is another instance of next dev running?`, cela signifie qu'une instance précédente du serveur de développement est encore en cours d'exécution.

**Solution :**

1. **Arrêter tous les processus `next dev` :**
   - Dans tous les terminaux où vous avez lancé `npm run dev`, appuyez sur `Ctrl+C` pour arrêter le serveur
   - Vérifiez qu'aucun processus Node.js n'utilise le port 3000

2. **Si l'erreur persiste :**
   - Supprimez le dossier `.next` à la racine du projet :
     ```bash
     # Sur Windows (PowerShell)
     Remove-Item -Recurse -Force .next
     
     # Sur Linux/Mac
     rm -rf .next
     ```

3. **Relancer le serveur :**
   ```bash
   npm run dev
   ```

**Note :** Ce problème est lié à l'environnement de développement (processus non arrêté proprement), pas à un bug dans le code. C'est un comportement normal de Next.js qui verrouille le dossier `.next` pendant l'exécution.

### Compte de démonstration

Après avoir exécuté le seed, vous pouvez vous connecter avec :

- **Email**: `basma@ecole.ma`
- **Mot de passe**: `password123`

## Scripts disponibles

- `npm run dev` - Lancer le serveur de développement
- `npm run build` - Construire l'application pour la production
- `npm run start` - Lancer l'application en mode production
- `npm run lint` - Vérifier le code avec ESLint
- `npm run prisma:generate` - Générer le client Prisma
- `npm run prisma:migrate` - Créer une nouvelle migration
- `npm run prisma:studio` - Ouvrir Prisma Studio (interface graphique pour la DB)
- `npm run prisma:seed` - Remplir la base de données avec des données de test

## Notes de développement

### Authentification

L'authentification utilise bcryptjs pour hasher les mots de passe. La session est gérée côté client via `localStorage` (clé: `assistant-scolarite-student`). Dans un environnement de production, il serait recommandé d'utiliser des cookies HTTP-only ou des tokens JWT.

### Assistant conversationnel

L'endpoint `/api/chat` peut fonctionner en deux modes selon la configuration :

#### Assistant IA – Modes de fonctionnement

**Mode 1 : Fallback local (sans clé OpenAI)**

- L'assistant répond à partir d'une **base de connaissances interne** (FAQ scolarité)
- Réponses génériques mais **utiles et structurées** pour :
  - Inscriptions et réinscriptions
  - Attestations de scolarité
  - Justificatifs d'absence
  - Notes, relevés, contestation de notes
  - Calendrier académique
  - PFE / Stages
  - Demandes fréquentes des étudiants
  - Demandes fréquentes des enseignants (saisie des notes, groupes, jury, etc.)
- Le système **détecte automatiquement** si l'utilisateur est un étudiant ou un enseignant
- Matching intelligent par mots-clés pour trouver la meilleure réponse
- **Aucun appel externe** : fonctionne entièrement en local

**Mode 2 : OpenAI (avec clé API)**

- Si `OPENAI_API_KEY` est défini dans `.env`, l'assistant utilise le modèle **GPT-4o-mini**
- Les réponses sont **plus riches et contextualisées**
- Le système :
  - Récupère les informations de l'étudiant (nom, filière, année) pour personnaliser les réponses
  - Utilise un prompt système spécialisé pour le service scolarité
  - Enregistre tous les messages dans la base de données pour l'historique
  - Gère les erreurs avec des fallbacks appropriés (retombe sur le fallback local en cas d'erreur OpenAI)

#### Configuration de l'IA

Exemple de `.env` :

```env
DATABASE_URL="file:./dev.db"
OPENAI_API_KEY=sk-votre-cle-api-ici
```

**Note importante** : Le message "AI features disabled (File in globalignore)" sur `.env` vient de Cursor (protection des secrets) et **n'empêche pas** l'application d'utiliser la variable d'environnement. C'est juste une indication de l'éditeur.

**Pour activer OpenAI :**
1. Ajoutez `OPENAI_API_KEY=sk-...` dans votre fichier `.env`
2. Redémarrez le serveur : `Ctrl + C` puis `npm run dev`

**Phase 3** : Pour un vrai RAG, on pourra récupérer des documents internes, construire un contexte enrichi et l'injecter dans le prompt.

### Génération d'attestations

L'endpoint `/api/attestations` crée actuellement des enregistrements dans la base de données. **Phase 3** intégrera un backend Python FastAPI pour générer les PDFs réels avec ReportLab ou une bibliothèque similaire.

## Structure du projet

```
student-portal-app/
├── app/                    # Next.js App Router
│   ├── api/               # API Routes
│   ├── dashboard/         # Page tableau de bord
│   └── login/             # Page de connexion
├── components/            # Composants React
│   ├── ChatAssistant.tsx
│   ├── AttestationPanel.tsx
│   └── ui/                # Composants UI (Radix UI)
├── context/               # Contextes React
│   └── AuthContext.tsx
├── lib/                   # Utilitaires
│   ├── db.ts             # Instance Prisma
│   └── types.ts          # Types TypeScript
├── prisma/                # Prisma
│   ├── schema.prisma     # Schéma de base de données
│   └── seed.ts           # Script de seed
└── public/                # Fichiers statiques
```

## Technologies utilisées

- **Next.js 16** - Framework React avec App Router
- **Prisma** - ORM pour la base de données
- **SQLite** - Base de données locale
- **bcryptjs** - Hashage des mots de passe
- **TypeScript** - Typage statique
- **Tailwind CSS** - Framework CSS
- **Framer Motion** - Animations
- **Radix UI** - Composants UI accessibles

## Prochaines étapes (Phase 3)

- [ ] Intégration d'un pipeline RAG + LLM pour l'assistant conversationnel
- [ ] Backend Python FastAPI pour la génération de PDFs
- [ ] Migration vers PostgreSQL pour la production
- [ ] Système de sessions sécurisé (JWT ou cookies HTTP-only)
- [ ] Tests unitaires et d'intégration

## Licence

Ce projet est un projet académique/démo.

