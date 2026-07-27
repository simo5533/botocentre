/**
 * Design System — BotoSchool Enterprise Blue
 * Tokens alignés sur `app/globals.css` (:root --bs-*).
 */

export const colors = {
  brand: {
    appBg: "#EEF3F8",
    sectionBg: "#F4F7FB",
    navBg: "#E6EEF7",
    surface: "#FFFFFF",
    surfaceSoft: "#F7F9FC",
    surfaceBlue: "#EAF2FF",
    navy: "#102A43",
    primary: "#1E63E9",
    primaryStrong: "#174EA6",
    primarySoft: "#DCE9FF",
    accentGold: "#E9A72F",
  },
  text: {
    main: "#102A43",
    secondary: "#40566D",
    muted: "#6A7C8E",
  },
  border: {
    default: "#D7E1EC",
    strong: "#BECBDC",
  },
  semantic: {
    success: "#138A5B",
    successSoft: "#E5F6EF",
    warning: "#C87800",
    warningSoft: "#FFF3D9",
    error: "#C53B4D",
    errorSoft: "#FDEBED",
    info: "#1769AA",
    infoSoft: "#E6F2FC",
  },
  /** @deprecated alias — échelle bleue Tailwind */
  emerald: {
    50: "#EFF6FF",
    100: "#DBEAFE",
    200: "#BFDBFE",
    300: "#93C5FD",
    400: "#60A5FA",
    500: "#3B82F6",
    600: "#1E63E9",
    700: "#174EA6",
    800: "#1E40AF",
    900: "#1E3A8A",
    950: "#172554",
  },
  slate: {
    50: "#F8FAFC",
    100: "#F1F5F9",
    200: "#E2E8F0",
    300: "#CBD5E1",
    400: "#94A3B8",
    500: "#64748B",
    600: "#475569",
    700: "#334155",
    800: "#1E293B",
    900: "#0F172A",
    950: "#020617",
  },
} as const

export const typography = {
  fontFamily: {
    sans: ["system-ui", "-apple-system", "Inter", "SF Pro Display", "sans-serif"],
    mono: ["Fira Code", "monospace"],
  },
  fontSize: {
    pageTitleDesktop: ["26px", { lineHeight: "1.25", fontWeight: "700" }],
    pageTitleMobile: ["22px", { lineHeight: "1.25", fontWeight: "700" }],
    section: ["18px", { lineHeight: "1.3", fontWeight: "700" }],
    card: ["15px", { lineHeight: "1.3", fontWeight: "600" }],
    nav: ["15px", { lineHeight: "1.3", fontWeight: "600" }],
    body: ["14px", { lineHeight: "1.5", fontWeight: "400" }],
    label: ["13px", { lineHeight: "1.3", fontWeight: "600" }],
    small: ["12px", { lineHeight: "1.3", fontWeight: "500" }],
  },
  fontWeight: {
    normal: 400,
    medium: 500,
    semibold: 600,
    bold: 700,
  },
} as const

export const spacing = {
  0: "0",
  1: "0.25rem",
  2: "0.5rem",
  3: "0.75rem",
  4: "1rem",
  5: "1.25rem",
  6: "1.5rem",
  8: "2rem",
  10: "2.5rem",
  12: "3rem",
  16: "4rem",
} as const

export const borderRadius = {
  small: "8px",
  control: "10px",
  card: "14px",
  large: "18px",
  full: "9999px",
} as const

export const shadows = {
  small: "0 2px 8px rgba(16, 42, 67, 0.05)",
  card: "0 5px 18px rgba(16, 42, 67, 0.07)",
  modal: "0 20px 50px rgba(16, 42, 67, 0.16)",
} as const

export const transitions = {
  default: "180ms ease-out",
  duration: {
    fast: "150ms",
    base: "180ms",
    slow: "300ms",
  },
  easing: {
    out: "ease-out",
    inOut: "cubic-bezier(0.4, 0, 0.2, 1)",
  },
} as const

export const breakpoints = {
  sm: "640px",
  md: "768px",
  lg: "1024px",
  xl: "1280px",
  "2xl": "1536px",
} as const

export const zIndex = {
  base: 0,
  dropdown: 1000,
  sticky: 1020,
  fixed: 1030,
  modalBackdrop: 1040,
  modal: 1050,
  popover: 1060,
  tooltip: 1070,
  toast: 1080,
} as const

export const cn = (...classes: (string | undefined | null | false)[]): string => {
  return classes.filter(Boolean).join(" ")
}

export const utilityClasses = {
  container: "mx-auto max-w-7xl px-4 sm:px-6 lg:px-8",
  card: "bg-[var(--bs-surface)] rounded-[14px] shadow-[var(--bs-shadow-card)] border border-[var(--bs-border)] p-4 sm:p-5",
  buttonPrimary:
    "bg-[var(--bs-primary)] text-white font-semibold h-11 px-4 rounded-[10px] hover:bg-[var(--bs-primary-strong)] transition-[background] duration-[180ms] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--bs-primary)]/35",
  buttonSecondary:
    "bg-[var(--bs-surface)] text-[var(--bs-text)] font-semibold h-11 px-4 rounded-[10px] border border-[var(--bs-border-strong)] hover:bg-[var(--bs-surface-soft)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--bs-primary)]/35",
  input:
    "w-full h-11 px-3.5 border border-[var(--bs-border-strong)] rounded-[10px] bg-[var(--bs-surface)] focus:outline-none focus:ring-2 focus:ring-[var(--bs-primary)]/25 focus:border-[var(--bs-primary)]",
} as const

export type ColorScale = typeof colors.emerald
export type TypographyScale = typeof typography
export type SpacingScale = typeof spacing
export type BorderRadiusScale = typeof borderRadius
export type ShadowScale = typeof shadows
