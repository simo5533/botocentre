# BotoSchool UI Charter — Enterprise Blue

Charte visuelle centralisée pour l’ERP scolaire BotoSchool.  
Source de vérité CSS : `app/globals.css` (`:root` → `--bs-*`).  
Tokens TypeScript : `lib/design-system.ts`.

## Palette

| Token | Valeur | Usage |
|-------|--------|--------|
| `--bs-app-bg` | `#EEF3F8` | Fond applicatif (hors fonds graphiques protégés) |
| `--bs-section-bg` | `#F4F7FB` | Sections / footers soft |
| `--bs-nav-bg` | `#E6EEF7` | Topbar / en-têtes de tables / chrome nav |
| `--bs-surface` | `#FFFFFF` | Cartes, modales, champs |
| `--bs-surface-soft` | `#F7F9FC` | Hover de lignes, surfaces secondaires |
| `--bs-surface-blue` | `#EAF2FF` | Accents bleus très légers |
| `--bs-navy` | `#102A43` | Texte fort / titres |
| `--bs-primary` | `#1E63E9` | Actions primaires |
| `--bs-primary-strong` | `#174EA6` | Hover / actif |
| `--bs-primary-soft` | `#DCE9FF` | Nav active, badges info |
| `--bs-accent-gold` | `#E9A72F` | Accent rare (2 %) |
| `--bs-text` | `#102A43` | Texte principal |
| `--bs-text-secondary` | `#40566D` | Texte secondaire |
| `--bs-text-muted` | `#6A7C8E` | Labels / hints |
| `--bs-border` | `#D7E1EC` | Bordures cartes |
| `--bs-border-strong` | `#BECBDC` | Bordures contrôles |
| `--bs-success` / soft | `#138A5B` / `#E5F6EF` | Succès |
| `--bs-warning` / soft | `#C87800` / `#FFF3D9` | Avertissement |
| `--bs-danger` / soft | `#C53B4D` / `#FDEBED` | Erreur |
| `--bs-info` / soft | `#1769AA` / `#E6F2FC` | Info |

Répartition cible : ~60 % fonds bleu-gris, ~30 % surfaces blanches, ~8 % bleu, ~2 % sémantique/or.

Les variables legacy `--botoschool-*` et tokens shadcn (`--primary`, `--card`, …) pointent vers `--bs-*` (un seul système).

## Typographie

- Famille : `system-ui, -apple-system, Inter, SF Pro Display, sans-serif` (déjà dans le projet, **aucune dépendance ajoutée**).
- Titre page : 22px/700 (mobile) · 26px/700 (desktop) — classe `.portal-title`
- Section : 18px/700
- Carte : 15–16px/600
- Navigation : 15px/600
- Corps : 14px/400–500
- Label : 13px/600
- Petit texte : 12px/500

Ne pas forcer le gras sur tout le contenu.  
Ne pas modifier la typographie **interne** des bannières protégées.

## Espacements

- Padding cartes : 14–16px mobile · 18–20px desktop
- Gap nav verticale : 4–6px
- Hauteur lignes nav : 48–52px
- Contenu : `max-w-7xl` sur shells parent/prof ; paddings shell admin `p-3 sm:p-4 lg:p-6`

## Rayons

| Token | Valeur |
|-------|--------|
| `--bs-radius-small` | 8px |
| `--bs-radius-control` | 10px |
| `--bs-radius-card` | 14px |
| `--bs-radius-large` | 18px |

## Ombres

| Token | Valeur |
|-------|--------|
| `--bs-shadow-small` | `0 2px 8px rgba(16, 42, 67, 0.05)` |
| `--bs-shadow-card` | `0 5px 18px rgba(16, 42, 67, 0.07)` |
| `--bs-shadow-modal` | `0 20px 50px rgba(16, 42, 67, 0.16)` |

Transition standard : `--bs-transition: 180ms ease-out`.

## Boutons

Composant : `frontend/components/ui/button.tsx`

- Primaire : `--bs-primary` (hauteur 40–44px, rayon 10px, texte 14px/600)
- Secondaire / outline : surface + bordure
- Ghost / tertiaire : transparent + hover `rgba(30, 99, 233, 0.08)`
- Danger : `--bs-danger`
- Focus : ring bleu accessible

## Formulaires

Composants : `input.tsx`, `textarea.tsx`, `select.tsx`, …

- Hauteur : 42–44px (`h-11`)
- Rayon : 10px
- Bordure : `--bs-border-strong`
- Fond : `--bs-surface`
- Focus : bordure primary + ring soft
- Erreur : `aria-invalid` → danger

## Tableaux

- Classes métier : `.admin-table*` dans `globals.css`
- Primitive : `frontend/components/ui/table.tsx`
- En-tête : `--bs-nav-bg`, texte 13px/600
- Hover ligne : `--bs-surface-soft`
- Scroll horizontal via conteneur `overflow-x-auto`

## Cartes

- Primitive shadcn `Card` : surface blanche, bordure `--bs-border`, rayon 14px, ombre card
- Cartes plume / KPI / split IA : **protégées** (`.portal-feather-card`, split layouts) — ne pas restyler

## Navigation

- Sidebar desktop : ~272px
- Drawer mobile : `min(88vw, 360px)`
- Items : fond transparent, hover soft primary, actif `--bs-primary-soft` + indicateur vertical 3px
- Topbar : `--bs-nav-bg` (`.portal-header-card`)
- Icônes : ~20px dans conteneurs 36px
- Liens / labels / modules : inchangés

## Responsive

Largeurs à vérifier : 360 · 390 · 430 · 768 · 1024 · 1280 · 1440.  
Safe areas mobiles respectées sur headers.  
Cibles tactiles ≥ 40px sur actions header / menu.

## Accessibilité

- Contraste AA sur texte / boutons / badges
- `focus-visible` sur contrôles
- `prefers-reduced-motion` sur `.service-menu-card`
- Attributs `aria-*` et sémantique HTML conservés
- Statuts : couleur **et** libellé/badge

## Zones visuelles protégées

Marqueur non visuel : `data-visual-lock="banner|background|ai-dashboard"`.

**Ne jamais modifier** (apparence interne, assets, `background-image`, composition) :

1. Fonds / thème : `.portal-theme-bg`, `.login-feather-bg`, `PortalThemeBackground`, `LoginFeatherBackground`
2. Sidebars photo : `.services-sidebar*`, `.admin-sidebar-panel` (images service-bar)
3. Bannières : `AdminHeroBanner`, `.admin-hero-banner`, `StudentFeatherCard` (variant primary / book), `hero-card`, enveloppe header
4. Dashboard IA admin : `app/admin/(panel)/dashboard/page.tsx`, `KPICard`, `AdminAIAssistantCard`, décor plume, `TreasuryAnalyticsBot` / recharts
5. Logo : chemins `lib/portal-brand.ts` + fichiers `public/logos/*`
6. Illustrations / mascottes assistant : assets robot, thèmes assistant isolés

Les styles Enterprise s’appliquent **autour** de ces zones (chrome, listes, formulaires, tables de gestion), jamais à l’intérieur.

## Identité par rôle

| Rôle | Route | Note |
|------|-------|------|
| Admin | `/admin/*` | Sobre, navy + primary |
| Prof | `/prof/*` | Même base |
| Parent | `/parent/*` | Même base, nav soft |
| Élève | `/dashboard/*` | Même système ; illustrations existantes conservées |
| Auth | `/login`, `*/login`, `/inscription` | Surfaces blanches sur fond plume protégé |
