# Maîtrise soutenance DÉTAILLÉE — les 7 points

Document long à étudier.  
Objectif : pouvoir parler **2–3 minutes sur chaque point** sans paniquer.

---

# 1. Problème → Solution (version détaillée)

## 1.1 Contexte

Dans un établissement scolaire (collège / lycée / école privée), plusieurs acteurs travaillent en parallèle :

- la **direction / scolarité**
- les **enseignants**
- les **parents**
- les **élèves**
- parfois le **personnel transport / cantine**

Chacun a besoin d’informations différentes, mais ces informations viennent souvent des **mêmes données de base** (élève, classe, emploi du temps, absences, notes).

## 1.2 Le problème en profondeur

### A) Dispersion des outils

| Outil actuel | Usage typique | Limite |
|--------------|---------------|--------|
| Cahiers / papier | Présences, notes | Perte, pas de partage, pas d’historique fiable |
| Excel | Listes élèves, paiements, EDT | Versions multiples, conflits, pas multi-utilisateurs |
| WhatsApp / SMS | Prévenir les parents | Non officiel, non sécurisé, pas d’archive structurée |
| Mail | Attestations, convocations | Lent, difficile à suivre (qui a répondu ?) |
| Logiciels séparés | Notes d’un côté, transport d’un autre | Pas d’intégration, double saisie |

### B) Conséquences concrètes

1. **Pour l’administration**
   - Saisie répétée des mêmes infos
   - Difficulté à produire un bulletin / attestation rapidement
   - Peu de vision globale (qui a payé ? qui est absent ? quel bus ?)

2. **Pour les professeurs**
   - Pas d’outil unique pour notes + absences + EDT
   - Communication parents informelle
   - Perte de temps en tâches administratives

3. **Pour les parents**
   - Découvrent tard une absence ou un problème
   - Doivent appeler / écrire pour chaque info
   - Manque de transparence

4. **Pour les élèves**
   - Ne savent pas où trouver notes, calendrier, documents
   - Demandes d’attestations lentes
   - Pas d’aide interactive (FAQ / assistant)

### C) Formulation “jury”

> « Le vrai problème n’est pas le manque d’outils, c’est le **manque d’un système unique**.  
> Chaque service invente son canal, donc l’information se duplique, se perd, et personne n’a la même vérité. »

## 1.3 La solution BoToSchool

BoToSchool = **ERP scolaire** (Enterprise Resource Planning adapté à l’école).

### Ce que ça veut dire
Un ERP, ce n’est pas un site vitrine. C’est un système qui :
- stocke les données métier en base
- gère des **rôles et droits**
- expose des **workflows** (demande → validation → document)
- offre des **interfaces différentes** selon l’acteur
- peut s’étendre (modules transport, IA, etc.)

### Les 5 piliers de la solution

| Pilier | Contenu |
|--------|---------|
| **Scolarité** | Classes, EDT, absences, notes, bulletins, décisions année |
| **Administratif** | Inscriptions, attestations, personnel, archives, audit |
| **Services** | Transport GPS, cantine, garde déjeuner, orientation |
| **Communication** | Messages, notifications, association parents, réclamations |
| **Intelligence** | Assistant chat, voix TTS/STT, RAG documentaire, dashboard IA |

### Avant / Après (à raconter)

**Avant :**  
Le prof note sur papier → la scolarité retape dans Excel → le parent apprend par WhatsApp → l’élève demande son attestation au secrétariat → délai long.

**Après avec BoToSchool :**  
Le prof saisit l’absence dans `/prof` → la donnée est en PostgreSQL → le parent la voit dans `/parent` → l’élève demande une attestation dans `/dashboard` → l’admin valide dans `/admin` → document généré / vérifiable.

### Phrase de clôture section 1

> « BoToSchool remplace la dispersion par une **source unique de vérité** : une base PostgreSQL, des API sécurisées, et des portails adaptés à chaque rôle. »

---

# 2. Les 5 rôles — détail complet

## 2.1 Principe général

Chaque rôle a :
1. Une **URL** dédiée
2. Un **cookie JWT** dédié
3. Des **API** dédiées (`/api/admin`, `/api/prof`, etc.)
4. Une **interface** limitée à ses besoins

Ça s’appelle le **principe du moindre privilège** :  
on ne donne à personne plus de droits que nécessaire.

---

## 2.2 Rôle 1 — Admin / Scolarité

### Identité
- Compte dans la table `Admin`
- Rôles possibles : `SUPER_ADMIN`, `SCOLARITE` (et variantes staff)
- Connexion : `/admin/login` (aussi secrétariat via `/secretaire/login`)

### Objectif
**Piloter l’établissement** : données, pédagogie, finances, services, paramètres.

### Fonctionnalités principales (à citer)

| Module admin | Utilité |
|--------------|---------|
| Dashboard IA | Vision KPI + assistant |
| Étudiants | CRUD élèves, fiches, recherche |
| Classes | Groupes + EDT + salles |
| Absences | Vue globale |
| Bulletin | PDF / OCR |
| Trésorerie | Paiements mensuels |
| Attestations | Validation des demandes |
| Transport + live | Flotte / trajets GPS |
| Cantine / garde | Restauration scolaire |
| Orientation | Concours / posts |
| Personnel | Comptes admin/profs (SUPER_ADMIN) |
| Audit / Paramètres | Traçabilité & config |

### Différence SUPER_ADMIN vs SCOLARITE

| Action | SUPER_ADMIN | SCOLARITE |
|--------|-------------|-----------|
| Gérer élèves / classes | Oui | Oui |
| Valider attestations | Oui | Oui |
| Voir trésorerie | Oui | Oui |
| Personnel | Oui | Non |
| Paramètres | Oui | Non |
| Audit logs | Oui | Non |

### Scénario concret
1. La scolarité crée la classe « 6e A »
2. Importe l’EDT Excel
3. Assigne les élèves
4. Suit les absences et paiements
5. Valide les attestations demandées par les élèves

### Phrase
> « L’admin est le centre de commande de BoToSchool. »

---

## 2.3 Rôle 2 — Professeur

### Identité
- Lié aux créneaux EDT où il est assigné
- Cookie `prof-token`
- Espace `/prof/dashboard` + `/prof/orientation`

### Objectif
Gérer **sa pédagogie quotidienne**, pas toute l’école.

### Menu / services (8 entrées)
1. Tableau de bord  
2. Mes classes  
3. Notes  
4. Rapports  
5. Communication parents  
6. Absences & retards  
7. Emploi du temps  
8. Orientation & Concours  

### Ce qu’il peut faire en détail

**Notes**
- Choisir classe + module + semestre
- Définir le nombre de notes
- Saisir la grille élève par élève
- Enregistrer via `/api/prof/grades`

**Absences / retards**
- Choisir un créneau du jour
- Cocher les absents
- Saisir retards élèves (heure + motif)
- Signaler son propre retard éventuel

**Communication**
- Rapport / compte rendu (élève ou classe entière)
- E-mail direct au parent lié

### Ce qu’il ne peut PAS faire
- Modifier le personnel
- Voir toute la trésorerie
- Supprimer l’école / purge globale
- Accéder aux paramètres SUPER_ADMIN

### Phrase
> « Le professeur a un cockpit pédagogique : classes, notes, absences, EDT, communication. »

---

## 2.4 Rôle 3 — Parent

### Identité
- Table `Parent` liée à un ou plusieurs `Student`
- Cookie `parent-token`
- Espace `/parent/...`

### Objectif
**Suivre son/ses enfant(s)** et communiquer avec l’école.

### Fonctionnalités
| Page | Contenu |
|------|---------|
| Dashboard | Synthèse |
| Absences | Historique de l’enfant |
| Communication | Messages / échanges |
| Orientation | Concours / infos |
| Galerie | Photos autorisées |
| Transport | Suivi / infos trajet |
| Association | Vie associative |
| Objets perdus | Annonces |
| Réclamation | Signalement |

### Règle de sécurité importante
Un parent **ne voit jamais** les données d’un autre enfant non lié.  
Les API parent filtrent toujours sur les associations parent ↔ élève.

### Phrase
> « Le parent a une vue filtrée et sécurisée sur la scolarité de ses enfants. »

---

## 2.5 Rôle 4 — Élève / Étudiant

### Identité
- Table `Student`
- Cookie `auth-token`
- Espace `/dashboard/...` + `/assistant`

### Objectif
Consulter sa scolarité, demander des documents, utiliser les services.

### Fonctionnalités
- Notes / bulletins
- Absences
- Messages de classe
- Calendrier
- Attestations (demande)
- Documents
- Inscriptions
- Cantine
- Transport
- Galerie / objets perdus
- Orientation
- Support + **Assistant IA**

### Différence élève vs admin
L’élève **consomme** l’information et **initie** des demandes.  
Il ne configure pas l’école.

### Phrase
> « L’espace élève est centré consultation + self-service (attestations, services, IA). »

---

## 2.6 Rôle 5 — Chauffeur

### Identité
- Cookie `driver-token`
- Pages `/driver/login`, `/driver/transport`

### Objectif
Exécuter le trajet scolaire et publier la position GPS.

### Actions
1. Se connecter
2. Démarrer un trajet (`TransportTrip`)
3. Envoyer des positions (`TransportLocation`)
4. Mettre en pause / terminer

### Qui consomme ces données ?
- Admin : transport live
- Parent / élève : suivi selon droits

### Phrase
> « Le chauffeur est la source temps réel du module transport. »

---

## 2.7 Tableau récap “qui fait quoi” (à mémoriser)

| Action | Admin | Prof | Parent | Élève | Chauffeur |
|--------|:-----:|:----:|:------:|:-----:|:---------:|
| Créer une classe | Oui | Non | Non | Non | Non |
| Saisir une note | Non* | Oui | Non | Non | Non |
| Pointer une absence | Vue globale | Oui (son créneau) | Non | Non | Non |
| Voir absence enfant | Oui | Limité | Oui | Soi-même | Non |
| Demander attestation | Valide | Non | Non | Demande | Non |
| Suivre bus GPS | Oui | Non | Oui | Oui | Produit le GPS |
| Parler à l’IA | Oui (dashboard) | — | — | Oui | — |

\*L’admin gère la structure ; la saisie pédagogique courante est côté prof.

---

# 3. Architecture — détail approfondi

## 3.1 Vision d’ensemble

BoToSchool est une **application fullstack** :

- **Frontend** : interfaces React (App Router Next.js)
- **Backend** : Route Handlers (`app/api/.../route.ts`)
- **ORM** : Prisma
- **BDD** : PostgreSQL
- **IA** : OpenAI (+ RAG)
- **Déploiement** : Vercel (+ Neon souvent)

Ce n’est pas “un site HTML”.  
C’est une vraie application avec logique serveur.

## 3.2 Couches logicielles

```
┌──────────────────────────────────────────┐
│ 1. PRÉSENTATION (UI)                     │
│    app/*/page.tsx                        │
│    frontend/components/*                 │
│    Tailwind + design system Enterprise   │
└──────────────────┬───────────────────────┘
                   │ fetch / forms
┌──────────────────▼───────────────────────┐
│ 2. CONTRÔLE D’ACCÈS                      │
│    middleware.ts (cookie présent ?)      │
│    requireAdmin / requireProfessor ...   │
└──────────────────┬───────────────────────┘
                   │
┌──────────────────▼───────────────────────┐
│ 3. API / APPLICATION                     │
│    app/api/**/route.ts                   │
│    Validation Zod, règles métier         │
└──────────────────┬───────────────────────┘
                   │
┌──────────────────▼───────────────────────┐
│ 4. DOMAINE MÉTIER                        │
│    lib/* (classes, auth, transport...)   │
│    ai/* (chat, RAG, voix)                │
└──────────────────┬───────────────────────┘
                   │ Prisma Client
┌──────────────────▼───────────────────────┐
│ 5. PERSISTANCE                           │
│    PostgreSQL (~64 modèles)              │
└──────────────────────────────────────────┘
```

## 3.3 Dossiers du projet (savoir expliquer)

| Dossier | Rôle |
|---------|------|
| `app/` | Routes pages + layouts + API |
| `app/api/` | Backend REST |
| `frontend/components/` | Composants UI (admin, prof, parent, ui shadcn) |
| `lib/` | Auth, sécurité, services métier |
| `ai/` | OpenAI, prompts, RAG, STT |
| `prisma/` | Schéma + migrations + seed |
| `public/` | Images, logos, icônes PWA |
| `docs/` | Documentation soutenance |
| `deliverables/` | PDF / Excel / vidéos livrables |
| `middleware.ts` | Garde d’entrée des pages sensibles |

## 3.4 Pages vs API (distinction importante)

### Pages
- Servent l’interface
- Exemple : `/admin/classes` affiche le tableau des classes
- Peuvent être Server Components ou Client Components

### API
- Servent les données / actions
- Exemple : `GET /api/admin/students`, `POST /api/prof/grades`
- Toujours JSON
- C’est là que la sécurité “dure” se joue

## 3.5 Prisma + PostgreSQL

### Prisma
- On écrit les modèles dans `schema.prisma`
- Exemple mental : `Student`, `Classe`, `ClassScheduleSlot`, `StudentGrade`
- `prisma migrate` met à jour la base
- `prisma generate` crée le client TypeScript

### PostgreSQL
- Base relationnelle
- Relations : 1-N, N-N (via tables de jointure)
- Adaptée aux données scolaires structurées
- En prod : souvent Neon (Postgres managé)

### Exemples de relations à citer

1. **Parent ↔ Student** : un parent peut avoir plusieurs enfants  
2. **Classe ↔ ClassScheduleSlot** : une classe a plusieurs créneaux EDT  
3. **Student ↔ StudentGrade** : un élève a plusieurs notes  
4. **TransportTrip ↔ TransportLocation** : un trajet a plusieurs positions GPS  
5. **KnowledgeDocument ↔ KnowledgeChunk** : un document IA est découpé en chunks

## 3.6 Parcours technique complet (exemple notes)

```
[UI Prof]
   |
   | POST /api/prof/grades  { classId, module, semester, rows }
   v
[API Route]
   1. Lit cookie prof-token
   2. Vérifie JWT (signature + expiration)
   3. Vérifie que le prof a le droit sur cette classe/module
   4. Valide le payload
   v
[lib métier]
   Règles : semestre, indices de notes, élèves de la classe
   v
[Prisma]
   upsert / create StudentGrade
   v
[PostgreSQL]
   Données persistées
   v
[Réponse JSON success]
   UI affiche “Notes enregistrées”
```

## 3.7 Pourquoi cette architecture ? (argumentaire)

| Alternative | Pourquoi on ne l’a pas choisie (ou moins) |
|-------------|-------------------------------------------|
| Site PHP + MySQL “simple” | Moins adapté UI moderne / IA / PWA |
| Backend séparé (Nest) + front React | Plus lourd à déployer pour un projet école |
| NoSQL seul | Relations scolaires mieux en relationnel |
| Auth 100% localStorage | Moins sûr face au XSS |

### Phrase architecture

> « L’architecture est un monolithe modulaire Next.js : une app, plusieurs modules métier, une API interne, une base relationnelle. C’est simple à déployer et cohérent pour un ERP scolaire. »

---

# 4. Sécurité — détail approfondi

## 4.1 Objectifs de sécurité

1. Empêcher un utilisateur non connecté d’entrer
2. Empêcher un rôle d’agir comme un autre
3. Protéger les mots de passe
4. Limiter les abus (brute force)
5. Tracer les actions sensibles

## 4.2 Authentification JWT + cookies httpOnly

### Qu’est-ce qu’un JWT ?
Un jeton signé contenant des infos (id, rôle, expiration).  
Le serveur le signe avec `JWT_SECRET`.  
Personne ne peut le falsifier sans le secret.

### Pourquoi cookie httpOnly ?
| Stockage | Risque XSS |
|----------|------------|
| `localStorage` | JS malveillant peut lire le token |
| Cookie httpOnly | JS **ne peut pas** lire le cookie |

### Paramètres typiques
- `httpOnly: true`
- `sameSite: 'lax'`
- `secure: true` en production (HTTPS)
- expiration limitée

### Un cookie par rôle
Séparation nette :
- voler un cookie élève ≠ accéder à l’admin
- déconnexion d’un espace n’affecte pas forcément les autres de la même façon
- code plus clair (`requireAdmin` vs `requireStudent`)

## 4.3 Middleware (1re barrière)

Fichier : `middleware.ts`

### Ce qu’il fait
- Sur `/admin/*` : exige `admin-token`
- Sur `/prof/*` : exige `prof-token`
- Sur `/driver/*` : exige `driver-token`
- Si absent → redirect login
- Les routes `/api/*` sont **bypass** (gérées autrement)

### Ce qu’il ne fait PAS (point important pour le jury)
En Edge Runtime, le middleware **ne vérifie pas la signature JWT**.  
Il vérifie surtout la **présence** du cookie.

> Donc le middleware protège la navigation UI,  
> mais la **véritable autorisation** est dans les API.

## 4.4 RBAC (Role-Based Access Control)

### Définition
On attache des permissions à un **rôle**, pas à chaque utilisateur un par un.

### Dans BoToSchool
Niveaux :
1. **Rôle portail** : admin / prof / parent / élève / chauffeur  
2. **Sous-rôle admin** : SUPER_ADMIN vs SCOLARITE  

### Contrôles API (2e barrière, la vraie)
Exemples de garde-fous :
- `requireAdmin(request)`
- `requireProfessor(request)`
- `requireParent(request)`
- etc.

Ils :
1. lisent le cookie
2. vérifient le JWT
3. chargent l’utilisateur
4. refusent si rôle insuffisant (401/403)

### Exemple d’attaque bloquée
Un élève ouvre DevTools et appelle :
`POST /api/admin/students`
→ pas de `admin-token` valide → **refusé**.

## 4.5 Autres briques sécurité

| Brique | Rôle |
|--------|------|
| **bcrypt** | Hash des mots de passe (non réversible) |
| **Rate limiting** | Limite tentatives login / spam API |
| **CSRF** | Protège les actions sensibles (double-submit) |
| **AuditLog** | Trace qui a fait quoi côté admin |
| **Zod / validation** | Rejette les payloads invalides |
| **HTTPS prod** | Chiffre le transport |

## 4.6 Schéma sécurité à expliquer

```
Requête utilisateur
        │
        ▼
[Middleware] cookie présent ? ──Non──► Login
        │ Oui
        ▼
[Page UI]
        │ action (fetch API)
        ▼
[API] JWT valide ? rôle OK ? ──Non──► 401/403
        │ Oui
        ▼
[Métier + Prisma]
        │
        ▼
[PostgreSQL]
```

## 4.7 Phrases sécurité (apprendre)

1. > « Cookies JWT httpOnly pour éviter le vol de session via XSS. »  
2. > « Middleware = filtre pages ; API = contrôle réel. »  
3. > « RBAC : chaque rôle a son périmètre. »  
4. > « Mots de passe hashés bcrypt, jamais stockés en clair. »

---

# 5. Modules clés — détail métier + technique

## 5.1 EDT (Emploi du temps)

### Problème résolu
Organiser qui enseigne quoi, quand, où, à quelle classe.

### Données
Modèle central : `ClassScheduleSlot`
- jour (`dayOfWeek`)
- `startTime` / `endTime`
- matière (`subject`)
- salle (`room`)
- classe
- professeur assigné

Autres : `Room` (capacité), import Excel admin.

### Fonctionnalités
- Création manuelle / génération / import XLSX
- Affichage grille responsive
- Export PDF/Excel
- Vue différente admin / prof / élève / parent

### À dire
> « L’EDT est le squelette pédagogique : beaucoup de modules (absences, retards, notes contextuelles) s’appuient sur les créneaux. »

---

## 5.2 Notes

### Problème résolu
Remplacer les carnets papier / Excel prof par une saisie structurée.

### Données
- `ModuleParAnnee` : matières par niveau
- `ModuleGradeConfig` : nombre de notes
- `StudentGrade` : valeurs saisies

### Flux prof
1. Sélectionne classe  
2. Sélectionne module (parmi ceux qu’il enseigne)  
3. Choisit semestre 1 ou 2  
4. Configure le nombre de notes  
5. Remplit la grille  
6. Enregistre  

### Droits
Le prof ne note que **ses** modules/classes (contrôlé API).

### À dire
> « Les notes sont liées au couple classe-module-semestre, avec configuration flexible du nombre d’évaluations. »

---

## 5.3 Absences & retards

### Problème résolu
Suivi fiable de présence, visible admin/familles.

### Données
- `ClassAbsence`
- `ClassStudentLateness`
- `ClassProfessorLateness`

### Flux
1. Prof ouvre un créneau EDT  
2. Choisit la date  
3. Coche absents / saisit retards  
4. Parent voit l’info dans son espace  
5. Admin a la vision consolidée  

### Valeur
- Transparence
- Preuves / historique
- Moins de litiges “je n’étais pas au courant”

---

## 5.4 Bulletin

### Problème résolu
Traiter les bulletins (y compris PDF scannés).

### Capacités
- Gestion admin `/admin/bulletin`
- Extraction PDF
- OCR via **pdf.co** si bulletin image/scan
- Passage vers Excel / traitement
- Consultation côté élève

### Intégration
`PDF_CO_API_KEY` côté serveur.

### À dire
> « Le module bulletin combine document PDF et OCR pour réduire la saisie manuelle. »

---

## 5.5 Attestations

### Problème résolu
Workflow administratif lent (demande orale → secrétariat → attente).

### Workflow détaillé
1. **Élève** crée une `AttestationRequest`  
2. Statut : en attente  
3. **Admin** valide ou refuse  
4. Génération document (PDF)  
5. Vérification publique possible via `/verify/attestation/[id]` (QR / lien)

### Pourquoi c’est un bon exemple ERP
Parce qu’il y a :
- demande
- état
- validation
- document
- vérification externe

### À dire
> « Ce n’est pas un bouton magique : c’est un circuit de validation traçable. »

---

## 5.6 Transport

### Problème résolu
Savoir si le bus est en route, où il est, qui est concerné.

### Données
- `BusTransport`, `TransportRoute`, `RouteStudent`
- `TransportTrip` (trajet démarré/terminé)
- `TransportLocation` (points GPS)
- choix élèves / hébergement éventuel
- notifications transport

### Flux live
1. Chauffeur démarre le trajet  
2. Le téléphone envoie lat/long régulièrement  
3. Admin voit le live  
4. Parent/élève peuvent suivre selon configuration  

### À dire
> « Le transport live montre que BoToSchool gère aussi le monde physique en temps réel, pas seulement des formulaires. »

---

## 5.7 IA (assistant)

### Problème résolu
L’utilisateur ne sait pas toujours où cliquer / quoi demander à l’administration.

### Composants
| Brique | Techno | Rôle |
|--------|--------|------|
| Chat | OpenAI `gpt-4o-mini` | Réponses langage naturel |
| TTS | OpenAI `tts-1-hd` | L’assistant parle |
| STT | Web Speech API | L’utilisateur parle |
| RAG | embeddings + chunks | Réponses ancrées sur docs école |
| UI | `/assistant` + robot 3D éventuel | Expérience immersive |

### RAG en simple
1. On enregistre des documents (`KnowledgeDocument`)  
2. On les découpe (`KnowledgeChunk`)  
3. On cherche les passages pertinents  
4. On les envoie au modèle avec la question  

### Limites honnêtes (bonne attitude jury)
- Dépend d’une clé API
- Peut se tromper si la base doc est vide
- Fallback local possible

### À dire
> « L’IA est un accélérateur d’accès à l’information scolaire, pas un remplacement de l’administration. »

---

## 5.8 Carte “modules ↔ rôles”

| Module | Admin | Prof | Parent | Élève | Chauffeur |
|--------|-------|------|--------|-------|-----------|
| EDT | Configure | Consulte/saisit lié | Consulte | Consulte | — |
| Notes | Structure | Saisit | Suit | Consulte | — |
| Absences | Global | Saisit | Consulte | Consulte | — |
| Bulletin | Traite | — | — | Consulte | — |
| Attestations | Valide | — | — | Demande | — |
| Transport | Configure/live | — | Suit | Suit | GPS |
| IA | Dashboard/KB | — | — | Assistant | — |

---

# 6. Démo 5–7 min — script ULTRA détaillé

## 6.1 Préparation (la veille + le jour J)

### Comptes
Prépare une fiche papier :

| Rôle | Email | Mot de passe | URL |
|------|-------|--------------|-----|
| Admin | … | … | /admin/login |
| Prof | … | … | /prof/login |
| Parent | … | … | /parent/login |
| Élève | … | … | /login |

Utilise le fichier :  
`deliverables/BoToSchool-Guide-Acces-Toutes-Fonctions.xlsx`

### Onglets Chrome
1. Admin déjà connecté  
2. Élève ou Parent  
3. Assistant  
4. PDF doc technique (secours)

### Checklist technique
- [ ] Site joignable
- [ ] Hotspot téléphone prêt
- [ ] Données de démo présentes (classe test)
- [ ] Une question IA testée (“Quelles sont les horaires de la bibliothèque ?” ou question métier réelle de ta KB)

---

## 6.2 Script minute par minute (paroles exactes)

### 0:00–0:45 — Accroche
**Écran :** page login / logo

**Dire :**  
> « Bonjour. Je vais vous présenter BoToSchool, un portail ERP scolaire intelligent.  
> Le problème de départ : l’information scolaire est dispersée entre papier, Excel et messageries.  
> Notre solution : une plateforme unique, multi-rôles, avec base de données centrale et assistant IA. »

*(Respire. Clique login admin.)*

---

### 0:45–2:00 — Admin / organisation
**Écran :** `/admin/dashboard` puis `/admin/classes`

**Dire :**  
> « Voici l’espace administration. Le dashboard donne une vision globale.  
> Je rentre dans Classes : c’est le cœur pédagogique.  
> On gère les groupes et l’emploi du temps — jour, heure, matière, salle, professeur. »

**Montrer :** une grille EDT ou une classe avec créneaux.

**Dire :**  
> « Ces créneaux ne sont pas décoratifs : ils servent ensuite aux absences et au suivi prof. »

---

### 2:00–2:50 — Un 2e module admin (choisir UN)
Option A — Absences  
Option B — Trésorerie  
Option C — Attestations

**Dire (Absences) :**  
> « L’administration a une vue consolidée des absences, alimentée notamment par les saisies professeurs. »

**Dire (Trésorerie) :**  
> « Au-delà du pédagogique, l’ERP gère aussi les paiements mensuels des familles. »

**Dire (Attestations) :**  
> « Voici un workflow : demandes élèves, validation administrative, document généré. »

---

### 2:50–3:40 — Bulletin OU Transport (différenciant)
**Si Bulletin :**  
> « Le module bulletin traite les PDF, avec OCR via pdf.co pour les documents scannés, afin de limiter la ressaisie. »

**Si Transport :**  
> « Ici le transport live : le chauffeur envoie sa position GPS, et l’établissement suit le trajet en temps réel. »

---

### 3:40–5:00 — Changer de rôle
Déconnecte ou ouvre l’onglet Parent/Élève.

**Si Parent :**  
> « Même base de données, autre interface. Le parent ne voit que ses enfants : absences, communication, transport. C’est le RBAC appliqué à l’UX. »

**Si Élève :**  
> « L’élève consulte ses notes, son calendrier, et peut demander une attestation en self-service. »

---

### 5:00–6:10 — IA
Ouvre `/assistant`

Pose une question courte préparée.

**Dire :**  
> « L’assistant utilise OpenAI, avec possibilité de synthèse vocale.  
> Grâce au RAG, on peut ancrer les réponses sur la documentation de l’établissement.  
> L’IA accélère l’accès à l’information, sans remplacer l’administration. »

---

### 6:10–7:00 — Clôture technique
**Écran :** éventuellement schéma / PDF architecture

**Dire :**  
> « Côté technique : Next.js 16, React 19, TypeScript, Prisma, PostgreSQL, authentification JWT en cookies httpOnly, middleware + contrôles API RBAC, OpenAI, déploiement Vercel.  
> Environ 64 modèles Prisma couvrent le métier scolaire.  
> Je reste à votre disposition pour les questions. »

---

## 6.3 Si ça plante

| Problème | Plan B |
|----------|--------|
| Site down | PDF + captures + Excel guide accès |
| Login échoue | Compte de secours déjà ouvert dans un autre navigateur |
| IA sans clé | Expliquer le module + montrer l’UI + doc ASSISTANT |
| Transport vide | Expliquer le flux + modèle Trip/Location |

---

# 7. Questions jury — banque DÉTAILLÉE

## 7.1 Questions produit

**Q1. Pourquoi un ERP scolaire plutôt qu’un site ?**  
R : Parce qu’il y a des processus métier récurrents (notes, absences, paiements, attestations), des rôles, des droits, une base relationnelle et des workflows d’état. Un site vitrine n’a pas ça.

**Q2. Quel est le bénéfice mesurable ?**  
R : Moins de double saisie, information parents plus rapide, traçabilité, self-service élève (attestations), suivi transport temps réel.

**Q3. Qui sont les utilisateurs prioritaires ?**  
R : Admin/scolarité (pilotage), puis profs (saisie quotidienne), puis parents/élèves (consultation), chauffeur pour le module transport.

## 7.2 Questions architecture

**Q4. C’est un monolithe ou des microservices ?**  
R : Monolithe modulaire Next.js. Un déploiement, plusieurs modules métier. Plus simple pour ce périmètre qu’une armée de microservices.

**Q5. Où est le backend ?**  
R : Dans `app/api` : des Route Handlers Next.js. Pas besoin d’un serveur Express séparé.

**Q6. Pourquoi Prisma ?**  
R : Schéma lisible, migrations, client typé TypeScript, productivité et sécurité de types.

**Q7. SQLite ou Postgres ?**  
R : SQLite possible en dev local ; PostgreSQL en production pour la robustesse et la concurrence.

## 7.3 Questions sécurité

**Q8. Comment empêcher qu’un parent voie un autre élève ?**  
R : Les API parent chargent d’abord les enfants liés au compte, puis filtrent toutes les requêtes sur ces IDs.

**Q9. JWT expire ?**  
R : Oui, le token a une durée de vie ; au-delà, reconnecting nécessaire.

**Q10. Middleware Edge insuffisant ?**  
R : Oui s’il était seul. C’est pourquoi chaque API revalide le JWT et le rôle.

**Q11. Données sensibles ?**  
R : Notes, absences, infos familles → d’où HTTPS, auth forte, cloisonnement des rôles, logs d’audit.

## 7.4 Questions modules

**Q12. L’import EDT Excel ?**  
R : L’admin importe un fichier ; le parseur crée/maj classes, profs, modules, salles, créneaux selon le format supporté.

**Q13. Comment le prof “possède” une classe ?**  
R : Via les créneaux EDT où il est assigné ; les listes classes/notes sont dérivées de ces affectations.

**Q14. pdf.co obligatoire ?**  
R : Seulement pour l’OCR des PDF scannés. Sans clé, d’autres fonctions bulletin peuvent rester disponibles selon config.

**Q15. L’IA remplace-t-elle le secrétariat ?**  
R : Non. Elle oriente et répond. Les validations officielles (attestations, décisions) restent humaines.

## 7.5 Questions projet / soutenance

**Q16. Méthodologie ?**  
R : Approche itérative : auth → modèles Prisma → modules métier → portails rôles → IA → UI/PWA → docs/livrables.

**Q17. Tests ?**  
R : TypeScript (typecheck), Jest, Playwright e2e, tests manuels multi-rôles.

**Q18. Difficulté n°1 ?**  
R : La multi-authentification (5 espaces) tout en gardant une UX cohérente et des API étanches.

**Q19. Difficulté n°2 ?**  
R : Faire cohabiter beaucoup de modules sans casser la cohérence des données (EDT ↔ absences ↔ notes).

**Q20. Et après le PFE ?**  
R : App mobile, push notifications, billetterie analytics, intégrations nationales (MASSAR), enrichissement RAG.

**Q21. Licence / coût IA ?**  
R : OpenAI est payant à l’usage ; on utilise un modèle économique (`gpt-4o-mini`) et un fallback si pas de clé.

**Q22. Scalabilité ?**  
R : Vercel scale le compute ; Postgres managé scale le stockage ; Redis optionnel pour cache/rate-limit.

---

# 8. Fiches mémo “1 minute” par point

### Mémo 1 — Problème/Solution
Dispersion → ERP unique → vérité unique en base.

### Mémo 2 — Rôles
Admin pilote · Prof saisit · Parent suit · Élève consulte · Chauffeur GPS.

### Mémo 3 — Architecture
UI Pages → API → lib/ai → Prisma → Postgres.

### Mémo 4 — Sécurité
httpOnly JWT · Middleware · RBAC API · bcrypt · rate limit · audit.

### Mémo 5 — Modules
EDT cœur · Notes/Absences quotidiens · Bulletin/Attestations docs · Transport live · IA aide.

### Mémo 6 — Démo
Admin EDT → module métier → autre rôle → IA → stack.

### Mémo 7 — Questions
Toujours : définir → expliquer flux → citer sécurité/rôle → conclure bénéfice.

---

# 9. Entraînement recommandé (intensif)

| Jour | Matin | Après-midi |
|------|-------|------------|
| J-3 | §1 + §2 à voix haute | Dessiner l’architecture sur papier |
| J-2 | §4 sécurité + §5 modules | Démo complète 2 fois |
| J-1 | Banque questions §7 | Démo + anti-blanc |
| Jour J | Relire mémos §8 | Respire, souris, montre l’écran |

---

# 10. Phrase finale universelle

> « BoToSchool démontre qu’on peut concevoir un ERP scolaire moderne :  
> multi-acteurs, données centralisées, sécurité par rôles, modules métier complets, et une couche IA utile.  
> L’architecture Next.js / Prisma / PostgreSQL permet de livrer vite tout en restant professionnel et extensible. »

---

*Compléments : `docs/GUIDE_SOUTENANCE.md` · PDF dans `deliverables/`*
