/**
 * Error Boundary Fallback Component
 * 
 * Composant élégant pour afficher les erreurs avec design professionnel
 */

import { AlertCircle, RefreshCw, Home } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"

interface ErrorFallbackProps {
  error: Error
  resetErrorBoundary: () => void
  showHomeButton?: boolean
}

export function ErrorFallback({
  error,
  resetErrorBoundary,
  showHomeButton = true,
}: ErrorFallbackProps) {
  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-slate-50 via-emerald-50/30 to-slate-50">
      <Card className="w-full max-w-md glass-card">
        <CardHeader className="text-center">
          <div className="mx-auto mb-4 w-16 h-16 rounded-full bg-red-100 flex items-center justify-center">
            <AlertCircle className="w-8 h-8 text-red-600" />
          </div>
          <CardTitle className="text-2xl">Une erreur est survenue</CardTitle>
          <CardDescription>
            Désolé, quelque chose s'est mal passé. Veuillez réessayer.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {process.env.NODE_ENV === "development" && (
            <div className="p-4 bg-slate-100 rounded-lg">
              <p className="text-sm font-mono text-slate-600 break-all">
                {error.message}
              </p>
              {error.stack && (
                <details className="mt-2">
                  <summary className="text-xs text-slate-500 cursor-pointer">
                    Stack trace
                  </summary>
                  <pre className="mt-2 text-xs text-slate-600 overflow-auto max-h-40">
                    {error.stack}
                  </pre>
                </details>
              )}
            </div>
          )}
          <div className="text-center text-sm text-slate-600">
            <p>Si le problème persiste, contactez le support technique.</p>
          </div>
        </CardContent>
        <CardFooter className="flex gap-3 justify-center">
          <Button
            onClick={resetErrorBoundary}
            variant="default"
            className="gap-2"
          >
            <RefreshCw className="w-4 h-4" />
            Réessayer
          </Button>
          {showHomeButton && (
            <Button
              onClick={() => window.location.href = "/dashboard"}
              variant="outline"
              className="gap-2"
            >
              <Home className="w-4 h-4" />
              Accueil
            </Button>
          )}
        </CardFooter>
      </Card>
    </div>
  )
}

