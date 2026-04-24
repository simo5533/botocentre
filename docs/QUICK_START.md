# Quick Start Guide - Production Upgrade

## 🚀 Démarrage Rapide

### 1. Installation des Dépendances

```bash
npm install
npm run prisma:generate
```

### 2. Configuration de l'Environnement

Copiez `.env.example` vers `.env` et configurez:

```env
# Database
DATABASE_URL="postgresql://user:password@localhost:5432/student_portal"

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=

# OpenAI (optionnel)
OPENAI_API_KEY=your-key-here

# Metrics (optionnel)
METRICS_TOKEN=your-secure-token
```

### 3. Base de Données

```bash
# Démarrer PostgreSQL et Redis
docker-compose up -d postgres redis

# Appliquer les migrations
npm run prisma:migrate

# Seed la base de données
npm run prisma:seed
```

### 4. Développement

```bash
# Démarrer le serveur de développement
npm run dev

# Vérifier que tout fonctionne
curl http://localhost:3000/api/health
```

### 5. Tests

```bash
# Tests unitaires avec coverage
npm test -- --coverage

# Tests E2E
npm run test:e2e

# Vérification TypeScript
npm run typecheck

# Linting
npm run lint
```

### 6. Build Production

```bash
npm run build
npm start
```

## 📊 Observabilité (Optionnel)

### Démarrer Prometheus et Grafana

```bash
docker-compose --profile monitoring up -d
```

- Prometheus: http://localhost:9090
- Grafana: http://localhost:3001 (admin/admin)
- Metrics: http://localhost:3000/api/metrics

### Importer Dashboard Grafana

1. Accéder à Grafana
2. Configuration → Data Sources → Ajouter Prometheus
3. Dashboards → Import → Uploader `ops/grafana/dashboards/student-portal.json`

## 🔒 Sécurité

### Vérifier la Configuration

```bash
# Audit de sécurité
npm audit

# Vérifier Dependabot
# GitHub → Security → Dependabot

# Vérifier CodeQL
# GitHub → Security → Code scanning
```

## 🗄️ Backup Base de Données

```bash
# Backup manuel
docker-compose exec postgres pg_dump -U postgres student_portal > backup_$(date +%Y%m%d_%H%M%S).sql

# Restore
docker-compose exec -T postgres psql -U postgres student_portal < backup.sql
```

## 🧪 Exécuter les Tests

```bash
# Tous les tests
npm test

# Tests avec coverage
npm test -- --coverage

# Tests E2E
npm run test:e2e

# Tests E2E avec UI
npm run test:e2e:ui
```

## 📝 Vérifications de Qualité

```bash
# Type checking
npm run typecheck

# Linting
npm run lint
npm run lint:fix

# Formatage
npm run format:check
npm run format

# Build
npm run build
```

## 🐛 Dépannage

### Erreur Prisma

```bash
# Régénérer le client Prisma
npm run prisma:generate

# Réappliquer les migrations
npm run prisma:migrate
```

### Erreur Redis

```bash
# Vérifier que Redis est démarré
docker-compose ps redis

# Redémarrer Redis
docker-compose restart redis
```

### Erreur de Build

```bash
# Nettoyer et reconstruire
rm -rf .next node_modules
npm install
npm run build
```

## 📚 Documentation

- Architecture: `docs/ARCHITECTURE.md`
- Operations: `docs/OPS.md`
- Observabilité: `docs/OBSERVABILITY.md`
- CI/CD: `docs/CICD_QUALITY_GATES.md`
- Résumé complet: `docs/RESUME_FINAL.md`

## ✅ Checklist Avant Production

- [ ] Variables d'environnement configurées
- [ ] Base de données migrée et seedée
- [ ] Tests passent avec coverage >= 85%
- [ ] Build production réussi
- [ ] Redis configuré et accessible
- [ ] Prometheus/Grafana configurés (optionnel)
- [ ] Backup automatique configuré
- [ ] Security scanning configuré
- [ ] Documentation à jour

## 🎯 Prochaines Étapes

1. **Review du code**: Passer en revue les changements
2. **Tests**: S'assurer que tous les tests passent
3. **Configuration**: Configurer les variables d'environnement
4. **Monitoring**: Configurer Prometheus/Grafana si nécessaire
5. **Backup**: Configurer les backups automatiques
6. **Déploiement**: Déployer en staging puis production

---

Pour plus de détails, consultez `docs/RESUME_FINAL.md` ou `docs/UPGRADE_COMPLETE.md`.

