import type React from "react"
import type { Metadata } from "next"
import "./globals.css"
import { AuthProvider } from "@/frontend/context/AuthContext"
import { ReactQueryProvider } from "@/lib/react-query"
import { ErrorBoundary } from "@/frontend/components/ErrorBoundary"
import { EffectsProvider } from "@/frontend/components/effects/EffectsProvider"

// Analytics is optional - only import if available
let Analytics: any = null
try {
  // @ts-ignore - Analytics is optional
  Analytics = require("@vercel/analytics/next").Analytics
} catch {
  // Analytics not installed, continue without it
}

export const metadata: Metadata = {
  title: "BoToSchool — Portail scolaire",
  description:
    "BoToSchool centralise la scolarité, la communication et les services de votre établissement sur une plateforme fluide et sécurisée.",
  generator: "v0.app",
  icons: {
    icon: [
      {
        url: "/botoschool-logo.png",
        type: "image/png",
        sizes: "32x32",
      },
      {
        url: "/botoschool-logo.png",
        type: "image/png",
        sizes: "16x16",
      },
      {
        url: "/favicon.ico",
        sizes: "any",
      },
    ],
    apple: [
      {
        url: "/botoschool-logo.png",
        sizes: "180x180",
        type: "image/png",
      },
    ],
    shortcut: "/favicon.ico",
  },
  openGraph: {
    title: "BoToSchool — Portail scolaire",
    description:
      "Plateforme scolaire unique : étudiants, classes, attestations, absences et services de l'établissement.",
    images: ["/botoschool-logo.png"],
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
        <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=5.0" />
        <meta name="theme-color" content="#2563EB" />
        {/* Fond global : fichier dans /public/ — remplacer l’attribut src du <img> si tu ajoutes portal-theme-bg.jpg ou .webp */}
        <link rel="preload" as="image" href="/portal-theme-bg.svg?v=2" />
      </head>
      <body className="font-sans antialiased min-h-dvh bg-[#dbeafe]">
        {/* Fond: image (public) + voile (cache-bust si tu changes le fichier sur le serveur) */}
        <div
          className="pointer-events-none fixed inset-0 z-0 h-[100dvh] w-full overflow-hidden"
          aria-hidden
        >
          <img
            src="/portal-theme-bg.svg?v=2"
            alt=""
            width={1920}
            height={1080}
            className="h-full w-full min-h-[100dvh] object-cover object-center"
            decoding="async"
            fetchPriority="high"
          />
          <div className="absolute inset-0 bg-gradient-to-br from-white/30 via-sky-50/20 to-indigo-100/15" />
        </div>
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
        </div>
      </body>
    </html>
  )
}

