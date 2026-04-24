# 📚 Documentation - Tests et Sécurité

## 📋 Table des matières

1. [Tests de Performance](#tests-de-performance)
2. [Tests de Sécurité](#tests-de-sécurité)
3. [Exécution des Tests](#exécution-des-tests)
4. [Couverture de Tests](#couverture-de-tests)
5. [Bonnes Pratiques](#bonnes-pratiques)

---

## 🚀 Tests de Performance

### Vue d'ensemble

Les tests de performance vérifient que l'application répond dans des délais acceptables et peut gérer une charge raisonnable.

### Fichiers de Tests

#### 1. `__tests__/performance/api-response-time.test.ts`

**Objectif** : Vérifier que les endpoints API répondent dans des délais acceptables.

**Tests inclus** :
- ✅ `/api/auth/login` : < 1 seconde
- ✅ `/api/auth/me` : < 500ms
- ✅ `/api/chat` : < 2 secondes (avec fallback)
- ✅ `/api/chat/history` : < 500ms
- ✅ `/api/attestations` : < 500ms
- ✅ `/api/health` : < 100ms

**Seuils de performance** :
- Health check : 100ms
- Requêtes simples : 500ms
- Requêtes complexes : 1-2 secondes

#### 2. `__tests__/performance/database-query-performance.test.ts`

**Objectif** : Vérifier que les requêtes base de données sont optimisées.

**Tests inclus** :
- ✅ `findUnique` par email : < 100ms
- ✅ `findMany` avec pagination : < 100ms
- ✅ Requêtes avec `orderBy` : < 100ms
- ✅ `count` : < 100ms
- ✅ Transactions complexes : < 500ms

**Optimisations vérifiées** :
- Utilisation d'indexes
- Sélection de champs spécifiques (`select`)
- Pagination efficace
- Requêtes optimisées

#### 3. `__tests__/performance/load-test.test.ts`

**Objectif** : Tester le comportement sous charge.

**Tests inclus** :
- ✅ 10 requêtes concurrentes : < 5 secondes total
- ✅ 20 requêtes séquentielles sans dégradation
- ✅ Rate limiting sous charge

**Métriques** :
- Temps moyen de réponse
- Temps maximum de réponse
- Taux de succès sous charge

---

## 🔒 Tests de Sécurité

### Vue d'ensemble

Les tests de sécurité vérifient que l'application est protégée contre les vulnérabilités courantes.

### Fichiers de Tests

#### 1. `__tests__/security/xss-protection.test.ts`

**Objectif** : Vérifier la protection contre les attaques XSS.

**Tests inclus** :
- ✅ Suppression des balises `<script>`
- ✅ Suppression des protocoles `javascript:`
- ✅ Suppression des attributs `onerror`, `onclick`
- ✅ Préservation du HTML sûr
- ✅ Sanitization des emails
- ✅ Protection des messages de chat

**Payloads testés** :
```javascript
'<script>alert("XSS")</script>'
'<img src=x onerror=alert(1)>'
'<svg onload=alert(1)>'
'javascript:alert(1)'
'<iframe src="evil.com"></iframe>'
```

#### 2. `__tests__/security/csrf-protection.test.ts`

**Objectif** : Vérifier la protection CSRF.

**Tests inclus** :
- ✅ Génération de tokens CSRF valides
- ✅ Vérification de tokens valides
- ✅ Rejet de tokens invalides
- ✅ Rejet de tokens falsifiés
- ✅ Gestion de l'expiration

**Fonctionnalités testées** :
- `generateCSRFToken()` : Génère un token unique
- `verifyCSRFToken()` : Vérifie un token

#### 3. `__tests__/security/authentication-security.test.ts`

**Objectif** : Vérifier la sécurité de l'authentification.

**Tests inclus** :
- ✅ Génération de tokens JWT valides
- ✅ Vérification de tokens valides
- ✅ Rejet de tokens invalides/falsifiés
- ✅ Hachage des mots de passe avec bcrypt
- ✅ Vérification des mots de passe
- ✅ Utilisation de salt rounds >= 10
- ✅ Sécurité des sessions

**Fonctionnalités testées** :
- `generateToken()` : Génère un JWT
- `verifyToken()` : Vérifie un JWT
- Hachage bcrypt avec 10 rounds minimum

#### 4. `__tests__/security/rate-limiting-security.test.ts`

**Objectif** : Vérifier le rate limiting.

**Tests inclus** :
- ✅ Autorisation des requêtes dans la limite
- ✅ Blocage des requêtes excédentaires
- ✅ Génération d'identifiants de rate limit
- ✅ Préférence user ID sur IP
- ✅ Réinitialisation après expiration

**Limites testées** :
- 10 requêtes par minute par défaut
- Fenêtre de temps configurable
- Identification par IP ou user ID

#### 5. `__tests__/security/input-validation-security.test.ts`

**Objectif** : Vérifier la validation des entrées.

**Tests inclus** :
- ✅ Validation des emails
- ✅ Validation des mots de passe (min 8 caractères)
- ✅ Validation des IDs (positifs)
- ✅ Validation des longueurs de texte
- ✅ Protection contre SQL injection
- ✅ Protection contre l'injection d'objets

**Schémas testés** :
- `loginSchema` : Email + mot de passe
- `chatRequestSchema` : Question + studentId
- `attestationRequestSchema` : studentId

#### 6. `__tests__/security/file-upload-security.test.ts`

**Objectif** : Vérifier la sécurité des uploads de fichiers.

**Tests inclus** :
- ✅ Acceptation de fichiers valides (PDF, images)
- ✅ Rejet de fichiers exécutables
- ✅ Rejet d'extensions dangereuses (.php, .jsp, .html, .js)
- ✅ Validation de la taille (max 10MB)
- ✅ Protection contre path traversal
- ✅ Gestion des caractères spéciaux

**Types acceptés** :
- PDF : `application/pdf`
- Images : `image/jpeg`, `image/png`, `image/gif`

**Types rejetés** :
- Exécutables : `.exe`, `.sh`, `.bat`
- Scripts : `.php`, `.jsp`, `.asp`, `.html`, `.js`

---

## 🧪 Exécution des Tests

### Installation des dépendances

```bash
npm install
```

### Exécution de tous les tests

```bash
npm test
```

### Exécution des tests de performance

```bash
npm test -- __tests__/performance
```

### Exécution des tests de sécurité

```bash
npm test -- __tests__/security
```

### Exécution avec couverture

```bash
npm run test:coverage
```

### Exécution en mode watch

```bash
npm run test:watch
```

### Exécution des tests E2E

```bash
npm run test:e2e
```

---

## 📊 Couverture de Tests

### Objectifs de couverture

- **Unitaires** : > 80%
- **Intégration** : > 70%
- **E2E** : Scénarios critiques

### Génération du rapport

```bash
npm run test:coverage
```

Le rapport est généré dans `coverage/`.

### Métriques importantes

- **Lignes couvertes** : Pourcentage de code exécuté
- **Branches couvertes** : Conditions testées
- **Fonctions couvertes** : Fonctions testées
- **Statements couvertes** : Instructions testées

---

## ✅ Bonnes Pratiques

### Tests de Performance

1. **Définir des seuils réalistes**
   - Health checks : < 100ms
   - Requêtes simples : < 500ms
   - Requêtes complexes : < 2s

2. **Tester sous charge**
   - Requêtes concurrentes
   - Requêtes séquentielles
   - Vérifier l'absence de dégradation

3. **Monitorer les requêtes DB**
   - Utiliser des indexes
   - Éviter les `SELECT *`
   - Paginer les résultats

### Tests de Sécurité

1. **Toujours sanitizer les entrées**
   - Utiliser `sanitizeInput()` pour le texte
   - Utiliser `sanitizeEmail()` pour les emails
   - Valider avec Zod

2. **Protéger contre les attaques courantes**
   - XSS : Sanitization HTML
   - CSRF : Tokens CSRF
   - SQL Injection : Prisma (paramétré)
   - Path Traversal : Validation des noms de fichiers

3. **Authentification robuste**
   - JWT avec expiration
   - Cookies HTTP-only
   - Hachage bcrypt (10+ rounds)
   - Rate limiting

4. **Validation stricte**
   - Schémas Zod pour toutes les entrées
   - Validation côté serveur (jamais côté client uniquement)
   - Messages d'erreur génériques (pas de fuite d'infos)

### Maintenance des Tests

1. **Exécuter les tests régulièrement**
   - Avant chaque commit
   - Dans CI/CD
   - Avant chaque déploiement

2. **Mettre à jour les tests**
   - Quand de nouvelles fonctionnalités sont ajoutées
   - Quand des vulnérabilités sont découvertes
   - Quand les seuils de performance changent

3. **Documenter les tests**
   - Expliquer ce qui est testé
   - Documenter les seuils de performance
   - Noter les cas limites

---

## 🔍 Dépannage

### Tests qui échouent

1. **Vérifier que le serveur est démarré**
   ```bash
   npm run dev
   ```

2. **Vérifier la base de données**
   ```bash
   npx prisma db push
   npx prisma generate
   ```

3. **Vérifier les variables d'environnement**
   - `.env` doit exister
   - `DATABASE_URL` doit être défini
   - `JWT_SECRET` doit être défini

### Tests de performance lents

1. **Vérifier les indexes de base de données**
   ```bash
   npx prisma studio
   ```

2. **Vérifier les requêtes lentes**
   - Activer les logs Prisma en développement
   - Vérifier les requêtes N+1
   - Optimiser les requêtes complexes

### Tests de sécurité qui échouent

1. **Vérifier les dépendances**
   ```bash
   npm install
   ```

2. **Vérifier les implémentations**
   - `lib/sanitize.ts` : Sanitization XSS
   - `lib/csrf.ts` : Protection CSRF
   - `lib/auth.ts` : Authentification JWT
   - `lib/file-validation.ts` : Validation fichiers

---

## 📚 Ressources

- [Jest Documentation](https://jestjs.io/docs/getting-started)
- [OWASP Top 10](https://owasp.org/www-project-top-ten/)
- [Next.js Testing](https://nextjs.org/docs/testing)
- [Prisma Performance](https://www.prisma.io/docs/guides/performance-and-optimization)

---

**Dernière mise à jour** : 2024  
**Version** : 1.0.0

