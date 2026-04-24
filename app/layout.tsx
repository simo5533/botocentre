import type React from "react"
import type { Metadata } from "next"
import "./globals.css"
import { AuthProvider } from "@/context/AuthContext"
import { ReactQueryProvider } from "@/lib/react-query"
import { ErrorBoundary } from "@/components/ErrorBoundary"
import { EffectsProvider } from "@/components/effects/EffectsProvider"
import { PageTransition } from "@/components/effects/PageTransition"

// Analytics is optional - only import if available
let Analytics: any = null
try {
  // @ts-ignore - Analytics is optional
  Analytics = require("@vercel/analytics/next").Analytics
} catch {
  // Analytics not installed, continue without it
}

export const metadata: Metadata = {
  title: "Assistant Scolarité - EMSI",
  description: "Portail étudiant Assistant Scolarité - École Marocaine des Sciences de l'Ingénieur",
  generator: "v0.app",
  icons: {
    icon: [
      {
        url: "/emsi-logo.png",
        type: "image/png",
      },
      {
        url: "/emsi-logo.jpg",
        type: "image/jpeg",
      },
    ],
    apple: "/emsi-logo.png",
    shortcut: "/emsi-logo.png",
  },
  openGraph: {
    title: "Assistant Scolarité - EMSI",
    description: "Portail étudiant Assistant Scolarité - École Marocaine des Sciences de l'Ingénieur",
    images: ["/emsi-logo.png"],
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
        <meta name="theme-color" content="#06231D" />
      </head>
      <body className={`font-sans antialiased relative`}>
        {/* Skip to main content link for accessibility */}
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-50 focus:px-4 focus:py-2 focus:bg-emerald-500 focus:text-white focus:rounded-lg focus:font-semibold focus:ring-2 focus:ring-emerald-400 focus:ring-offset-2"
        >
          Aller au contenu principal
        </a>
        <ErrorBoundary>
          <ReactQueryProvider>
            <AuthProvider>
              <EffectsProvider>
                <PageTransition>
                  {children}
                </PageTransition>
              </EffectsProvider>
            </AuthProvider>
          </ReactQueryProvider>
        </ErrorBoundary>
        {Analytics && <Analytics />}
      </body>
    </html>
  )
}
