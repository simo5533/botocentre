# Rapport de refonte visuelle BotoSchool

**Date :** 5 août 2026  
**Périmètre :** design system, shells, navigations, headers, KPI, tableaux, formulaires, login, chauffeur, accessibilité  
**Contrainte respectée :** aucune modification de logique métier, API, permissions, routes, auth, validations ni champs backend

---

## 1. Problèmes identifiés

### Architecture & navigation
- Quatre menus mobiles **dupliqués** (Admin / Élève / Parent / Prof) avec rayons, ombres et offsets sticky différents
- Trois docks bas (`MobileBottomNav`, `ParentMobileBar`, `ProfMobileBar`) **jamais montés** alors que le CSS réservait 5,75 rem de padding
- Sidebar Admin mobile **morte** (`sidebarOpen` jamais mis à `true`) en parallèle d’un tiroir portal
- Double comptage du safe-area iOS (`4.5rem + env(safe-area)`) sous un header qui l’incluait déjà
- Mélange `min-h-screen` / `min-h-dvh` / `h-screen` entre les rôles
- Sidebar Admin plate : 25+ entrées sans regroupement

### Design system
- Tokens incomplets (pas de `--bs-primary-hover`, ombres noires génériques, bordures hex vs rgba)
- Focus visible jaune lime (`rgba(227, 239, 38)`) hors identité
- Règle tactile trop large (`a` + `input` + `button`) qui déformait les liens inline
- Hover animé sur **toutes** les `.portal-card`, y compris non cliquables
- Anneaux de focus hétérogènes (input 2 px vs select/checkbox 3 px, tokens shadcn vs BotoSchool)

### Contenu & lisibilité
- KPI empilés en colonne unique même sur desktop large
- Tableaux métier (parent/élève/prof) en `overflow-x-auto` brut sans indicateur de scroll
- Login : `body { overflow: hidden }` permanent + cascades Framer jusqu’à 0,7 s
- Graphie « BoToSchool » / « BoTo School » et libellés « Étudiant » hors norme produit
- Espace chauffeur : boutons trop petits, pas de confirmation avant arrêt

### Dette CSS
- Classes orphelines (`.portal-mobile-dock*`, `.portal-mobile-main`, `.admin-mobile-header`)
- `100vw` dans les drawers → risque de scroll horizontal avec scrollbar

---

## 2. Modifications réalisées

### Design system (`app/globals.css`)
- Palette Enterprise Blue normalisée (`--bs-primary-hover`, `--bs-primary-soft: #E9F1FF`, états métier, bordures rgba navy)
- Tokens d’espacement, rayons (`control` / `card` / `panel` / `hero`), ombres navy, durées, z-index, gabarits (header, sidebar 272 px, contenu max 1600 px, safe-areas)
- Typographie Inter en source de vérité
- Garde-fou `html, body { max-width: 100% }` **sans** `overflow-x: hidden` global
- Utilitaires : `.portal-content-shell`, `.portal-page-padding`, `.portal-mobile-navbar*`, `.portal-kpi-grid`, `.portal-page-header*`, `.portal-table-scroll` (ombres de bord sur scroll)
- Focus visible bleu BotoSchool ; cibles tactiles ≥ 44 px ciblées (plus sur tous les `a`)
- Hover cartes limité aux éléments interactifs ; `prefers-reduced-motion` renforcé

### Layouts & shells
- **AdminShell** : sidebar desktop sectionnée (Pilotage, Élèves, Pédagogie, Communication, Transport, Administration, Paramètres) avec sections repliables + mémorisation scroll/état ; code mobile mort retiré ; `AdminMobileNav` sticky ; contenu `portal-content-shell`
- **ParentShell / ProfShell** : `min-h-dvh`, barre mobile unifiée, padding / max-width cohérents
- **DashboardShell** : drawer interne remplacé par `StudentMobileNav` partagé ; padding unifié
- **PortalNavSidebar** : `h-dvh`, animations d’entrée allégées

### Navigation
- Nouveau composant unique `PortalServicesDrawer` (Escape, focus trap retour, `aria-modal`, largeur `min(100%, 20rem)` sans `100vw`)
- Wrappers minces : `AdminMobileNav`, `StudentMobileNav`, `ParentMobileNav`, `ProfMobileNav`
- Suppression des docks orphelins

### Headers & pages
- `PageHeader` aligné sur le gabarit mobile (titre puis actions) / desktop (ligne)
- Login : scroll body libre, une seule animation d’entrée, `autocomplete`, graphie BotoSchool, « Élève »

### KPI & tableaux
- Grille `.portal-kpi-grid` (auto-fit ≥ 360 px) sur dashboards admin et élève
- KPI hauteur pleine de rangée
- Conteneurs `.portal-table-scroll` sur absences / EDT parent, élève, prof

### Formulaires & boutons
- Checkbox / Switch / Input / Textarea / Select : anneau focus BotoSchool unifié, hauteur Switch 24×44 px

### Chauffeur
- Boutons Start / Pause / Terminer en 56 px pleine largeur
- Confirmation avant fin de trajet
- État GPS annoncé texte + icône (`role="status"`)

### Marque & terminologie
- Script `scripts/normalize-brand-terms.mjs` : 75 « BotoSchool », 95 « Élève » dans l’UI TSX (64 fichiers)

### Animations
- `PageEnter` : `y: 6`, 220 ms, courbe produit
- Drawers : spring 380 / 32 ; reduced-motion respecté

---

## 3. Fichiers modifiés / créés / supprimés

### Créés
- `frontend/components/portal/PortalServicesDrawer.tsx`
- `scripts/normalize-brand-terms.mjs`

### Supprimés
- `frontend/components/mobile/MobileBottomNav.tsx`
- `frontend/components/mobile/ParentMobileBar.tsx`
- `frontend/components/mobile/ProfMobileBar.tsx`

### Modifiés (principaux)
- `app/globals.css`
- `app/login/page.tsx`
- `app/dashboard/page.tsx`
- `app/admin/(panel)/dashboard/page.tsx`
- `app/driver/transport/page.tsx`
- `app/parent/absences/page.tsx`, `app/parent/dashboard/page.tsx`
- `app/prof/dashboard/page.tsx`
- `frontend/components/admin-v2/AdminShell.tsx`
- `frontend/components/admin-v2/AdminMobileNav.tsx`
- `frontend/components/dashboard-v2/DashboardShell.tsx`
- `frontend/components/dashboard-v2/DashboardV2.tsx`
- `frontend/components/parent/ParentShell.tsx`, `ParentMobileNav.tsx`
- `frontend/components/prof/ProfShell.tsx`, `ProfMobileNav.tsx`
- `frontend/components/StudentMobileNav.tsx`
- `frontend/components/portal/PortalNavSidebar.tsx`
- `frontend/components/admin-ui/PageHeader.tsx`, `EmptyState.tsx`
- `frontend/components/ui/{input,textarea,select,checkbox,switch}.tsx`
- `frontend/components/motion/PageEnter.tsx`
- `frontend/components/dashboard/{AbsencesSection,CalendarSection}.tsx`
- + 64 fichiers de normalisation marque / « Élève »

---

## 4. Composants réutilisables créés

| Composant | Rôle | Utilisé par |
|-----------|------|-------------|
| `PortalServicesDrawer` | Déclencheur + tiroir mobile unique (focus, Escape, lock scroll, brand) | Admin / Élève / Parent / Prof `*MobileNav` |
| Classes `.portal-content-shell` / `.portal-page-padding` | Gabarit contenu borné 1600 px | AdminShell, ParentShell, ProfShell, DashboardShell |
| `.portal-mobile-navbar*` | Barre sticky unifiée sous le header | Via `PortalServicesDrawer` sticky |
| `.portal-kpi-grid` | Grille KPI hauteur égale | Dashboards admin & élève |
| `.portal-table-scroll` | Scroll horizontal maîtrisé + ombres de bord | Absences / EDT parent, élève, prof |
| `.portal-page-header*` | En-tête de page mobile/desktop | `PageHeader` admin |
| `.admin-nav-section-label` | Titres de section sidebar Admin | AdminShell |

---

## 5. Vérifications effectuées

| Contrôle | Résultat |
|----------|----------|
| `npx tsc --noEmit` (avant final) | ✅ OK |
| `npx next build` | ✅ OK (compile + TypeScript + pages) |
| ESLint CLI | ⚠️ Projet encore en `.eslintrc.json` (ESLint 10 attend `eslint.config.*`) — pas de régression introduite |
| IDE lints sur fichiers clés | ✅ Aucune erreur |
| Login 320×568 (Playwright) | ✅ Pas de scroll horizontal (`scrollWidth === clientWidth`) ; carte lisible |
| Build prod routes | ✅ Toutes les routes conservées |

### Limites encore présentes
- Certaines pages admin (bulletin, absences, transport, décisions, EDT) n’ont **pas** encore de variante cartes mobile dédiée : elles restent en scroll horizontal **contrôlé** (`.admin-table-wrap` / `.portal-table-scroll`)
- Dark mode : non poussé (tokens `.dark` partiels) — pas de contrôle trompeur ajouté
- KPI Admin : pas encore de skeleton intégré dans `KPICard` (présent côté wrapper élève `KpiCard`)
- Un second `tsc` pendant `next dev` a échoué sur `.next/dev/types/routes.d.ts` **généré** (fichier corrompu par concurrence build/dev) — hors source

---

## 6. Régressions évitées

| Domaine | Statut |
|---------|--------|
| Routes | Conservées (build liste complète) |
| API / fetch | Non modifiés |
| Auth / cookies / tokens | Non modifiés |
| Permissions / filtrage `SCOLARITE` | Conservé (`getNavigationForRole`) |
| Validations formulaires | Conservées (login : mêmes contrôles) |
| Noms de champs backend | Intact |
| Données / Prisma | Intact |
| Textes métier importants | Reformulés uniquement « Élève » / « BotoSchool » |

---

## Synthèse produit

Le portail partage désormais **une seule source de vérité visuelle**, **une navigation mobile unique**, une **sidebar Admin structurée**, des **conteneurs et paddings homogènes**, et une page de **connexion utilisable** (clavier, scroll, contraste). L’expérience sous `lg` est clairement « app », à partir de `lg` clairement « ERP desktop », sans mélange dock + sidebar sur la même largeur.

Prêt pour une démonstration commerciale, sous réserve de poursuivre éventuellement les variantes cartes sur les tableaux admin les plus denses (bulletin, EDT).
