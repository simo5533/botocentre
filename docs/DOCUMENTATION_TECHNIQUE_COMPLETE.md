# BoToSchool — Documentation technique complète

Document de soutenance : architecture, modules, fonctions et explication du code.

---

## 1. Vue d’ensemble

**BoToSchool** est un portail scolaire fullstack. Une seule application Next.js contient :

| Couche | Dossier | Rôle |
|--------|---------|------|
| Interface | `app/`, `frontend/components/` | Pages React (Admin, Élève, Parent, Prof, Chauffeur) |
| API | `app/api/**/route.ts` | Route Handlers HTTP (REST) |
| Métier | `lib/` | Auth, EDT, notes, paiements, IA, PDF, etc. |
| Données | `prisma/` + PostgreSQL | Schéma et migrations |
| Déploiement | Vercel | Build + variables d’environnement |

**Flux typique d’une requête :**

```
Navigateur → Page React → fetch('/api/...') → requireAuth / requireAdmin
→ lib/ (règles métier) → Prisma → PostgreSQL → JSON / fichier (PDF, Excel)
```

---

## 2. Architecture technique

### 2.1 Stack

- **Next.js (App Router)** : UI + API dans le même projet
- **TypeScript** : typage strict
- **Prisma** : ORM vers PostgreSQL
- **JWT + cookies httpOnly** : sessions par rôle
- **Zod** : validation des entrées
- **bcryptjs** : hash des mots de passe
- **OpenAI** : chat / RAG / extraction bulletin
- **pdf.co** : OCR des bulletins scannés
- **pdf-lib / jspdf / xlsx** : exports PDF et Excel
- **Tailwind + Radix UI** : interface
- **Redis / lru-cache** : rate limiting / cache (selon config)

### 2.2 Rôles

| Rôle | Cookie / auth | Espace |
|------|---------------|--------|
| Admin | `requireAdmin()` | `/admin/...` |
| Élève | `requireAuth()` (student) | `/dashboard`, etc. |
| Parent | `requireParent()` | `/parent/...` |
| Professeur | `requireProf()` | `/prof/...` |
| Chauffeur | `requireDriver()` | transport live |

Chaque API commence en général par un `requireXxx()` qui lit le cookie, vérifie le JWT, confirme que l’utilisateur existe et est actif, puis renvoie un payload `{ id, email, role }`.

---

## 3. Authentification — fonctions clés

### Fichier `lib/auth.ts` (élèves / générique)

| Fonction | Explication |
|----------|-------------|
| `generateToken(userId, email, type, expiresIn, userType)` | Crée un JWT (access ~7j ou refresh ~30j) avec `studentId` ou `adminId` |
| `verifyToken(token)` | Décode et valide le JWT ; erreurs « expiré » / « invalide » |
| `setAuthCookie(token)` | Pose le cookie `auth-token` httpOnly, Secure en prod |
| `clearAuthCookie()` | Supprime la session |
| `getAuthToken()` / `requireAuth()` | Lit le cookie et impose qu’un élève soit connecté |

**Pourquoi httpOnly ?** Le JavaScript du navigateur ne peut pas lire le token → réduction du risque XSS de vol de session.

### Fichier `lib/admin-auth.ts`

| Fonction | Explication |
|----------|-------------|
| `requireAdmin()` | Cookie admin + `verifyAdminToken` + contrôle `Admin.isActive` en base |
| `getOptionalAdmin()` | Même logique sans throw (pour pages mixtes) |

Même principe pour `lib/parent-auth.ts`, `lib/prof-auth.ts`, `lib/driver-auth.ts`.

### Routes API auth (exemples)

- `POST /api/auth/login` — élève : vérifie email/mot de passe (bcrypt), pose cookie
- `POST /api/admin/auth/login` — admin
- `POST /api/*/auth/logout` — efface le cookie du rôle
- `GET /api/auth/me` — profil de la session courante
- `POST /api/auth/refresh` — renouvellement du token

---

## 4. Base de données (Prisma) — modèles principaux

| Modèle | Rôle métier |
|--------|-------------|
| `Student` | Élève (identité, classe, notes liées) |
| `Parent` | Compte parent lié aux enfants |
| `Admin` | Administrateur / personnel (rôle) |
| `Classe` | Groupe (filière, année, capacité) |
| `Room` | Salle (nom, zone, capacité) |
| `ClassScheduleSlot` | Créneau EDT (jour, heures, matière, salle, prof) |
| `ClassAbsence` | Absence sur un créneau |
| `StudentGrade` / `ModuleGradeConfig` | Notes et config modules |
| `ModuleParAnnee` | Modules et volumes horaires par année |
| `StudentMonthlyPaymentEntry` | Paiements mensuels |
| `CalendarEvent` | Événements calendrier |
| `ChatMessage` / `KnowledgeDocument` / `KnowledgeChunk` | Chat + RAG |
| `TransportTrip` / `BusTransport` / … | Transport scolaire live |
| `OrientationPost` / … | Orientation |
| `GalleryAlbum` / `GalleryPhoto` | Galerie |
| `AttestationRequest` | Demandes d’attestations |
| `ClassRosterArchive` | Archives de listes de classe |

**Principe Prisma :** le schéma `prisma/schema.prisma` génère un client TypeScript. On ne écrit presque jamais de SQL brut : `prisma.student.findMany(...)`, `create`, `update`, transactions.

---

## 5. Classes, salles, emploi du temps

### 5.1 UI admin — `app/admin/(panel)/classes/page.tsx`

Page client qui :

1. Filtre par **niveau** puis **année**
2. Crée des classes (capacité = nombre max d’élèves)
3. Gère les salles (capacité = places physiques)
4. Affiche la grille EDT avec `buildScheduleTimeAxis` / `timeToRowIndex`
5. Importe un Excel, génère l’EDT auto, exporte PDF/Excel

### 5.2 `lib/schedule-config.ts`

| Fonction | Explication |
|----------|-------------|
| `normalizeScheduleTime(raw)` | `"8h00"` → `"08:00"` |
| `buildScheduleTimeAxis(slots)` | Axe horaire = grille de base + toutes les heures des créneaux (alignement Excel) |
| `timeToRowIndex(time, axis)` | Position d’un créneau sur la grille |
| `timeOverlap` / `overlapsLunchBreak` | Détection de chevauchements / pause déjeuner |

### 5.3 `lib/schedule-room.ts`

| Fonction | Explication |
|----------|-------------|
| `classHeadcountForRoom(studentCount, classCapacity)` | Effectif réel, sinon capacité prévue |
| `pickRoomForClassHeadcount(rooms, headcount, isBusy)` | Plus petite salle libre assez grande |
| `roomDisplayName` / `findRoomByDisplayName` | Affichage « Nom · Zone » |
| `isRoomLargeEnoughForHeadcount` | Contrôle capacité à la création manuelle |

### 5.4 `lib/edt-xlsx-import.ts` — import Excel

| Fonction | Explication |
|----------|-------------|
| `detectWorkbookFormat` | DATA_COURS vs grille « Emploi du temps » |
| `parseDataCoursFormat` / `parseGridFormat` | Lecture des feuilles |
| `parseGridCell` | Cellule = matière + prof + salle |
| `resolveClassDef` | Ex. « 6e A » → filière Collège |
| `ensureClasses` / `ensureProfessors` / `ensureRooms` | Création auto si absent |
| `upsertModulesFromCourses` | Modules dérivés des matières |
| `importEdtFromExcelBuffer` | Orchestration complète → créneaux en base |
| `previewEdtExcelBuffer` | Aperçu sans écrire en base |

**API :** `POST /api/admin/classes/schedule/import-xlsx` (fichier ou `useBundled`).

### 5.5 Génération automatique

`POST /api/admin/classes/[id]/schedule/generate` :

- Lit modules de l’année + dispos des profs
- Place des créneaux sans conflit
- Choisit une salle via `pickRoomForClassHeadcount`

### 5.6 Export — `lib/schedule-export.ts`

| Fonction | Explication |
|----------|-------------|
| `buildScheduleExportGrid` | Même logique visuelle que le site (fusion des lignes) |
| `downloadSchedulePdf` | PDF paysage (jspdf + autotable) |
| `downloadScheduleExcel` | Excel avec cellules fusionnées (`!merges`) |

---

## 6. Notes et bulletins

### Flux métier

1. Les notes sont saisies (prof / admin) → table `StudentGrade`
2. L’admin **valide** le bulletin d’une classe / semestre
3. Seulement alors élèves et parents voient les notes

### PDF scanné → Excel — `lib/bulletin-pdf-extract.ts`

| Fonction | Explication |
|----------|-------------|
| `isPdfCoApiKeyConfigured` / `isOpenAiApiKeyConfigured` | Présence des clés env |
| `verifyPdfCoApiKey` | Test léger (informatif) |
| `uploadPdfToPdfCo` | Upload petit fichier ou URL présignée |
| `convertPdfUrlToJsonViaPdfCo` / `...ToText` | OCR |
| `extractBulletinPdfToExcel` | OCR → OpenAI structure → fichier `.xlsx` |

**API :**

- `GET /api/admin/bulletin/extract-pdf` — statut config (`ready` si clés présentes)
- `POST /api/admin/bulletin/extract-pdf` — envoi PDF, retour Excel

**Important :** l’extraction produit un Excel à télécharger ; elle n’écrit pas automatiquement les notes en base (par design).

---

## 7. Paiements / trésorerie

Modules typiques :

- `lib/payments-recap.ts` — agrégation des paiements
- `lib/treasury-analytics.ts` — stats type « Power BI »
- `lib/student-payment-pdf.ts`, `payments-recap-pdf.ts`, `treasury-analytics-pdf.ts` — exports PDF

**API admin :** `/api/admin/payments/*` (mois, historique, analytics, export PDF, recap).

---

## 8. Intelligence artificielle

| Élément | Rôle |
|---------|------|
| `lib/openai.ts` | Client OpenAI |
| `lib/ai-assistant.ts` / `ai-assistant-enhanced.ts` | Réponses chat contextuelles |
| `lib/ai-tools.ts` | Outils appelables par l’IA |
| RAG : `KnowledgeDocument` + `KnowledgeChunk` | Documents découpés + embeddings |
| `/api/chat/*`, `/api/rag/ingest` | Chat et ingestion |

**Principe RAG :** documents → chunks → embeddings → recherche des passages proches de la question → le LLM répond avec ce contexte.

---

## 9. Transport scolaire

- Modèles : bus, routes, trips, positions GPS, notifications parents
- `lib/transport/trip-service.ts` — démarrer / terminer un trajet
- `lib/geo/haversine.ts` — distance entre deux points GPS
- Espaces admin (suivi live), parent (suivi enfant), chauffeur (démarrer trajet)

---

## 10. Autres domaines fonctionnels

| Domaine | Fichiers / API | Fonction |
|---------|----------------|----------|
| Cantine | `canteen/*`, menus, réservations | Menus hebdo, abonnements |
| Garde déjeuner | `garde-dejeuner` | Inscriptions + paiements |
| Orientation | `orientation/*` | Annonces, questions, RDV |
| Galerie | `gallery/*` | Albums / photos par classe |
| Absences / retards | slots + absences / lateness | Suivi présence |
| Attestations | `attestations/*` + PDF | Demandes et génération |
| Objets trouvés | `lost-found` | Annonces |
| Massar | `lib/massar/*` | File de sync externe |
| Archives listes | `class-roster-archive` | Snapshot fin d’année |
| Messages classe | `ClassMessage` | Com’ admin → élèves |
| Calendrier | `CalendarEvent` | Sorties, examens, etc. |

---

## 11. Sécurité transversale

| Module | Rôle |
|--------|------|
| `lib/security/csrf.ts` / middleware CSRF | Protection des POST |
| `lib/rate-limit.ts` / `rate-limit-unified.ts` | Limite de requêtes (login, API) |
| `lib/sanitize.ts` | Nettoyage HTML / textes |
| `lib/file-validation.ts` | Types et tailles de fichiers |
| `lib/audit.ts` | Journal d’actions sensibles |
| `lib/api-response.ts` | Réponses `{ success, data }` / `{ error }` uniformes |
| `lib/env.ts` | Validation Zod des variables d’environnement |

---

## 12. Patterns de code à retenir (soutenance)

### 12.1 Route API type

```ts
export async function POST(req: NextRequest) {
  await requireAdmin()                    // 1. sécurité
  const body = await req.json()
  const parsed = schema.safeParse(body)   // 2. validation Zod
  if (!parsed.success) return errorResponse(..., 400)
  const result = await prisma.xxx.create(...) // 3. métier / DB
  return successResponse(result, 201)     // 4. réponse
}
```

### 12.2 Séparation des responsabilités

- **Page React** : affichage + appels `fetch`
- **Route Handler** : auth + validation + orchestration
- **lib/** : règles réutilisables (pas de logique métier lourde dans le JSX)
- **Prisma** : persistance

### 12.3 Pourquoi TypeScript

Les interfaces (`Classe`, `ScheduleSlot`, payloads JWT) détectent les erreurs avant l’exécution et documentent le contrat des fonctions.

---

## 13. Inventaire des zones `app/api` (par préfixe)

| Préfixe | Contenu |
|---------|---------|
| `/api/auth` | Login élève, me, refresh, logout |
| `/api/admin/*` | Tout le back-office (classes, notes, paiements, personnel, EDT, bulletin, …) |
| `/api/parent/*` | Notes, EDT, absences, transport, galerie, orientation, réclamations |
| `/api/prof/*` | Classes du prof, absences, retards, orientation, rapports |
| `/api/student/*` | EDT, absences, notifications, messages, orientation |
| `/api/canteen/*` | Menu / réservations côté usager |
| `/api/transport/*` | Trips chauffeur |
| `/api/chat` / `/api/rag` | Assistant IA |
| `/api/attestations` | Demandes élève |
| `/api/health` / `/api/metrics` | Santé et métriques |

Chaque fichier `route.ts` exporte `GET`, `POST`, `PUT`, `PATCH` et/ou `DELETE` selon le besoin REST.

---

## 14. Variables d’environnement importantes

| Variable | Usage |
|----------|--------|
| `DATABASE_URL` / `DATABASE_DIRECT_URL` | PostgreSQL |
| `JWT_SECRET` | Signature des tokens |
| `OPENAI_API_KEY` | Chat, extraction bulletin |
| `PDF_CO_API_KEY` | OCR bulletins |
| (autres) | Redis, email, Massar, etc. selon features |

En production (Vercel) : Settings → Environment Variables → **Redeploy** après modification.

---

## 15. Comment expliquer le projet en soutenance (plan court)

1. **Problème** : école multi-acteurs (admin, élève, parent, prof, chauffeur)
2. **Solution** : un portail unique avec droits par rôle
3. **Architecture** : monolite Next.js en couches UI → API → lib → Prisma → DB
4. **Exemple bout-en-bout** : import Excel EDT → création classes/profs/salles → grille dynamique → export PDF/Excel
5. **Exemple IA** : PDF bulletin scanné → OCR pdf.co → OpenAI → Excel
6. **Sécurité** : JWT cookie, rôles, Zod, rate limit, CSRF
7. **Qualité** : TypeScript, tests Jest/Playwright, logs, audit

---

## 16. Limite volontaire sur les commentaires dans le code

Commenter **chaque ligne** de **chaque fichier** rendrait le dépôt illisible et difficile à maintenir. Cette documentation centralise l’explication pour le jury. Les modules critiques portent déjà des en-têtes et JSDoc (`auth`, `edt-xlsx-import`, `bulletin-pdf-extract`, `schedule-room`, etc.).

Pour une zone précise (ex. uniquement l’EDT ou uniquement les paiements), on peut produire une annexe encore plus détaillée fichier par fichier.

---

## Annexe A — Cookies JWT et RBAC (détail)

| Acteur | Cookie | Modules |
|--------|--------|---------|
| Élève | `auth-token` (+ refresh) | `lib/auth.ts` |
| Admin / scolarité / staff | `admin-token` | `lib/admin-auth.ts`, `lib/admin/token.ts`, `lib/admin/session.ts` |
| Professeur | `prof-token` | `lib/prof-auth.ts` (rôle `PROFESSEUR` sur `Admin`) |
| Parent | `parent-token` | `lib/parent-auth.ts` |
| Chauffeur | `driver-token` | `lib/driver-auth.ts` |

`middleware.ts` protège `/admin/*`, `/prof/*`, `/driver/*` (présence cookie ; JWT vérifié dans les layouts / API).

**Rôles Admin Prisma :** `ADMIN` | `SUPER_ADMIN` | `SCOLARITE` | `STAFF` | `PROFESSEUR`

**RBAC** (`lib/admin/rbac.ts`) : `can(role)`, `getRolePermissions(role)` — permissions `students:*`, `attestations:*`, `messages:*`, `kb:*`, `settings:*`.

**2FA élève** : `lib/2fa.ts` (`generate2FASecret`, `verify2FACode`, `enable2FA`…).

---

## Annexe B — Dossier `ai/` (assistant, RAG, voix)

```
ai/
├── assistant/   # AIAssistant, tools OpenAI, mémoire conversation
├── rag/         # embeddings, chunking, ingestion, retrieval
└── voice/       # STT, TTS, state machine
```

| Export typique | But |
|----------------|-----|
| `analyzeQuestionIntent` / `getLocalAssistantAnswer` | Intent + FAQ / fallback |
| `executeTool` / `toolsToOpenAIFunctions` | Function calling (notes, profil, attestation…) |
| `ingestDocument` / `retrieveChunks` | Indexation KB + recherche sémantique |
| `listenOnce` / `speak` / `createVoiceStateMachine` | Mode vocal |

Pages : `/assistant`, API `/api/chat`, `/api/tts`, `/api/rag/ingest`. Assistant admin : `AdminChatAssistant` + `admin-ai-tools`.

---

## Annexe C — Domaines admin (carte complète)

1. Classes & effectifs (CRUD, capacité, auto-assign)
2. EDT (génération, conflits, import/export Excel-PDF, salles)
3. Bulletin (validation, PDF, OCR PDF→Excel)
4. Paiements / trésorerie (récaps, analytics, PDF)
5. Décisions fin d’année (`lib/admin-fin-annee.ts` : passage / redoublement)
6. Absences / retards (admin + saisie prof)
7. Personnel (profs, dispos, modules)
8. Transport + live GPS (`trip-service`, haversine, notifs parents)
9. Cantine & garde déjeuner
10. Orientation & concours
11. Galerie, calendrier, objets perdus, association parents
12. Attestations (PDF + QR `/verify`)
13. MASSAR (`lib/massar/queue.ts` : file de sync MEN)
14. Archives effectifs, KB/RAG, audit, inscriptions publiques

**Client API admin :** `lib/admin/api.ts` → `adminFetch`, `adminGet`, `adminPost`…

---

## Annexe D — Volumes du dépôt (ordre de grandeur)

- ~170+ Route Handlers sous `app/api`
- ~150+ modules sous `lib/`
- ~250+ composants sous `frontend/`
- Schéma Prisma ~40+ modèles (~1450 lignes)

---

*Document généré pour BoToSchool / student-portal-app — documentation technique soutenance (enrichi inventaire architecture).*
