# Analyse visuelle BoToSchool — Mobile & PC

Document de **revue UI/UX responsive** de tout le portail BoToSchool.  
Référence code : `app/globals.css`, shells (`AdminShell`, `DashboardShell`, `ParentShell`, `ProfShell`), composants `*MobileNav` / `MobileBottomNav`.

**Breakpoints Tailwind utilisés**

| Alias | Largeur | Usage principal |
|-------|---------|-----------------|
| `< sm` | &lt; 640px | Téléphone étroit |
| `sm` | ≥ 640px | Grand téléphone / petit tablet |
| `md` | ≥ 768px | Tablet portrait |
| `lg` | ≥ 1024px | **Basculer PC** (sidebar fixe, dock masqué) |
| `xl` | ≥ 1280px | Grilles 3 colonnes, dashboards denses |

**Règle produit :** sous `lg` = expérience « app » (dock, drawers, empilement). À partir de `lg` = expérience « desktop ERP » (sidebar + contenu large).

---

## 1. Identité visuelle globale

### Palette Enterprise Blue (source de vérité)

| Token | Hex | Rôle |
|-------|-----|------|
| `--bs-app-bg` | `#EEF3F8` | Fond d’application |
| `--bs-nav-bg` | `#E6EEF7` | Header / barres |
| `--bs-surface` | `#FFFFFF` | Cartes, panneaux |
| `--bs-navy` / texte | `#102A43` | Titres, texte principal |
| `--bs-primary` | `#1E63E9` | CTA, liens actifs, accents |
| `--bs-accent-gold` | `#E9A72F` | Accent rare (brand) |
| Success / Warning / Danger | verts / ambre / rouge | États métier |

### Typo, rayons, ombres

- **Police :** system-ui / Inter / SF Pro (stack sans-serif).
- **Titres portail (`.portal-title`) :** ~22px, bold, tracking serré, navy.
- **Rayons :** 8 → 10 (contrôles) → 14 (cartes) → 18 (grands blocs).
- **Ombres :** soft navy (`rgba(16,42,67,…)`) + glow bleu sur héros / dock.
- **Motion :** Framer Motion + tokens `--duration-*` / `prefers-reduced-motion`.

### Branding

- Logo header : `/logos/botoschool-logo-header-cropped.png`
- Logo sidebar : `/logos/botoschool-logo-full.png`
- Fonds rôle (barres services) : `service-bar-{student|admin|prof|parent}.png`
- Hero admin : livre / enveloppe (`botoschool-hero-*`)

---

## 2. Architecture de layout par rôle

```mermaid
flowchart TB
  subgraph PC["PC ≥ lg (1024px)"]
    SB[Sidebar fixe ~272px]
    TOP[Header carte flottante]
    MAIN[Contenu max-w-7xl]
    SB --- TOP --- MAIN
  end

  subgraph MOB["Mobile &lt; lg"]
    MH[Header sticky + glass]
    MB[Barre services / chips]
    MC[Contenu empilé 1 col]
    DOCK[Dock bas fixe + safe-area]
    DRAWER[Drawer plein / sheet services]
    MH --- MB --- MC
    DOCK -.-> MC
    DRAWER -.-> MH
  end
```

| Espace | Shell | Nav PC | Nav mobile |
|--------|-------|--------|------------|
| **Admin** | `AdminShell` | Sidebar longue (modules) | `AdminMobileNav` + header hamburger |
| **Élève** | `DashboardShell` | Menu services / sidebar drawer | `MobileBottomNav` + `StudentMobileNav` drawer |
| **Parent** | `ParentShell` | `PortalNavSidebar` | `ParentMobileNav` sticky sous header |
| **Prof** | `ProfShell` | `PortalNavSidebar` | `ProfMobileNav` |
| **Chauffeur** | `DriverChrome` | UI trajet simplifiée | Même chrome, full-bleed |
| **Assistant** | layouts dédiés | Split chat / sidebar | Chat pleine hauteur, FAB |

---

## 3. Analyse écran par écran

### 3.1 Login (`/login` + logins rôles)

| Critère | Mobile | PC |
|---------|--------|-----|
| Composition | `MobileBrandBar` + carte centrée, fond plumes | Même carte, plus d’air, fond décoratif large |
| Formulaire | Champs pleine largeur, cibles tactiles ≥ 44px | Formulaire dans Card, max-width confortable |
| Sélecteur rôle | Chips / radios empilés | Rangée horizontale |
| Risques | Scroll body bloqué (modal-like) — vérifier clavier iOS | Peu de risque |
| Verdict | ✅ App-like, brand visible | ✅ Claire, centrée |

### 3.2 Dashboard élève (`/dashboard`)

| Critère | Mobile | PC |
|---------|--------|-----|
| Navigation | Dock bas : Accueil / Notes / Absences / Orientation + menu « Tous les services » | Header + drawer / grille services |
| Contenu | Stack 1 colonne (`.portal-mobile-stack`), cartes feather | Grille 2–3 colonnes, hero large |
| Padding bas | `padding-bottom` ≈ 5.75rem + safe-area (évite dock) | Padding standard `lg:p-8` |
| Notifications | Icône header, sheet | Dropdown / panneau |
| Verdict | ✅ Très « app scolaire » | ✅ Vue ERP légère |

**Points forts mobile :** dock glass + pill Framer (`layoutId`), active scale, chips.  
**Points forts PC :** densité d’info, breadcrumbs, command palette.

### 3.3 Admin (`/admin/*`)

| Critère | Mobile | PC |
|---------|--------|-----|
| Nav | Header sticky + menu / sheet modules | Sidebar complète (25+ entrées) |
| Tableaux | Cartes liste (`.sm:hidden` pour certaines vues trésorerie) vs tableaux `sm+` | Tables multi-colonnes |
| En-têtes page | Colonne : titre puis boutons full-width (`.admin-page-header`) | Ligne : titre + actions à droite |
| KPI | Cartes empilées / 2 cols | Rangée KPI (`KPICard`) |
| Hero IA | Bannière compacte `rounded-2xl p-5` | Bannière large + décor constellation |
| Verdict | ✅ Maquette mobile dédiée (`.admin-mobile-header`) | ✅ Panel dense, scroll sidebar |

**Attention :** sidebar admin très longue sur PC → sections / regroupements utiles. Sur mobile, prioriser raccourcis (Dashboard, Élèves, Absences, Paiements).

### 3.4 Parent (`/parent/*`)

| Critère | Mobile | PC |
|---------|--------|-----|
| Nav | Barre sticky sous header (`lg:hidden`) + chips | Sidebar 272px |
| Accueil | Bannière enveloppe + services | Même structure élargie |
| Formulaires / listes | 1 colonne, cartes | 2 colonnes quand pertinent |
| Verdict | ✅ Cohérent avec élève | ✅ Aligné design system |

### 3.5 Professeur (`/prof/*`)

| Critère | Mobile | PC |
|---------|--------|-----|
| Nav | `ProfMobileNav` dans le flux | Sidebar |
| Saisie notes / absences | Formulaires empilés, boutons larges | Tableaux / grilles classe |
| Verdict | ✅ Utilisable en salle (tactile) | ✅ Suivi de classe efficace |

### 3.6 Chauffeur (`/driver/*`)

| Critère | Mobile | PC |
|---------|--------|-----|
| Priorité | **Mobile-first** (GPS, start/stop trajet) | Desktop secondaire |
| UI | Boutons gros, statut plein écran | Même chrome |
| Verdict | ✅ Pensé usage téléphone | ⚠️ Moins critique |

### 3.7 Assistant IA (`/assistant`, chat dashboard)

| Critère | Mobile | PC |
|---------|--------|-----|
| Chat | `.portal-mobile-chat` hauteur ~72vh, composer bas | Split messages + sidebar suggestions |
| Voix / orb | Orb centré, glow, safe-area | Orb + panneau latéral |
| Verdict | ✅ Immersif | ✅ Productif |

### 3.8 Pages marketing / motion (`/motion-botoschool`, `/social-botoschool`, `/reels-botoschool`)

| Critère | Mobile | PC |
|---------|--------|-----|
| Format | 9:16 / plein viewport pour reels | Preview centré ou export |
| Verdict | ✅ Orienté capture sociale | Preview / export |

### 3.9 Pages publiques (`/verify/attestation`, inscription)

| Critère | Mobile | PC |
|---------|--------|-----|
| Layout | Carte unique, QR lisible | Carte centrée max-w |
| Verdict | ✅ Scan QR téléphone | ✅ Lecture confortable |

---

## 4. Patterns UI réutilisés

### Mobile (&lt; 1024px)

| Pattern | Classes / composants | Effet |
|---------|----------------------|--------|
| Dock bas | `.portal-mobile-dock*` + `MobileBottomNav` | Nav pouce, glass, safe-area |
| Drawer services | `StudentMobileNav`, drawers admin | Slide spring, backdrop blur |
| Header glass | `.portal-mobile-header-glass`, `.portal-header-card` | Sticky brand + actions |
| Stack / grid | `.portal-mobile-stack`, `.portal-mobile-grid` | 1 → 2 cols dès `sm` |
| Touch | `min-h-10/11`, `active:scale-95`, targets ~44–52px | Feedback tactile |
| Empilement headers | `.portal-page-header` flex-col → row `sm+` | Titre puis CTA full width |
| Listes vs tables | Cartes `sm:hidden` / table `hidden sm:*` | Lisibilité téléphone |

### PC (≥ 1024px)

| Pattern | Classes / composants | Effet |
|---------|----------------------|--------|
| Sidebar fixe | `PortalNavSidebar`, admin nav | Orientation multi-modules |
| Contenu large | `max-w-7xl`, `lg:p-8` | Densité ERP |
| Header carte | `.portal-header` + `.portal-header-card` | Brand + outils (search, notif) |
| Grilles | `sm:grid-cols-2` `xl:grid-cols-3` | KPI / services |
| Command palette | Admin / élève | Raccourci clavier desktop |

---

## 5. Matrice qualité visuelle (synthèse)

Légende : ✅ Solide · ⚠️ À surveiller · ❌ Problème

| Zone | Mobile | PC | Commentaire |
|------|--------|-----|-------------|
| Design tokens / cohérence bleu | ✅ | ✅ | Un seul système Enterprise Blue |
| Login multi-rôles | ✅ | ✅ | Brand + fond plumes |
| Élève — nav & dock | ✅ | ✅ | Meilleure expérience « app » |
| Admin — densité modules | ⚠️ | ⚠️ | Mobile OK si raccourcis ; PC sidebar longue |
| Parent / Prof | ✅ | ✅ | Shells alignés |
| Tableaux métier (paiements, élèves) | ✅ | ✅ | Pattern cartes ↔ table |
| Assistant / voix | ✅ | ✅ | Tokens orb dédiés |
| Safe-area / PWA | ✅ | — | `env(safe-area-*)`, banner install |
| Dark mode | ⚠️ | ⚠️ | Tokens `.dark` présents, peu poussé produit |
| Accessibilité contraste | ✅ | ✅ | Navy sur fond clair ; vérifier gold sur bleu |
| Motion | ✅ | ✅ | Reduced-motion respecté |

---

## 6. Checklist de revue visuelle (à faire en démo)

### Mobile (DevTools iPhone 12 / Pixel, ou appareil réel)

- [ ] Logo lisible dans le header (pas écrasé)
- [ ] Aucun contenu caché sous le dock
- [ ] Drawer services s’ouvre/ferme sans scroll body « fantôme »
- [ ] Boutons CTA pleine largeur, pas de double tap accidentel
- [ ] Tableaux admin : version cartes lisible (noms, montants, actions)
- [ ] Clavier login : champs visibles (pas couverts)
- [ ] Safe-area iOS (encoche / home indicator)
- [ ] Hero / bannières : texte contrasté sur image

### PC (1280×800 et 1920×1080)

- [ ] Sidebar visible, item actif clair
- [ ] Contenu ne « flotte » pas trop large (max-width)
- [ ] Hover états (cartes, liens nav)
- [ ] Command palette / search utilisable
- [ ] Grilles KPI alignées, pas de débordement horizontal
- [ ] Footer connecté n’empiète pas sur actions

---

## 7. Points d’amélioration recommandés

1. **Admin mobile — priorisation menu**  
   Regrouper les 25+ entrées en sections repliables (Pédagogie / Finance / Services / Système) pour réduire le scroll.

2. **Unifier les barres mobiles**  
   Élève = dock bas ; Parent/Prof = sticky chips. Harmoniser (même hauteur, même glass) pour une sensation « une seule app ».

3. **Tableaux très larges**  
   Sur `md` uniquement, envisager scroll horizontal avec ombre d’indication, en plus du mode cartes `sm`.

4. **Dark mode produit**  
   Si annoncé en soutenance : passer les fonds feather / heroes (aujourd’hui pensés light).

5. **Typo expressivité**  
   Stack system/Inter correcte pour ERP ; pour landing/login, une display brand plus distinctive renforcerait le premier viewport.

6. **Chauffeur**  
   Tester uniquement en mobile réel (GPS, plein soleil) — contrastes boutons Start/Stop.

---

## 8. Schéma mental pour la soutenance (30 s)

> « Visuellement, BoToSchool est un **design system bleu unique**. Sur **ordinateur**, chaque rôle a une **sidebar** et un **header carte**. Sur **téléphone**, on bascule en mode **application** : dock ou barre de services, drawers, cartes à la place des tableaux, avec respect des **safe-areas**. L’admin, l’élève, le parent et le prof partagent les mêmes tokens, les mêmes cartes feather et la même logique responsive autour du breakpoint **1024px**. »

---

## 9. Fichiers clés à citer

| Fichier | Rôle |
|---------|------|
| `app/globals.css` | Tokens, mobile dock, admin mobile, portal cards |
| `lib/portal-brand.ts` | Logos & assets par rôle |
| `frontend/components/admin-v2/AdminShell.tsx` | Layout admin |
| `frontend/components/dashboard-v2/DashboardShell.tsx` | Layout élève |
| `frontend/components/parent/ParentShell.tsx` | Layout parent |
| `frontend/components/prof/ProfShell.tsx` | Layout prof |
| `frontend/components/mobile/MobileBottomNav.tsx` | Dock élève |
| `frontend/components/StudentMobileNav.tsx` | Drawer services élève |
| `frontend/components/admin-v2/AdminMobileNav.tsx` | Nav admin mobile |

---

*Document généré pour revue visuelle globale du projet BoToSchool (mobile + PC).*
