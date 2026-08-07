import type React from "react"
import type { Metadata } from "next"
import "./globals.css"
import { AuthProvider } from "@/frontend/context/AuthContext"
import { ReactQueryProvider } from "@/lib/react-query"
import { ErrorBoundary } from "@/frontend/components/ErrorBoundary"
import { EffectsProvider } from "@/frontend/components/effects/EffectsProvider"
import { PortalThemeBackground } from "./PortalThemeBackground"
import { PwaRegister } from "@/frontend/components/pwa/PwaRegister"
import { InstallPwaBanner } from "@/frontend/components/pwa/InstallPwaBanner"
import { ScrollToTopButton } from "@/frontend/components/ui/ScrollToTopButton"

// Analytics is optional - only import if available
let Analytics: any = null
try {
  // @ts-ignore - Analytics is optional
  Analytics = require("@vercel/analytics/next").Analytics
} catch {
  // Analytics not installed, continue without it
}

export const metadata: Metadata = {
  title: "BotoSchool — Portail scolaire",
  description:
    "BotoSchool centralise la scolarité, la communication et les services de votre établissement sur une plateforme fluide et sécurisée.",
  applicationName: "BoTo",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "BoTo",
  },
  formatDetection: {
    telephone: false,
  },
  generator: "v0.app",
  icons: {
    icon: [
      {
        url: "/icons/icon-192.png",
        type: "image/png",
        sizes: "192x192",
      },
      {
        url: "/icons/icon-512.png",
        type: "image/png",
        sizes: "512x512",
      },
      {
        url: "/favicon.png",
        type: "image/png",
        sizes: "48x48",
      },
      {
        url: "/favicon.ico",
        sizes: "any",
      },
    ],
    apple: [
      {
        url: "/icons/apple-touch-icon.png",
        sizes: "180x180",
        type: "image/png",
      },
    ],
    shortcut: "/icons/icon-192.png",
  },
  openGraph: {
    title: "BotoSchool — Portail scolaire",
    description:
      "Plateforme scolaire unique : élèves, classes, attestations, absences et services de l'établissement.",
    images: ["/logos/botoschool-logo-header-cropped.png"],
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="fr">
      <head>
        <meta
          name="viewport"
          content="width=device-width, initial-scale=1.0, maximum-scale=5.0, viewport-fit=cover"
        />
        <meta name="theme-color" content="#1E63E9" />
        <meta name="mobile-web-app-capable" content="yes" />
      </head>
      <body className="min-h-dvh bg-transparent font-sans antialiased text-[var(--bs-text)]">
        <PortalThemeBackground />
        <div className="relative z-10 min-h-dvh">
          {/* Skip to main content link for accessibility */}
          <a
            href="#main-content"
            className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-50 focus:rounded-lg focus:bg-blue-600 focus:px-4 focus:py-2 focus:font-semibold focus:text-white focus:ring-2 focus:ring-blue-400 focus:ring-offset-2"
          >
            Aller au contenu principal
          </a>
          <ErrorBoundary>
            <ReactQueryProvider>
              <AuthProvider>
                <EffectsProvider>
                  {children}
                </EffectsProvider>
              </AuthProvider>
            </ReactQueryProvider>
          </ErrorBoundary>
          {Analytics && <Analytics />}
          <PwaRegister />
          <InstallPwaBanner />
          <ScrollToTopButton />
        </div>
      </body>
    </html>
  )
}

