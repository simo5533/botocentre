# Guide de soutenance — BoToSchool

Document pour **préparer et réussir la soutenance orale**.  
À lire plusieurs fois ; s’entraîner à voix haute avec le script démo.

---

## 1. Pitch en 30 secondes (à apprendre par cœur)

> **BoToSchool** est un **portail ERP scolaire intelligent** qui centralise, sur une seule plateforme web, la gestion de l’établissement pour **l’administration**, les **professeurs**, les **parents** et les **élèves**.  
> Il couvre la scolarité (classes, emploi du temps, absences, notes, bulletins, attestations), les services (transport, cantine, orientation) et un **assistant IA conversationnel et vocal**.  
> Stack : **Next.js 16**, **React 19**, **Prisma**, **PostgreSQL**, déployé sur **Vercel**.

---

## 2. Problème → Solution

| Problème (école classique) | Solution BoToSchool |
|----------------------------|---------------------|
| Infos dispersées (papier, Excel, WhatsApp) | Une seule plateforme multi-rôles |
| Parents peu informés (absences, notes) | Espace parent dédié + notifications |
| Profs sans outil simple pour notes/absences | Espace professeur (notes, absences, EDT, rapports) |
| Demandes d’attestations lentes | Workflow élève → admin + vérification publique |
| Pas d’aide 24/7 pour l’élève | Assistant IA (chat + voix) |

**Phrase clé :**  
*« BoToSchool n’est pas juste un site vitrine : c’est un vrai ERP éducatif avec des rôles, des droits, une base de données métier et de l’intelligence artificielle. »*

---

## 3. Acteurs (rôles) — à connaître parfaitement

```mermaid
flowchart LR
  Admin[Admin / Scolarité]
  Prof[Professeur]
  Parent[Parent]
  Eleve[Élève]
  Chauffeur[Chauffeur]
  Admin --> BDD[(PostgreSQL)]
  Prof --> BDD
  Parent --> BDD
  Eleve --> BDD
  Chauffeur --> BDD
```

| Rôle | URL | Cookie | Que fait-il ? |
|------|-----|--------|----------------|
| **Admin / Scolarité** | `/admin` | `admin-token` | Tout : élèves, classes, EDT, finances, bulletin, transport, personnel… |
| **Professeur** | `/prof` | `prof-token` | Classes, notes, absences/retards, EDT, rapports, communication parents |
| **Parent** | `/parent` | `parent-token` | Absences, communication, orientation, galerie, transport, objets perdus |
| **Élève** | `/dashboard` | `auth-token` | Notes, absences, attestations, calendrier, cantine, transport, assistant |
| **Chauffeur** | `/driver` | `driver-token` | Démarrer/arrêter trajet, GPS live |

**RBAC admin :**  
- `SUPER_ADMIN` : tout (personnel, paramètres, audit)  
- `SCOLARITE` : opérationnel sans les 3 menus sensibles  

---

## 4. Fonctionnalités par module (carte mentale orale)

### Pédagogie
- Classes & groupes
- Emploi du temps (créneaux, salles, import Excel)
- Absences & retards (élève + prof)
- Notes / modules / semestres
- Bulletins (PDF + OCR pdf.co)
- Décisions (passage / redoublement)

### Administratif
- Étudiants & inscriptions
- Attestations (demande → validation → QR / verify public)
- Personnel (admins, profs)
- Archives d’effectifs
- MASSAR (file de sync)
- Audit logs

### Finance & services
- Trésorerie / paiements mensuels
- Cantine & menus
- Garde déjeuner
- Transport (lignes, bus, trajet live GPS)

### Communication & vie scolaire
- Messages parents / classe
- Association parents
- Orientation & concours
- Galerie photos
- Objets perdus
- Calendrier

### Intelligence
- Assistant chat (OpenAI)
- Voix (TTS OpenAI + STT navigateur)
- Base de connaissances (RAG)
- Dashboard IA admin (KPI)

---

## 5. Architecture technique (expliquer au jury)

### Schéma en 4 couches

```
[ Navigateur / PWA ]
        │
        ▼
[ Next.js 16 App Router ]
   pages (app/) + API (app/api/)
        │
        ├── Middleware (garde cookies)
        ├── lib/ (métier + auth + sécurité)
        ├── ai/  (OpenAI, RAG, voix)
        └── frontend/ (composants UI)
        │
        ▼
[ Prisma ORM ]
        │
        ▼
[ PostgreSQL (~64 modèles) ]
```

### Pourquoi ces choix ? (réponses jury)

| Choix | Pourquoi |
|-------|----------|
| **Next.js App Router** | Frontend + API dans un seul projet, SSR, perf, déploiement Vercel |
| **TypeScript** | Moins d’erreurs, code maintenable |
| **Prisma** | Schéma clair, migrations, typage auto |
| **PostgreSQL** | Fiable en production (Neon), relations complexes |
| **JWT en cookies httpOnly** | Pas de token dans le localStorage (plus sûr XSS) |
| **OpenAI gpt-4o-mini** | Bon rapport qualité/coût pour l’assistant |
| **Tailwind + design system** | UI cohérente multi-portails |

### Structure du code (phrases utiles)

- `app/` → routes pages et API  
- `frontend/components/` → interface  
- `lib/` → logique métier (auth, classes, transport…)  
- `ai/` → assistant, RAG, voix  
- `prisma/schema.prisma` → modèle de données  

---

## 6. Sécurité (souvent posée en question)

1. **Auth séparée par rôle** : 5 cookies JWT distincts  
2. **Middleware** : bloque l’accès aux pages sans cookie  
3. **Vérification JWT côté API** : `requireAdmin`, `requireProfessor`, etc.  
4. **Mots de passe** : hash **bcrypt**  
5. **CSRF** : mécanisme double-submit (rollout progressif)  
6. **Rate limiting** : limite les abus login / API  
7. **Audit logs** : traçabilité des actions admin  

**Phrase :**  
*« La sécurité est multi-couches : cookie httpOnly + middleware + contrôle dans chaque route API + RBAC. »*

---

## 7. Base de données — comment en parler

> « Le modèle Prisma compte environ **64 entités**. Les piliers sont :  
> **Student / Parent / Admin**, **Classe** et **ClassScheduleSlot** (EDT),  
> absences et notes, paiements, transport (bus, trajets, GPS),  
> attestations, orientation, et la couche IA (chat + knowledge base). »

Entités à citer si on te demande un exemple de relation :

- Un **Parent** est lié à plusieurs **Student**  
- Une **Classe** a des **ClassScheduleSlot** (créneaux) assignés à un prof  
- Une **AttestationRequest** appartient à un élève et est traitée par l’admin  

---

## 8. Script démo live (5–7 minutes)

Prépare **3 comptes** (admin, prof ou parent, élève) + éventuellement un PDF bulletin.

| Temps | Quoi montrer | Ce que tu dis |
|-------|--------------|---------------|
| 0:00–0:40 | Login + logo | « Portail unique, identité BoToSchool, accès selon le rôle. » |
| 0:40–2:00 | Admin dashboard → Classes (EDT) | « Cœur ERP : organisation pédagogique. » |
| 2:00–2:40 | Absences **ou** Trésorerie | « Suivi opérationnel / financier. » |
| 2:40–3:30 | Bulletin **ou** Attestations | « Workflow documentaire réel. » |
| 3:30–4:20 | Transport live **ou** Orientation | « Services au-delà du classique. » |
| 4:20–5:20 | Espace parent **ou** élève | « Chaque acteur a sa vue. » |
| 5:20–6:20 | `/assistant` (1 question + voix) | « Différenciant IA. » |
| 6:20–7:00 | Slide tech | « Next 16, Prisma, Postgres, JWT, OpenAI, Vercel. » |

**Règles d’or démo :**
- Maximum **3 rôles**
- Ne pas ouvrir tout le menu admin
- Avoir un plan B offline (captures / PDF livrables) si le réseau tombe

---

## 9. Plan de soutenance orale type (15–20 min)

1. **Introduction** (1 min) — sujet, contexte école, objectif  
2. **Analyse du besoin** (2 min) — acteurs, problèmes  
3. **Solution & fonctionnalités** (4 min) — modules clés  
4. **Architecture & stack** (3 min) — schéma + justifications  
5. **Démonstration** (5–7 min) — script ci-dessus  
6. **Sécurité / tests / déploiement** (2 min)  
7. **Bilan & perspectives** (1–2 min) — ce qui marche, améliorations futures  
8. **Questions**  

### Perspectives (à proposer spontanément)

- Notifications push mobiles natives  
- App mobile React Native  
- Tableau de bord analytics plus poussé  
- Intégration MASSAR plus complète  
- Mode hors-ligne PWA enrichi  

---

## 10. Questions jury fréquentes + réponses courtes

**Q : C’est un site ou une vraie application ?**  
R : Application fullstack : UI + API + BDD + auth multi-rôles + métier scolaire.

**Q : Pourquoi Next.js et pas Laravel / Spring ?**  
R : Un seul langage (TypeScript), App Router + API Routes, déploiement simple Vercel, écosystème React pour l’UI moderne et l’IA côté front.

**Q : Comment gères-tu les droits ?**  
R : Rôles séparés (admin, prof, parent, élève, chauffeur), cookies JWT distincts, middleware + vérifs API, et RBAC SUPER_ADMIN / SCOLARITE.

**Q : Où est stockée la donnée ?**  
R : PostgreSQL via Prisma ; en local possible SQLite pour le dev ; prod typiquement Neon.

**Q : L’IA fait quoi exactement ?**  
R : Chat contextuel (OpenAI), synthèse vocale TTS, reconnaissance vocale navigateur, et RAG sur une base documentaire pour répondre avec le contenu de l’école.

**Q : Comment un parent voit les absences de son enfant ?**  
R : Compte parent lié aux élèves ; APIs parent filtrées sur ces liaisons ; affichage dans `/parent/absences`.

**Q : Comment le prof saisit les notes ?**  
R : Espace `/prof` : choix classe/module/semestre, configuration du nombre de notes, grille, enregistrement via API prof sécurisée.

**Q : Et le transport live ?**  
R : Le chauffeur démarre un trajet ; positions GPS enregistrées ; admin/parent/élève peuvent suivre selon leurs droits.

**Q : Tests ?**  
R : Jest (unitaires), Playwright (e2e), typecheck TypeScript, lint ; environnements de test documentés.

**Q : Difficultés rencontrées ?**  
*(prépare 2 exemples vrais)*  
Ex. : multi-auth cookies ; import EDT Excel ; OCR bulletins ; perf dashboards ; cohérence UI multi-portails.

**Q : Apports personnels ?**  
Cite : modules que **toi** as portés (EDT, purge, import classe test, charte UI, menu prof, logo PWA, docs…).

---

## 11. Documents à avoir sous la main le jour J

| Document | Emplacement |
|----------|-------------|
| Doc technique PDF | `deliverables/BoToSchool-Documentation-Technique-Complete.pdf` |
| Intégrations & fonctions | `deliverables/BoToSchool-Integrations-et-Fonctions.pdf` |
| Exigences soutenance | `deliverables/BoToSchool-Exigences-Soutenance.pdf` |
| Guide accès fonctions | `deliverables/BoToSchool-Guide-Acces-Toutes-Fonctions.xlsx` |
| Données test classe 15 | `deliverables/BoToSchool-Donnees-Test-Classe-15.xlsx` |
| Charte UI | `docs/BOTOSCHOOL-UI-CHARTER.md` |
| Architecture | `docs/ARCHITECTURE.md` |
| Ce guide | `docs/GUIDE_SOUTENANCE.md` |

Site prod (si déployé) : **https://botoschool.app**

---

## 12. Checklist veille de soutenance

- [ ] Comptes admin / prof / parent / élève testés  
- [ ] Démo trainée **2 fois chrono chrono sans notes  
- [ ] Pitch 30 s fluide  
- [ ] 3 slides max en secours (besoin / archi / bilan)  
- [ ] PDF livrables ouverts  
- [ ] Réseau / hotspot de secours  
- [ ] Réponses « difficultés » et « perspectives » prêtes  
- [ ] Logo / PWA OK (rafraîchir cache téléphone si besoin)

---

## 13. Phrases de clôture

> « BoToSchool montre qu’on peut concevoir un ERP scolaire moderne, multi-acteurs, sécurisé et enrichi par l’IA, avec une architecture web industrielle Next.js / Prisma / PostgreSQL.  
> Le projet est déployable, démontrable rôle par rôle, et extensible vers le mobile et les intégrations nationales comme MASSAR.  
> Je suis prêt à répondre à vos questions. »

---

*Bon courage pour la soutenance.*
