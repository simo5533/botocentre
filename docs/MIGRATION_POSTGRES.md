# Migration vers PostgreSQL

## Vue d'ensemble

Ce guide explique comment migrer de SQLite vers PostgreSQL pour la production.

## Prérequis

- Docker et Docker Compose installés
- Prisma CLI installé (`npm install -g prisma` ou via `npx`)

## Étape 1 : Démarrer PostgreSQL avec Docker

### 1.1 Créer un fichier `.env.local` pour Docker

```env
# PostgreSQL
POSTGRES_USER=postgres
POSTGRES_PASSWORD=your_secure_password_here
POSTGRES_DB=student_portal
POSTGRES_PORT=5432

# Redis
REDIS_PASSWORD=your_redis_password_here
REDIS_PORT=6379

# pgAdmin (optionnel)
PGADMIN_EMAIL=admin@admin.com
PGADMIN_PASSWORD=admin
PGADMIN_PORT=5050
```

### 1.2 Démarrer les services

```bash
# Démarrer PostgreSQL et Redis
docker-compose up -d

# Vérifier que les services sont en cours d'exécution
docker-compose ps

# Voir les logs
docker-compose logs -f postgres
```

### 1.3 Vérifier la connexion

```bash
# Tester la connexion PostgreSQL
docker exec -it student-portal-postgres psql -U postgres -d student_portal

# Dans psql, tester une requête
SELECT version();
\q
```

## Étape 2 : Mettre à jour le schéma Prisma

### 2.1 Modifier `prisma/schema.prisma`

Changer le provider de `sqlite` à `postgresql`:

```prisma
datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}
```

**Note**: Les enums peuvent être activés avec PostgreSQL:

```prisma
enum AttestationStatus {
  EN_COURS
  TERMINEE
  ANNULEE
}

enum MessageSender {
  USER
  ASSISTANT
}
```

### 2.2 Mettre à jour `DATABASE_URL` dans `.env`

```env
# PostgreSQL (Docker)
DATABASE_URL="postgresql://postgres:your_secure_password_here@localhost:5432/student_portal?schema=public"

# Ou pour production (exemple)
# DATABASE_URL="postgresql://user:password@host:5432/dbname?schema=public&sslmode=require"
```

## Étape 3 : Migrer les données

### 3.1 Option A : Migration propre (recommandé pour nouveau projet)

```bash
# Supprimer les migrations SQLite existantes (sauvegarder d'abord!)
# rm -rf prisma/migrations

# Créer une nouvelle migration PostgreSQL
npx prisma migrate dev --name init_postgres

# Générer le client Prisma
npx prisma generate
```

### 3.2 Option B : Migration avec données existantes

Si vous avez des données SQLite à migrer:

1. **Exporter les données SQLite**:

```bash
# Installer sqlite3 si nécessaire
npm install -g sqlite3

# Exporter en SQL
sqlite3 dev.db .dump > sqlite_dump.sql
```

2. **Adapter le dump pour PostgreSQL**:

- Remplacer `INTEGER PRIMARY KEY AUTOINCREMENT` par `SERIAL PRIMARY KEY`
- Adapter les types de données
- Supprimer les index SQLite spécifiques

3. **Importer dans PostgreSQL**:

```bash
# Créer la structure avec Prisma
npx prisma migrate dev --name init_postgres

# Importer les données (après adaptation)
psql -U postgres -d student_portal -f adapted_dump.sql
```

### 3.3 Vérifier la migration

```bash
# Ouvrir Prisma Studio
npx prisma studio

# Ou vérifier avec psql
docker exec -it student-portal-postgres psql -U postgres -d student_portal
\dt  # Lister les tables
SELECT COUNT(*) FROM "Student";  # Vérifier les données
```

## Étape 4 : Activer pgvector (optionnel, pour RAG)

Si vous prévoyez d'utiliser RAG avec embeddings vectoriels:

### 4.1 Installer l'extension pgvector

```bash
# Se connecter à PostgreSQL
docker exec -it student-portal-postgres psql -U postgres -d student_portal

# Activer l'extension
CREATE EXTENSION IF NOT EXISTS vector;
\q
```

### 4.2 Mettre à jour le schéma Prisma

```prisma
model KnowledgeChunk {
  id        Int      @id @default(autoincrement())
  content   String   @db.Text
  embedding Unsupported("vector(1536)")?  // Pour OpenAI embeddings
  // ... autres champs
}
```

## Étape 5 : Configuration Redis (pour rate limiting)

### 5.1 Mettre à jour `.env`

```env
# Redis (Docker)
REDIS_URL="redis://:your_redis_password_here@localhost:6379"

# Ou pour production
# REDIS_URL="redis://:password@host:6379"
```

### 5.2 Tester la connexion Redis

```bash
# Se connecter à Redis
docker exec -it student-portal-redis redis-cli

# Tester
PING
# Devrait répondre: PONG

# Si mot de passe requis
AUTH your_redis_password_here
PING
```

## Étape 6 : Mettre à jour le code

### 6.1 Vérifier les différences SQLite/PostgreSQL

Certaines fonctionnalités diffèrent:

- **Enums**: PostgreSQL supporte les vrais enums
- **Full-text search**: Syntaxe différente
- **Transactions**: Plus robustes avec PostgreSQL
- **Concurrent writes**: Meilleure gestion

### 6.2 Adapter les requêtes si nécessaire

```typescript
// Avant (SQLite)
const students = await prisma.student.findMany({
  where: {
    email: { contains: '@' }  // SQLite: LIKE
  }
})

// Après (PostgreSQL - même syntaxe Prisma, mais plus performant)
// Pas de changement nécessaire, Prisma gère la différence
```

## Étape 7 : Tests

### 7.1 Tests de base

```bash
# Lancer l'application
npm run dev

# Tester:
# 1. Connexion utilisateur
# 2. Création d'attestation
# 3. Chat assistant
# 4. Rate limiting (avec Redis)
```

### 7.2 Tests de performance

```bash
# Comparer les temps de réponse
# PostgreSQL devrait être plus rapide pour les requêtes complexes
```

## Étape 8 : Production

### 8.1 Variables d'environnement production

```env
# Production PostgreSQL (exemple: Supabase, Railway, etc.)
DATABASE_URL="postgresql://user:password@host:5432/dbname?schema=public&sslmode=require"

# Production Redis (exemple: Upstash, Redis Cloud, etc.)
REDIS_URL="redis://:password@host:6379"

# Sentry
NEXT_PUBLIC_SENTRY_DSN="https://..."
SENTRY_DSN="https://..."

# JWT
JWT_SECRET="your-secret-min-32-chars"
```

### 8.2 Migration en production

1. **Backup de la base de données SQLite** (si applicable)
2. **Créer la base PostgreSQL** sur votre provider
3. **Exécuter les migrations**:

```bash
# En production
npx prisma migrate deploy
npx prisma generate
```

4. **Migrer les données** (si nécessaire)
5. **Tester en staging** avant production

## Dépannage

### Problème: Connexion refusée

```bash
# Vérifier que PostgreSQL est démarré
docker-compose ps

# Vérifier les logs
docker-compose logs postgres

# Vérifier le port
netstat -an | grep 5432  # Linux/Mac
netstat -an | findstr 5432  # Windows
```

### Problème: Migration échoue

```bash
# Réinitialiser (ATTENTION: supprime les données)
npx prisma migrate reset

# Ou créer une migration manuelle
npx prisma migrate dev --create-only --name fix_migration
# Éditer le fichier de migration généré
npx prisma migrate dev
```

### Problème: Types Prisma incorrects

```bash
# Régénérer le client
npx prisma generate

# Redémarrer le serveur TypeScript
# Dans VS Code: Cmd/Ctrl + Shift + P > "TypeScript: Restart TS Server"
```

## Ressources

- [Prisma PostgreSQL Guide](https://www.prisma.io/docs/concepts/database-connectors/postgresql)
- [PostgreSQL Documentation](https://www.postgresql.org/docs/)
- [pgvector Documentation](https://github.com/pgvector/pgvector)
- [Docker Compose Documentation](https://docs.docker.com/compose/)

## Checklist de migration

- [ ] Docker et Docker Compose installés
- [ ] `.env.local` configuré pour Docker
- [ ] `docker-compose up -d` exécuté avec succès
- [ ] Connexion PostgreSQL testée
- [ ] `prisma/schema.prisma` mis à jour (provider: postgresql)
- [ ] `DATABASE_URL` mis à jour dans `.env`
- [ ] Migration Prisma exécutée (`npx prisma migrate dev`)
- [ ] Client Prisma régénéré (`npx prisma generate`)
- [ ] Données migrées (si applicable)
- [ ] Redis configuré et testé
- [ ] Application testée (login, chat, attestations)
- [ ] Performance vérifiée
- [ ] Documentation mise à jour

---

**Migration complétée !** 🎉

