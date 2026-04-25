"use client"

import React from 'react'
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"

// Sentry is optional - only import if available
let Sentry: any = null
try {
  // @ts-ignore - Sentry is optional
  Sentry = require('@sentry/nextjs')
} catch {
  // Sentry not installed, continue without it
}

interface ErrorBoundaryState {
  hasError: boolean
  error: Error | null
}

interface ErrorBoundaryProps {
  children: React.ReactNode
  fallback?: React.ReactNode
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props)
    this.state = { hasError: false, error: null }
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error }
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    // Log to Sentry if available
    if (Sentry) {
      Sentry.captureException(error, {
        contexts: {
          react: {
            componentStack: errorInfo.componentStack,
          },
        },
      })
    }

    console.error('ErrorBoundary caught an error:', error, errorInfo)
  }

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback
      }

      return (
        <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 via-blue-50/30 to-slate-50 p-6">
          <Card className="max-w-md w-full">
            <CardHeader>
              <div className="text-6xl mb-4 text-center">⚠️</div>
              <CardTitle className="text-2xl text-center">
                Une erreur est survenue
              </CardTitle>
            </CardHeader>
            <CardContent className="text-center space-y-4">
              <p className="text-slate-600">
                Désolé, quelque chose s&apos;est mal passé. L&apos;erreur a été signalée et sera corrigée.
              </p>
              {typeof process !== 'undefined' && process.env.NODE_ENV === 'development' && this.state.error && (
                <details className="text-left bg-slate-100 rounded-lg p-3 text-sm">
                  <summary className="cursor-pointer font-medium text-slate-700">Détails de l&apos;erreur (dev)</summary>
                  <pre className="mt-2 text-red-700 whitespace-pre-wrap break-words">
                    {this.state.error.message}
                  </pre>
                  {this.state.error.stack && (
                    <pre className="mt-2 text-slate-600 text-xs whitespace-pre-wrap break-words max-h-40 overflow-auto">
                      {this.state.error.stack}
                    </pre>
                  )}
                </details>
              )}
              <Button
                onClick={() => {
                  this.setState({ hasError: false, error: null })
                  window.location.reload()
                }}
                className="w-full"
                variant="default"
              >
                Recharger la page
              </Button>
            </CardContent>
          </Card>
        </div>
      )
    }

    return this.props.children
  }
}
