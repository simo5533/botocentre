# CI/CD Pipeline Documentation

## 📋 Vue d'ensemble

Le projet utilise **GitHub Actions** pour l'intégration et le déploiement continus (CI/CD).

## 🔄 Workflows

### 1. CI Pipeline (`.github/workflows/ci.yml`)

**Déclenchement** :
- Push sur `main` ou `develop`
- Pull Request vers `main` ou `develop`

**Jobs** :

#### Lint & Type Check
- ✅ ESLint
- ✅ Prettier (format check)
- ✅ TypeScript type checking

#### Unit Tests
- ✅ Jest avec coverage
- ✅ Upload coverage vers Codecov

#### E2E Tests
- ✅ Playwright tests
- ✅ Upload test results

#### Build
- ✅ Build Next.js
- ✅ Upload build artifacts

#### Security Audit
- ✅ npm audit
- ✅ Détection de vulnérabilités

### 2. CD Pipeline (`.github/workflows/cd.yml`)

**Déclenchement** :
- Push sur `main` (staging)
- Tags `v*` (production)
- Workflow dispatch manuel

**Environnements** :
- **Staging** : Déploiement automatique sur `main`
- **Production** : Déploiement sur tags version

**Jobs** :
- ✅ Setup Prisma
- ✅ Migrations database
- ✅ Build application
- ✅ Deploy to Vercel
- ✅ Smoke tests (production)

### 3. Dependency Review (`.github/workflows/dependency-review.yml`)

**Déclenchement** : Pull Requests

**Fonctionnalités** :
- ✅ Review automatique des dépendances
- ✅ Détection de vulnérabilités
- ✅ Fail sur vulnérabilités modérées+

### 4. Dependabot (`.github/dependabot.yml`)

**Fonctionnalités** :
- ✅ Mises à jour automatiques npm (hebdomadaire)
- ✅ Mises à jour GitHub Actions (hebdomadaire)
- ✅ Groupement des dépendances
- ✅ Pull Requests automatiques

## 🔧 Configuration

### Secrets GitHub

Configurer les secrets suivants dans GitHub Settings → Secrets :

#### Pour Vercel
- `VERCEL_TOKEN` : Token Vercel
- `VERCEL_ORG_ID` : Organisation Vercel ID
- `VERCEL_PROJECT_ID` : Projet Vercel ID

#### Pour Database
- `STAGING_DATABASE_URL` : URL base de données staging
- `PRODUCTION_DATABASE_URL` : URL base de données production

#### Pour Codecov (optionnel)
- `CODECOV_TOKEN` : Token Codecov

### Environnements GitHub

Créer les environnements suivants dans GitHub Settings → Environments :

1. **staging**
   - URL : `https://staging.example.com`
   - Protection rules (optionnel)

2. **production**
   - URL : `https://example.com`
   - Protection rules (reviews requises)
   - Deployment branches : `refs/tags/v*`

## 📊 Badges de statut

Ajouter dans `README.md` :

```markdown
![CI](https://github.com/username/student-portal-app/workflows/CI%20Pipeline/badge.svg)
![CD](https://github.com/username/student-portal-app/workflows/CD%20Pipeline/badge.svg)
![Coverage](https://codecov.io/gh/username/student-portal-app/branch/main/graph/badge.svg)
```

## 🚀 Utilisation

### Déclencher un déploiement manuel

1. Aller sur GitHub Actions
2. Sélectionner "CD Pipeline"
3. Cliquer "Run workflow"
4. Choisir l'environnement (staging/production)
5. Cliquer "Run workflow"

### Déployer en production

1. Créer un tag version :
   ```bash
   git tag -a v1.0.0 -m "Release v1.0.0"
   git push origin v1.0.0
   ```

2. Le workflow CD se déclenche automatiquement

### Vérifier le statut

- **Actions** : Voir tous les workflows
- **Pull Requests** : Voir les checks CI
- **Codecov** : Voir la couverture de code

## 🔍 Dépannage

### Build échoue

1. Vérifier les logs GitHub Actions
2. Tester localement :
   ```bash
   npm run lint
   npm run typecheck
   npm test
   npm run build
   ```

### Tests E2E échouent

1. Vérifier les logs Playwright
2. Tester localement :
   ```bash
   npm run test:e2e
   ```

### Déploiement échoue

1. Vérifier les secrets GitHub
2. Vérifier les variables d'environnement
3. Vérifier les permissions Vercel

## 📝 Templates

### Pull Request Template

Utilisé automatiquement lors de la création d'une PR.

### Issue Templates

- **Bug Report** : `.github/ISSUE_TEMPLATE/bug_report.md`
- **Feature Request** : `.github/ISSUE_TEMPLATE/feature_request.md`

## 🔐 Sécurité

- ✅ Secrets stockés dans GitHub Secrets
- ✅ Review automatique des dépendances
- ✅ Audit npm dans CI
- ✅ Protection des environnements production

## 📈 Métriques

- **Temps de build** : ~5-10 minutes
- **Temps de déploiement** : ~3-5 minutes
- **Coverage target** : >70%

---

**Pour plus d'informations** : [GitHub Actions Docs](https://docs.github.com/en/actions)

