# Direction artistique premium — BotoSchool

Couche visuelle haut de gamme, contrôlée, alignée Enterprise Blue.

## Système unique

Tokens CSS (`app/globals.css`) :
- `--bs-glass-*` — verre clair lisible + fallback opaque
- `--bs-depth-1/2/3` — profondeur navy
- `--bs-glow-soft` / `--bs-glow-ai` — glow non clignotant
- `--bs-gradient-cta` / `--bs-gradient-hero` / `--bs-mesh-ambient`
- Classes : `.bs-glass`, `.bs-card-premium`, `.bs-shine`, `.bs-btn-premium`, `.bs-status-badge*`, `.bs-skeleton`

Ancien holographique (lime / néon / light-sweep infini) → **redirigé** vers ce système.

## Composants

`frontend/components/premium/` :
- `GlassPanel`
- `PremiumCard`
- `AnimatedSection` / `StaggerRoot` / `StaggerChild`
- `AnimatedCounter`
- `StatusBadge`

## Zones appliquées

| Zone | Intensité | Effets |
|------|-----------|--------|
| Login | Élevée | Mesh, glass, CTA premium + shine |
| Header / barre mobile | Moyenne | Glass header card + navbar |
| Sidebar | Moyenne | Actif en gradient + barre inset |
| Dashboard KPI | Moyenne | Compteur animé, stagger 45 ms |
| Hero Admin IA | Élevée | Glow CTA, shine, carte IA glow |
| Pages métier | Faible | Boutons premium, inputs focus soft, tableaux header teinté |
| Toasts | Moyenne | Glass + profondeur |
| Chauffeur | Minimale | Inchangé (contraste prioritaire) |

## Accessibilité & perf

- `prefers-reduced-motion` : compteurs, shine, lifts, staggers neutralisés
- Mobile : blur réduit, shine désactivé
- Animations limitées à `transform` / `opacity`
- Pas de nouvelle librairie

## Vérifications

- TypeScript : OK
- Lints fichiers clés : OK
- Fonctionnalités / routes / API : non modifiées
