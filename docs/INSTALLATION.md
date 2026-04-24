# Guide d'Installation - Student Portal

## Prérequis

- Node.js >= 18.0.0
- npm ou yarn
- Docker et Docker Compose (pour PostgreSQL et Redis)
- Git

## Installation

### 1. Cloner le repository

```bash
git clone <repository-url>
cd student-portal-app
```

### 2. Installer les dépendances

```bash
npm install
```

### 3. Configurer les variables d'environnement

Créez un fichier `.env` à la racine du projet :

```env
# Database
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/student_portal"

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=

# JWT
JWT_SECRET="your-secret-key-min-32-chars"
JWT_REFRESH_SECRET="your-refresh-secret-key-min-32-chars"

# OpenAI (optionnel)
OPENAI_API_KEY=your-openai-api-key

# Next.js
NODE_ENV=development
NEXT_PUBLIC_APP_URL=http://localhost:3000

# Metrics (optionnel)
METRICS_TOKEN=your-secure-token-for-metrics-endpoint
```

### 4. Démarrer les services (PostgreSQL et Redis)

```bash
docker-compose up -d postgres redis
```

### 5. Générer le client Prisma

```bash
npm run prisma:generate
```

**IMPORTANT** : Cette étape est **CRITIQUE**. Le client Prisma doit être régénéré après chaque modification du schéma Prisma.

### 6. Appliquer les migrations

```bash
npm run prisma:migrate
```

### 7. Seed la base de données (optionnel)

```bash
npm run prisma:seed
```

### 8. Démarrer le serveur de développement

```bash
npm run dev
```

L'application sera accessible à http://localhost:3000

## Extensions VS Code Recommandées

Pour un développement optimal, installez ces extensions VS Code :

1. **Prisma** (Prisma.prisma)
   - Support syntax highlighting pour les fichiers `.prisma`

2. **TypeScript Vue Plugin (Volar)** ou **TypeScript and JavaScript Language Features**
   - Support TypeScript complet

3. **ESLint** (dbaeumer.vscode-eslint)
   - Linting automatique

4. **Prettier** (esbenp.prettier-vscode)
   - Formatage automatique

5. **Error Lens** (usernamehw.errorlens)
   - Affichage des erreurs inline

## Vérification de l'Installation

### Vérifier que tout fonctionne

```bash
# Vérifier TypeScript
npm run typecheck

# Vérifier le linting
npm run lint

# Vérifier la base de données
npm run db:check

# Lancer les tests
npm test

# Build de production
npm run build
```

### Commandes Utiles

```bash
# Générer le client Prisma (à faire après chaque modification de schema.prisma)
npm run prisma:generate

# Ouvrir Prisma Studio (interface graphique pour la DB)
npm run prisma:studio

# Voir les logs des services Docker
docker-compose logs -f postgres redis

# Arrêter les services Docker
docker-compose down
```

## Dépannage

### Erreur "Cannot find module 'next/server'"

**Solution** :
1. Vérifiez que `node_modules` existe
2. Réinstallez les dépendances : `npm install`
3. Redémarrez le serveur TypeScript dans VS Code (Ctrl+Shift+P → "TypeScript: Restart TS Server")

### Erreur "Property 'auditLog' does not exist on type 'PrismaClient'"

**Solution** :
1. Vérifiez que `prisma/schema.prisma` contient le modèle `AuditLog`
2. Générez le client Prisma : `npm run prisma:generate`
3. Redémarrez le serveur TypeScript

### Erreur "Cannot find name 'process'"

**Solution** :
1. Vérifiez que `@types/node` est installé : `npm list @types/node`
2. Si absent, installez-le : `npm install --save-dev @types/node`
3. Vérifiez que `tsconfig.json` contient `"types": ["node"]` dans `compilerOptions`

### Erreurs de connexion à la base de données

**Solution** :
1. Vérifiez que PostgreSQL est démarré : `docker-compose ps postgres`
2. Vérifiez la variable `DATABASE_URL` dans `.env`
3. Testez la connexion : `npm run db:check`

## Structure du Projet

```
student-portal-app/
├── app/                    # Next.js App Router
│   ├── api/               # Routes API
│   └── (routes)/          # Routes pages
├── lib/                   # Code partagé
│   ├── db.ts             # Configuration Prisma
│   ├── auth.ts           # Authentification
│   └── ...
├── prisma/                # Prisma
│   ├── schema.prisma     # Schéma de base de données
│   ├── migrations/       # Migrations
│   └── seed.ts           # Données de seed
├── components/            # Composants React
├── __tests__/            # Tests
├── scripts/              # Scripts utilitaires
└── docs/                 # Documentation
```

## Support

Pour plus d'aide, consultez :
- `docs/QUICK_START.md` - Guide de démarrage rapide
- `docs/ARCHITECTURE.md` - Architecture de l'application
- `README.md` - Documentation principale

