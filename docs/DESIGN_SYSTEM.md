# Design System - Assistant Scolarité

**Version:** 2.0 (Premium AI Assistant Extension)  
**Dernière mise à jour:** Décembre 2024

---

## 🎨 Vue d'ensemble

Le design system est basé sur un thème **Emerald** (vert émeraude) avec des effets de **glassmorphism** et des animations **holographiques**. Ce document étend le système existant pour supporter l'expérience premium de l'assistant IA avec voix.

---

## 🎯 Tokens de Design

### Couleurs (Emerald Theme)

```css
/* Couleurs principales */
--emerald-50: #ECFDF3
--emerald-100: #D1FAE5
--emerald-200: #A7F3D0
--emerald-300: #6EE7B7
--emerald-400: #34D399
--emerald-500: #10B981  /* Accent principal */
--emerald-600: #059669
--emerald-700: #047857
--emerald-800: #065F46
--emerald-900: #064E3B

/* Accents holographiques */
--accent-yellow: #E3EF26
--accent-soft: #34D399
--accent-hover: #059669
```

### Surfaces & Backgrounds

```css
/* Glassmorphism */
--bg-body: linear-gradient(135deg, #F8FAFC 0%, #ECFDF3 50%, #F0FDF4 100%)
--bg-surface: rgba(255, 255, 255, 0.65)
--bg-elevated: rgba(255, 255, 255, 0.85)
--bg-glass: rgba(255, 255, 255, 0.7)

/* Voice Assistant specific */
--bg-orb: linear-gradient(135deg, #34D399 0%, #10B981 50%, #059669 100%)
--bg-orb-listening: linear-gradient(135deg, #6EE7B7 0%, #34D399 50%, #10B981 100%)
--bg-orb-thinking: linear-gradient(135deg, #10B981 0%, #059669 50%, #047857 100%)
--bg-orb-speaking: linear-gradient(135deg, #34D399 0%, #10B981 50%, #6EE7B7 100%)
```

### Ombres & Glows

```css
--shadow-sm: 0 1px 2px 0 rgba(15, 23, 42, 0.05)
--shadow-md: 0 4px 6px -1px rgba(15, 23, 42, 0.1)
--shadow-lg: 0 10px 15px -3px rgba(15, 23, 42, 0.1)
--shadow-xl: 0 18px 45px rgba(15, 23, 42, 0.08)
--shadow-emerald: 0 4px 14px 0 rgba(16, 185, 129, 0.15)

/* Voice Orb glows */
--glow-orb-idle: 0 0 20px rgba(16, 185, 129, 0.3)
--glow-orb-listening: 0 0 40px rgba(52, 211, 153, 0.5), 0 0 80px rgba(16, 185, 129, 0.3)
--glow-orb-thinking: 0 0 30px rgba(5, 150, 105, 0.4), 0 0 60px rgba(4, 120, 87, 0.2)
--glow-orb-speaking: 0 0 35px rgba(52, 211, 153, 0.5), 0 0 70px rgba(16, 185, 129, 0.3)
```

### Typographie

```css
/* Font families */
--font-sans: system-ui, -apple-system, "Inter", "SF Pro Display", sans-serif
--font-mono: "Fira Code", monospace

/* Type scale */
--text-xs: 0.75rem    /* 12px */
--text-sm: 0.875rem   /* 14px */
--text-base: 1rem     /* 16px */
--text-lg: 1.125rem   /* 18px */
--text-xl: 1.25rem    /* 20px */
--text-2xl: 1.5rem    /* 24px */
--text-3xl: 1.875rem  /* 30px */
--text-4xl: 2.25rem   /* 36px */

/* Line heights */
--leading-tight: 1.2
--leading-normal: 1.5
--leading-relaxed: 1.7
```

### Espacement

```css
/* Spacing scale (4px base) */
--space-1: 0.25rem   /* 4px */
--space-2: 0.5rem    /* 8px */
--space-3: 0.75rem   /* 12px */
--space-4: 1rem      /* 16px */
--space-5: 1.25rem   /* 20px */
--space-6: 1.5rem    /* 24px */
--space-8: 2rem      /* 32px */
--space-10: 2.5rem   /* 40px */
--space-12: 3rem     /* 48px */
--space-16: 4rem     /* 64px */
--space-20: 5rem     /* 80px */
```

### Bordures & Radius

```css
--radius-sm: 0.5rem    /* 8px */
--radius-md: 0.75rem   /* 12px */
--radius-lg: 1rem      /* 16px */
--radius-xl: 1.5rem    /* 24px */
--radius-full: 9999px

--border-subtle: rgba(16, 185, 129, 0.15)
--border-soft: rgba(16, 185, 129, 0.25)
--border-strong: rgba(16, 185, 129, 0.4)
```

---

## 🎭 Motion & Animations

### Durées

```css
--duration-fast: 150ms      /* Micro-interactions */
--duration-normal: 300ms   /* Transitions standards */
--duration-slow: 500ms     /* Transitions complexes */
--duration-slower: 800ms   /* Animations d'entrée */
```

### Easing Functions

```css
--ease-in: cubic-bezier(0.4, 0, 1, 1)
--ease-out: cubic-bezier(0, 0, 0.2, 1)
--ease-in-out: cubic-bezier(0.4, 0, 0.2, 1)
--ease-spring: cubic-bezier(0.22, 1, 0.36, 1)  /* Premium feel */
```

### Principes d'animation

1. **Entrées de page**: `fadeInUp` avec `duration: 600ms`, `ease-out`
2. **Messages**: Staggered avec délai de `50ms` entre chaque
3. **Orb voice**: Pulsation continue avec `duration: 2s`, `ease-in-out`, `infinite`
4. **Hover states**: `duration: 200ms`, `ease-out`
5. **Focus states**: `duration: 150ms`, `ease-out`

### Reduced Motion

Toutes les animations respectent `prefers-reduced-motion`:

```css
@media (prefers-reduced-motion: reduce) {
  * {
    animation-duration: 0.01ms !important;
    transition-duration: 0.01ms !important;
  }
}
```

---

## 🧩 Composants Primitifs

### Surface

Composant de base pour toutes les surfaces avec glassmorphism.

```tsx
<Surface className="glass-card">
  {/* Contenu */}
</Surface>
```

**Variantes:**
- `glass` - Effet glassmorphism standard
- `glass-premium` - Glassmorphism premium avec bordures holographiques
- `glass-card` - Carte avec effet de lumière

### GlassCard

Carte avec glassmorphism et effets holographiques.

**Props:**
- `variant?: 'default' | 'premium' | 'elevated'`
- `hover?: boolean` - Active l'effet hover lift
- `glow?: boolean` - Active le glow emerald

### Orb

Orbe animé pour le mode voix.

**States:**
- `idle` - État par défaut, respiration douce
- `listening` - Pulsation rapide, anneaux concentriques
- `thinking` - Rotation lente, particules orbitales
- `speaking` - Pulsation synchronisée avec la voix
- `error` - Pulsation rouge, état d'erreur
- `offline` - Gris, statique

### ChatBubble

Bulle de message avec animations.

**Variantes:**
- `user` - Message utilisateur (droite, vert)
- `assistant` - Message assistant (gauche, blanc/glass)
- `streaming` - Message en cours de streaming (animation de frappe)
- `error` - Message d'erreur (rouge)

### ToolCard

Carte affichant l'exécution d'un outil.

**Props:**
- `toolName: string`
- `status: 'running' | 'success' | 'error'`
- `result?: any`

### CitationChip

Chip affichant une source/citation.

**Props:**
- `source: string`
- `title?: string`
- `onClick?: () => void`

---

## 📐 Grille & Layout

### Breakpoints

```css
--breakpoint-sm: 640px   /* Mobile landscape */
--breakpoint-md: 768px   /* Tablet */
--breakpoint-lg: 1024px  /* Desktop */
--breakpoint-xl: 1280px  /* Large desktop */
--breakpoint-2xl: 1536px /* Extra large */
```

### Container

```css
--container-sm: 640px
--container-md: 768px
--container-lg: 1024px
--container-xl: 1280px
```

---

## ♿ Accessibilité

### Focus States

Tous les éléments interactifs ont un focus visible:

```css
:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
  border-radius: 4px;
}
```

### ARIA Labels

- Tous les boutons ont des `aria-label` descriptifs
- Les états de chargement utilisent `aria-live="polite"`
- Les erreurs utilisent `role="alert"`

### Contraste

- Texte principal: ratio de contraste ≥ 4.5:1
- Texte secondaire: ratio ≥ 3:1
- Support de `prefers-contrast: high`

### Touch Targets

Minimum 44x44px sur mobile pour tous les éléments interactifs.

---

## 🎨 Utilisation

### Exemple: Créer une carte premium

```tsx
import { GlassCard } from '@/components/assistant/GlassCard'

<GlassCard variant="premium" hover glow>
  <h3>Titre</h3>
  <p>Contenu</p>
</GlassCard>
```

### Exemple: Créer un orb voice

```tsx
import { VoiceOrb } from '@/components/assistant/VoiceOrb'

<VoiceOrb 
  state={voiceState} 
  size="lg"
  className="mb-8"
/>
```

---

## 📚 Références

- [Tailwind CSS](https://tailwindcss.com)
- [Framer Motion](https://www.framer.com/motion/)
- [WCAG 2.1](https://www.w3.org/WAI/WCAG21/quickref/)

