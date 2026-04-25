# 📊 Rapport Complet de la Base de Données

**Assistant Scolarité - Portail Étudiant EMSI**

**Date de génération** : 2025-12-28  
**Version du schéma** : Prisma Schema v1.0  
**Base de données** : SQLite (Development) / PostgreSQL (Production)

---

## 📋 Table des matières

1. [Vue d'ensemble](#vue-densemble)
2. [Architecture de la base de données](#architecture-de-la-base-de-données)
3. [Modèles détaillés](#modèles-détaillés)
4. [Relations entre modèles](#relations-entre-modèles)
5. [Index et performances](#index-et-performances)
6. [Sécurité et contraintes](#sécurité-et-contraintes)
7. [Données de seed](#données-de-seed)
8. [Statistiques et métriques](#statistiques-et-métriques)
9. [Recommandations](#recommandations)

---

## 🎯 Vue d'ensemble

### Informations générales

- **Nombre total de modèles** : 8
- **Nombre total de relations** : 6
- **Nombre total d'index** : 25+
- **Base de données de développement** : SQLite (`dev.db`)
- **Base de données de production** : PostgreSQL (recommandé)

### Modèles principaux

| Modèle | Description | Enregistrements estimés |
|--------|-------------|-------------------------|
| `Student` | Étudiants du portail | 100-10,000+ |
| `Admin` | Administrateurs | 5-50 |
| `AttestationRequest` | Demandes d'attestations | 500-50,000+ |
| `ChatMessage` | Messages de conversation | 10,000-1,000,000+ |
| `KnowledgeDocument` | Documents de base de connaissances | 50-500 |
| `KnowledgeChunk` | Chunks pour RAG | 500-5,000+ |
| `AuditLog` | Logs d'audit | 100,000-10,000,000+ |
| `UserPreferences` | Préférences utilisateur | 100-10,000+ |

---

## 🏗️ Architecture de la base de données

### Diagramme des relations

```
┌─────────────┐
│   Student   │
│─────────────│
│ id (PK)     │◄─────┐
│ email (UK)  │      │
│ password    │      │
│ firstName   │      │
│ lastName    │      │
│ filiere     │      │
│ annee       │      │
│ 2FA fields  │      │
└─────────────┘      │
      │              │
      │ 1            │ N
      │              │
      ├──────────────┼──────────────┐
      │              │              │
      ▼              ▼              ▼
┌─────────────┐ ┌─────────────┐ ┌─────────────┐
│Attestation  │ │ChatMessage  │ │UserPrefs    │
│Request      │ │             │ │             │
│─────────────│ │─────────────│ │─────────────│
│ id (PK)     │ │ id (PK)     │ │ id (PK)     │
│ studentId   │ │ studentId   │ │ studentId   │
│ status      │ │ sender      │ │ theme       │
│ downloadUrl │ │ text        │ │ effects...  │
└─────────────┘ └─────────────┘ └─────────────┘

┌─────────────┐
│    Admin    │
│─────────────│
│ id (PK)     │
│ email (UK)  │
│ password    │
│ role        │
│ isActive    │
└─────────────┘

┌─────────────┐      ┌─────────────┐
│Knowledge    │ 1    │Knowledge    │
│Document     │───N──│Chunk        │
│─────────────│      │─────────────│
│ id (PK)     │      │ id (PK)     │
│ title       │      │ documentId  │
│ content     │      │ content     │
│ category    │      │ embedding   │
└─────────────┘      └─────────────┘

┌─────────────┐
│ AuditLog    │
│─────────────│
│ id (PK)     │
│ actorType   │
│ actorId     │
│ action      │
│ entityType  │
│ entityId    │
└─────────────┘
```

---

## 📦 Modèles détaillés

### 1. Student (Étudiants)

**Table** : `students`

| Champ | Type | Contraintes | Description |
|-------|------|-------------|-------------|
| `id` | `Int` | `@id @default(autoincrement())` | Identifiant unique |
| `email` | `String` | `@unique` | Email (unique, indexé) |
| `password` | `String` | - | Mot de passe hashé (bcrypt) |
| `firstName` | `String` | - | Prénom |
| `lastName` | `String` | - | Nom |
| `filiere` | `String` | - | Filière d'étude |
| `annee` | `String` | - | Année d'étude |
| `twoFactorSecret` | `String?` | `nullable` | Secret 2FA (optionnel) |
| `twoFactorEnabled` | `Boolean` | `@default(false)` | 2FA activé |
| `twoFactorBackupCodes` | `String?` | `nullable` | Codes de secours (JSON) |
| `createdAt` | `DateTime` | `@default(now())` | Date de création |
| `updatedAt` | `DateTime` | `@updatedAt` | Date de mise à jour |

**Index** :
- `@@index([email])` - Recherche rapide par email
- `@@index([filiere, annee])` - Recherche par filière et année
- `@@index([createdAt])` - Tri par date de création

**Relations** :
- `attestations` : `AttestationRequest[]` (1-N)
- `messages` : `ChatMessage[]` (1-N)
- `preferences` : `UserPreferences?` (1-1)

**Sécurité** :
- ✅ Mot de passe hashé avec bcryptjs (10 rounds)
- ✅ Email unique et indexé
- ✅ Support 2FA (optionnel)

---

### 2. Admin (Administrateurs)

**Table** : `admins`

| Champ | Type | Contraintes | Description |
|-------|------|-------------|-------------|
| `id` | `Int` | `@id @default(autoincrement())` | Identifiant unique |
| `email` | `String` | `@unique` | Email (unique, indexé) |
| `password` | `String` | - | Mot de passe hashé (bcrypt) |
| `firstName` | `String?` | `nullable` | Prénom (optionnel) |
| `lastName` | `String?` | `nullable` | Nom (optionnel) |
| `role` | `String` | - | Rôle : "ADMIN" \| "SUPER_ADMIN" \| "SCOLARITE" \| "STAFF" |
| `isActive` | `Boolean` | `@default(true)` | Compte actif |
| `createdAt` | `DateTime` | `@default(now())` | Date de création |
| `updatedAt` | `DateTime` | `@updatedAt` | Date de mise à jour |

**Index** :
- `@@index([email])` - Recherche rapide par email
- `@@index([role])` - Filtrage par rôle
- `@@index([isActive])` - Filtrage des comptes actifs

**Rôles disponibles** :
- `ADMIN` - Administrateur standard
- `SUPER_ADMIN` - Super administrateur (tous les droits)
- `SCOLARITE` - Personnel scolarité
- `STAFF` - Personnel général

**Sécurité** :
- ✅ Mot de passe hashé avec bcryptjs
- ✅ Email unique et indexé
- ✅ Contrôle d'accès basé sur les rôles (RBAC)

---

### 3. AttestationRequest (Demandes d'attestations)

**Table** : `attestation_requests`

| Champ | Type | Contraintes | Description |
|-------|------|-------------|-------------|
| `id` | `Int` | `@id @default(autoincrement())` | Identifiant unique |
| `studentId` | `Int` | `FK → Student.id` | Référence à l'étudiant |
| `status` | `String` | `@default("EN_COURS")` | Statut : "EN_COURS" \| "TERMINEE" \| "ANNULEE" |
| `downloadUrl` | `String?` | `nullable` | URL de téléchargement (PDF) |
| `createdAt` | `DateTime` | `@default(now())` | Date de création |
| `updatedAt` | `DateTime` | `@updatedAt` | Date de mise à jour |

**Index** :
- `@@index([studentId])` - Recherche par étudiant
- `@@index([status, createdAt])` - Filtrage par statut et date
- `@@index([createdAt])` - Tri par date

**Relations** :
- `student` : `Student` (N-1) - `onDelete: Cascade`

**Statuts** :
- `EN_COURS` - En cours de traitement
- `TERMINEE` - Terminée (PDF disponible)
- `ANNULEE` - Annulée

**Sécurité** :
- ✅ Cascade delete : suppression automatique si l'étudiant est supprimé
- ✅ Contrôle d'accès : seul l'étudiant propriétaire peut accéder

---

### 4. ChatMessage (Messages de conversation)

**Table** : `chat_messages`

| Champ | Type | Contraintes | Description |
|-------|------|-------------|-------------|
| `id` | `Int` | `@id @default(autoincrement())` | Identifiant unique |
| `studentId` | `Int` | `FK → Student.id` | Référence à l'étudiant |
| `sender` | `String` | - | Expéditeur : "USER" \| "ASSISTANT" |
| `text` | `String` | - | Contenu du message |
| `createdAt` | `DateTime` | `@default(now())` | Date de création |

**Index** :
- `@@index([studentId, createdAt])` - Recherche par étudiant et date
- `@@index([createdAt])` - Tri par date

**Relations** :
- `student` : `Student` (N-1) - `onDelete: Cascade`

**Types d'expéditeurs** :
- `USER` - Message de l'utilisateur
- `ASSISTANT` - Réponse de l'assistant IA

**Sécurité** :
- ✅ Cascade delete : suppression automatique si l'étudiant est supprimé
- ✅ Contrôle d'accès : seul l'étudiant propriétaire peut accéder

---

### 5. KnowledgeDocument (Documents de base de connaissances)

**Table** : `knowledge_documents`

| Champ | Type | Contraintes | Description |
|-------|------|-------------|-------------|
| `id` | `Int` | `@id @default(autoincrement())` | Identifiant unique |
| `title` | `String` | - | Titre du document |
| `content` | `String` | - | Contenu complet |
| `category` | `String` | - | Catégorie : "FAQ" \| "PROCEDURE" \| "GUIDE" \| "POLICY" |
| `source` | `String?` | `nullable` | URL ou chemin du fichier source |
| `metadata` | `String?` | `nullable` | Métadonnées supplémentaires (JSON) |
| `createdAt` | `DateTime` | `@default(now())` | Date de création |
| `updatedAt` | `DateTime` | `@updatedAt` | Date de mise à jour |

**Index** :
- `@@index([category])` - Filtrage par catégorie
- `@@index([createdAt])` - Tri par date

**Relations** :
- `chunks` : `KnowledgeChunk[]` (1-N)

**Catégories** :
- `FAQ` - Questions fréquentes
- `PROCEDURE` - Procédures administratives
- `GUIDE` - Guides d'utilisation
- `POLICY` - Politiques et règlements

---

### 6. KnowledgeChunk (Chunks pour RAG)

**Table** : `knowledge_chunks`

| Champ | Type | Contraintes | Description |
|-------|------|-------------|-------------|
| `id` | `Int` | `@id @default(autoincrement())` | Identifiant unique |
| `documentId` | `Int` | `FK → KnowledgeDocument.id` | Référence au document |
| `content` | `String` | - | Contenu du chunk |
| `chunkIndex` | `Int` | - | Position du chunk dans le document |
| `embedding` | `String?` | `nullable` | Vecteur d'embedding (JSON, 1536 dimensions) |
| `metadata` | `String?` | `nullable` | Métadonnées supplémentaires (JSON) |
| `createdAt` | `DateTime` | `@default(now())` | Date de création |

**Index** :
- `@@index([documentId])` - Recherche par document
- `@@index([documentId, chunkIndex])` - Recherche par document et position

**Relations** :
- `document` : `KnowledgeDocument` (N-1) - `onDelete: Cascade`

**Utilisation RAG** :
- Les chunks sont utilisés pour la recherche sémantique
- Embeddings générés avec OpenAI `text-embedding-3-small` (1536 dimensions)
- Permet la recherche vectorielle pour améliorer les réponses de l'assistant

---

### 7. AuditLog (Logs d'audit)

**Table** : `audit_logs`

| Champ | Type | Contraintes | Description |
|-------|------|-------------|-------------|
| `id` | `Int` | `@id @default(autoincrement())` | Identifiant unique |
| `actorType` | `String` | - | Type d'acteur : "STUDENT" \| "ADMIN" |
| `actorId` | `Int` | - | ID de l'acteur (Student.id ou Admin.id) |
| `action` | `String` | - | Action effectuée (ex: "LOGIN", "CREATE_STUDENT") |
| `entityType` | `String?` | `nullable` | Type d'entité affectée (ex: "STUDENT", "ATTESTATION") |
| `entityId` | `Int?` | `nullable` | ID de l'entité affectée |
| `details` | `String?` | `nullable` | Détails supplémentaires (JSON) |
| `ipAddress` | `String?` | `nullable` | Adresse IP de la requête |
| `userAgent` | `String?` | `nullable` | User-Agent du navigateur |
| `requestId` | `String?` | `nullable` | ID de requête pour le tracing |
| `status` | `String` | `@default("SUCCESS")` | Statut : "SUCCESS" \| "ERROR" |
| `error` | `String?` | `nullable` | Message d'erreur si status = "ERROR" |
| `createdAt` | `DateTime` | `@default(now())` | Date de création |

**Index** :
- `@@index([actorType, actorId, createdAt])` - Recherche par acteur et date
- `@@index([entityType, entityId])` - Recherche par entité
- `@@index([requestId])` - Recherche par ID de requête
- `@@index([action, createdAt])` - Recherche par action et date
- `@@index([createdAt])` - Tri par date

**Types d'actions** (exemples) :
- `LOGIN` - Connexion
- `LOGOUT` - Déconnexion
- `CREATE_STUDENT` - Création d'étudiant
- `UPDATE_STUDENT` - Mise à jour d'étudiant
- `DELETE_STUDENT` - Suppression d'étudiant
- `CREATE_ATTESTATION` - Création d'attestation
- `UPDATE_ATTESTATION` - Mise à jour d'attestation
- `DOWNLOAD_ATTESTATION` - Téléchargement d'attestation

**Sécurité** :
- ✅ Traçabilité complète de toutes les actions
- ✅ Conservation des logs pour conformité
- ✅ Support du tracing avec requestId

---

### 8. UserPreferences (Préférences utilisateur)

**Table** : `user_preferences`

| Champ | Type | Contraintes | Description |
|-------|------|-------------|-------------|
| `id` | `Int` | `@id @default(autoincrement())` | Identifiant unique |
| `studentId` | `Int` | `@unique FK → Student.id` | Référence à l'étudiant (unique) |
| `theme` | `String` | `@default("system")` | Thème : "light" \| "dark" \| "system" |
| `effectsLevel` | `String` | `@default("medium")` | Niveau d'effets : "off" \| "low" \| "medium" \| "high" |
| `reduceMotion` | `Boolean` | `@default(false)` | Réduire les animations |
| `accentColor` | `String?` | `nullable` | Couleur d'accent (JSON) |
| `animatedBackground` | `Boolean` | `@default(true)` | Arrière-plan animé |
| `enableParticles` | `Boolean` | `@default(false)` | Activer les particules |
| `enable3DTilt` | `Boolean` | `@default(true)` | Activer l'effet 3D tilt |
| `enableShimmer` | `Boolean` | `@default(true)` | Activer l'effet shimmer |
| `enableGlassmorphism` | `Boolean` | `@default(true)` | Activer le glassmorphism |
| `createdAt` | `DateTime` | `@default(now())` | Date de création |
| `updatedAt` | `DateTime` | `@updatedAt` | Date de mise à jour |

**Index** :
- `@@index([studentId])` - Recherche par étudiant

**Relations** :
- `student` : `Student` (1-1) - `onDelete: Cascade`

**Personnalisation** :
- ✅ Thème clair/sombre/système
- ✅ Contrôle des effets visuels
- ✅ Accessibilité (reduceMotion)
- ✅ Personnalisation de la couleur d'accent

---

## 🔗 Relations entre modèles

### Relations principales

1. **Student → AttestationRequest** (1-N)
   - Un étudiant peut avoir plusieurs demandes d'attestations
   - Cascade delete : si un étudiant est supprimé, ses attestations sont supprimées

2. **Student → ChatMessage** (1-N)
   - Un étudiant peut avoir plusieurs messages de conversation
   - Cascade delete : si un étudiant est supprimé, ses messages sont supprimés

3. **Student → UserPreferences** (1-1)
   - Un étudiant a une seule préférence utilisateur
   - Cascade delete : si un étudiant est supprimé, ses préférences sont supprimées

4. **KnowledgeDocument → KnowledgeChunk** (1-N)
   - Un document peut avoir plusieurs chunks
   - Cascade delete : si un document est supprimé, ses chunks sont supprimés

### Relations indirectes

- **Admin → AuditLog** (via `actorType` et `actorId`)
- **Student → AuditLog** (via `actorType` et `actorId`)

---

## ⚡ Index et performances

### Index par modèle

| Modèle | Nombre d'index | Index principaux |
|--------|----------------|------------------|
| `Student` | 3 | email, (filiere, annee), createdAt |
| `Admin` | 3 | email, role, isActive |
| `AttestationRequest` | 3 | studentId, (status, createdAt), createdAt |
| `ChatMessage` | 2 | (studentId, createdAt), createdAt |
| `KnowledgeDocument` | 2 | category, createdAt |
| `KnowledgeChunk` | 2 | documentId, (documentId, chunkIndex) |
| `AuditLog` | 5 | (actorType, actorId, createdAt), (entityType, entityId), requestId, (action, createdAt), createdAt |
| `UserPreferences` | 1 | studentId |

### Optimisations recommandées

1. **Index composites** : Déjà implémentés pour les requêtes fréquentes
2. **Pagination** : Utiliser `skip` et `take` pour les grandes collections
3. **Select spécifique** : Ne sélectionner que les champs nécessaires
4. **Cache** : Mettre en cache les requêtes fréquentes (Redis)

---

## 🔒 Sécurité et contraintes

### Contraintes d'intégrité

- ✅ **Cascade delete** : Suppression automatique des enregistrements liés
- ✅ **Foreign keys** : Contraintes de clés étrangères
- ✅ **Unique constraints** : Email unique pour Student et Admin
- ✅ **Not null** : Champs obligatoires correctement définis

### Sécurité des données

- ✅ **Mots de passe** : Hashés avec bcryptjs (10 rounds)
- ✅ **2FA** : Support optionnel pour les étudiants
- ✅ **Audit logging** : Traçabilité complète des actions
- ✅ **RBAC** : Contrôle d'accès basé sur les rôles pour les admins

### Recommandations de sécurité

1. **Chiffrement au repos** : Activer le chiffrement de la base de données en production
2. **Backup régulier** : Sauvegardes quotidiennes
3. **Rotation des logs** : Archivage des logs d'audit anciens
4. **Rate limiting** : Limitation des requêtes par IP/utilisateur

---

## 🌱 Données de seed

### Comptes de démonstration

**Étudiant** :
- Email : `basma@ecole.ma`
- Mot de passe : `password123`
- Prénom : `Basma`
- Nom : `Ouarid`
- Filière : `Computer Science Engineering`
- Année : `5ème année`

**Administrateur** :
- Email : `admin@ecole.ma`
- Mot de passe : `admin123`
- Prénom : `Admin`
- Nom : `System`
- Rôle : `SUPER_ADMIN`
- Statut : `Actif`

### Données de test créées

1. **Attestations** : 2 attestations de test (1 terminée, 1 en cours)
2. **Messages** : 1 message de bienvenue de l'assistant
3. **Documents de connaissance** : 3 documents (FAQ, Procédure d'inscription, Guide attestation)

---

## 📈 Statistiques et métriques

### Estimation de la taille

| Modèle | Taille moyenne par enregistrement | Estimation pour 1000 étudiants |
|--------|-----------------------------------|-------------------------------|
| `Student` | ~200 bytes | ~200 KB |
| `AttestationRequest` | ~150 bytes | ~75 KB (0.5 par étudiant) |
| `ChatMessage` | ~500 bytes | ~500 KB (1 par étudiant) |
| `AuditLog` | ~300 bytes | ~300 KB (1 par étudiant) |
| `UserPreferences` | ~200 bytes | ~200 KB (1 par étudiant) |
| **Total** | - | **~1.3 MB** |

### Croissance estimée

- **ChatMessage** : Croissance rapide (10-100 messages par étudiant/mois)
- **AuditLog** : Croissance modérée (1-10 logs par utilisateur/jour)
- **AttestationRequest** : Croissance lente (0.1-1 attestation par étudiant/mois)

### Recommandations de maintenance

1. **Archivage** : Archiver les messages et logs de plus de 1 an
2. **Nettoyage** : Supprimer les attestations annulées de plus de 6 mois
3. **Optimisation** : Réindexer périodiquement la base de données

---

## 💡 Recommandations

### Améliorations à court terme

1. **Migration PostgreSQL** : Pour la production
2. **Backup automatique** : Scripts de sauvegarde quotidiens
3. **Monitoring** : Surveillance de la taille et des performances

### Améliorations à moyen terme

1. **Soft delete** : Ajouter un champ `deletedAt` pour les suppressions logiques
2. **Versioning** : Ajouter un champ `version` pour l'optimistic locking
3. **Full-text search** : Index de recherche full-text pour les messages

### Améliorations à long terme

1. **Partitioning** : Partitionner les tables volumineuses (AuditLog, ChatMessage)
2. **Read replicas** : Répliques en lecture pour améliorer les performances
3. **Data archiving** : Système d'archivage automatique des données anciennes

---

## 📚 Références

- [Prisma Schema Documentation](https://www.prisma.io/docs/reference/api-reference/prisma-schema-reference)
- [SQLite Documentation](https://www.sqlite.org/docs.html)
- [PostgreSQL Documentation](https://www.postgresql.org/docs/)

---

**Dernière mise à jour** : 2025-12-28  
**Version du schéma** : 1.0  
**Maintenu par** : Équipe de développement Assistant Scolarité

