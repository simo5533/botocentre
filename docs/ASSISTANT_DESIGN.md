# 🎨 Assistant Design System - Dark Purple Neon Theme

**Version:** 2.0  
**Date:** Décembre 2024  
**Scope:** Isolated to `/assistant` route only

---

## 🎯 Vue d'Ensemble

Le thème Assistant est un design system premium dark avec des accents purple/cyan neon, isolé uniquement à la route `/assistant`. Il ne modifie pas le reste de l'application.

---

## 🎨 Tokens de Design

### Couleurs de Base

```css
/* Background */
--asst-bg-base: #0a0a0f
--asst-bg-gradient: linear-gradient(135deg, #1a0a2e 0%, #16213e 50%, #0f3460 100%)
--asst-bg-surface: rgba(26, 10, 46, 0.4)
--asst-bg-elevated: rgba(22, 33, 62, 0.6)

/* Accents Purple/Indigo */
--asst-accent-purple: #8b5cf6
--asst-accent-purple-light: #a78bfa
--asst-accent-purple-dark: #6d28d9
--asst-accent-cyan: #06b6d4
--asst-accent-cyan-light: #22d3ee
```

### Neon Glows

```css
--asst-glow-purple: 0 0 20px rgba(139, 92, 246, 0.4), 0 0 40px rgba(139, 92, 246, 0.2)
--asst-glow-cyan: 0 0 20px rgba(6, 182, 212, 0.4), 0 0 40px rgba(6, 182, 212, 0.2)
--asst-glow-orb-listening: 0 0 60px rgba(139, 92, 246, 0.6), 0 0 120px rgba(139, 92, 246, 0.3)
--asst-glow-orb-thinking: 0 0 40px rgba(6, 182, 212, 0.5), 0 0 80px rgba(6, 182, 212, 0.2)
--asst-glow-orb-speaking: 0 0 50px rgba(139, 92, 246, 0.6), 0 0 100px rgba(139, 92, 246, 0.3)
```

### Glass Surfaces

```css
--asst-glass-bg: rgba(26, 10, 46, 0.3)
--asst-glass-border: rgba(139, 92, 246, 0.2)
--asst-glass-shadow: 0 8px 32px rgba(0, 0, 0, 0.4)
```

### Text Colors

```css
--asst-text-primary: #f8fafc
--asst-text-secondary: #cbd5e1
--asst-text-muted: #94a3b8
--asst-text-accent: #a78bfa
```

---

## 🧩 Classes Utilitaires

### Glass Cards

```html
<div class="assistant-glass">
  <!-- Glass card with blur -->
</div>

<div class="assistant-glass-elevated">
  <!-- Elevated glass card with more blur -->
</div>
```

### Neon Glows

```html
<div class="assistant-glow-purple">
  <!-- Purple glow effect -->
</div>

<div class="assistant-glow-cyan">
  <!-- Cyan glow effect -->
</div>
```

### Text Colors

```html
<p class="assistant-text-primary">Primary text</p>
<p class="assistant-text-secondary">Secondary text</p>
<p class="assistant-text-muted">Muted text</p>
<p class="assistant-text-accent">Accent text</p>
```

### Buttons

```html
<button class="assistant-btn-primary">
  Primary button with purple gradient and glow
</button>
```

---

## 🎭 États de l'Orb

| État | Gradient | Glow | Animation |
|------|----------|------|-----------|
| idle | Purple 500 → 700 | Purple subtle | Slow float |
| listening | Purple 400 → 600 | Purple strong pulse | Pulsing ring |
| thinking | Cyan 500 → 700 | Cyan breathing | Slow breathing |
| speaking | Purple 400 → 500 | Purple shimmer | Shimmer wave |
| error | Red 400 → 600 | Red | Subtle shake |
| offline | Slate 400 → 600 | None | Dim static |

---

## 🎬 Principes d'Animation

### Durées

```css
--asst-duration-fast: 150ms
--asst-duration-normal: 300ms
--asst-duration-slow: 500ms
```

### Easing

```css
--asst-ease-spring: cubic-bezier(0.22, 1, 0.36, 1)
```

### Règles

1. **Entrées de page** : Fade + slide (300ms)
2. **Messages** : Staggered entrance (50ms delay)
3. **Orb** : Smooth state transitions (500ms)
4. **Hover** : Scale 1.02-1.05 (150ms)
5. **Press** : Scale 0.98 (100ms)

### Reduced Motion

Toutes les animations respectent `prefers-reduced-motion` :

```css
@media (prefers-reduced-motion: reduce) {
  .assistant-theme * {
    animation-duration: 0.01ms !important;
    transition-duration: 0.01ms !important;
  }
}
```

---

## 📐 Layout Structure

### Desktop (3 Panels)

```
┌─────────────┬──────────────────────┬─────────────┐
│   Sidebar   │    Main Chat Panel   │ Right Panel│
│   (320px)   │      (flex-1)        │   (384px)   │
│             │                      │             │
│ - User      │ - Top Bar            │ - Robot     │
│ - Actions   │ - Messages           │ - Orb       │
│ - Topics    │ - Composer           │ - Mic       │
│ - History   │                      │ - TTS       │
│ - Settings  │                      │             │
└─────────────┴──────────────────────┴─────────────┘
```

### Mobile

```
┌─────────────────────┐
│   Robot/Orb Hero    │
├─────────────────────┤
│   Main Chat Panel   │
│                     │
│ - Messages          │
│ - Composer          │
├─────────────────────┤
│ Floating Mic Button │
└─────────────────────┘
```

---

## 🎨 Composants

### RobotAvatar

- **Style** : Cute 3D glossy robot
- **Couleurs** : Purple/cyan gradients
- **Animations** : Float, expressions par état
- **Tailles** : sm, md, lg, xl

### VoiceOrb

- **Style** : Orb neon avec gradient
- **Waveform** : Ring autour de l'orb (listening)
- **Animations** : Pulse, breathing, shimmer selon état
- **Tailles** : sm, md, lg, xl

### ChatBubble

- **User** : Purple gradient avec glow
- **Assistant** : Glass card avec blur
- **Error** : Red avec border
- **Animations** : Fade in, streaming cursor

### QuickSuggestions

- **Style** : Glass cards avec hover lift
- **Couleurs** : White/10 background, purple border on hover
- **Animations** : Staggered entrance

---

## 🔧 Isolation du Thème

Le thème est isolé via :

1. **CSS File** : `app/assistant/assistant-theme.css`
2. **Wrapper Class** : `.assistant-theme` appliqué uniquement dans `/assistant`
3. **Prefix Classes** : Toutes les classes commencent par `assistant-*`

**Aucune modification** des styles globaux de l'application.

---

## 📱 Responsive

### Breakpoints

- **Mobile** : < 1024px (sidebar cachée, right panel caché)
- **Tablet** : 1024px - 1280px (sidebar visible, right panel caché)
- **Desktop** : > 1280px (tous les panneaux visibles)

### Adaptations

- **Sidebar** : Bottom sheet sur mobile
- **Right Panel** : Floating mic button sur mobile
- **Composer** : Sticky en bas sur mobile

---

## ✅ Checklist de Conformité

- [x] Thème isolé (ne modifie pas le reste de l'app)
- [x] Tokens CSS documentés
- [x] Classes utilitaires réutilisables
- [x] Animations fluides avec reduced-motion
- [x] Layout responsive
- [x] Accessibilité (contraste, focus states)
- [x] Performance (lazy loading, memoization)

---

## 🚀 Utilisation

### Importer le Thème

```tsx
// app/assistant/page.tsx
import "../assistant-theme.css"

export default function AssistantPage() {
  return <div className="assistant-theme">...</div>
}
```

### Utiliser les Classes

```tsx
<div className="assistant-glass assistant-glow-purple">
  <p className="assistant-text-primary">Content</p>
  <button className="assistant-btn-primary">Action</button>
</div>
```

---

**Le thème est prêt et isolé ! 🎨✨**

