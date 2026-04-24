"use client"

/**
 * Attestation Verification Page
 * 
 * Public page to verify attestation authenticity via QR code
 */

import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import { CheckCircle2, XCircle, Loader2, FileText } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

interface VerificationResult {
  valid: boolean
  attestation?: {
    id: number
    studentName: string
    filiere: string
    annee: string
    createdAt: string
    status: string
  }
  error?: string
}

export default function VerifyAttestationPage() {
  const params = useParams()
  const attestationId = params?.id as string
  const [result, setResult] = useState<VerificationResult | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!attestationId) return

    const verifyAttestation = async () => {
      try {
        const res = await fetch(`/api/attestations/${attestationId}/verify`)
        const data = await res.json()

        if (res.ok && data.success) {
          setResult({
            valid: true,
            attestation: data.data.attestation,
          })
        } else {
          setResult({
            valid: false,
            error: data.message || 'Attestation non trouvée ou invalide',
          })
        }
      } catch (error) {
        setResult({
          valid: false,
          error: 'Erreur lors de la vérification',
        })
      } finally {
        setLoading(false)
      }
    }

    verifyAttestation()
  }, [attestationId])

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 via-emerald-50/30 to-slate-50">
        <Card className="w-full max-w-md">
          <CardContent className="pt-6">
            <div className="flex flex-col items-center justify-center space-y-4">
              <Loader2 className="h-8 w-8 animate-spin text-emerald-600" />
              <p className="text-sm text-muted-foreground">Vérification en cours...</p>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  if (!result) {
    return null
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 via-emerald-50/30 to-slate-50 p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Vérification d'attestation
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {result.valid && result.attestation ? (
            <>
              <div className="flex items-center gap-2 text-emerald-600">
                <CheckCircle2 className="h-6 w-6" />
                <span className="font-semibold">Attestation valide</span>
              </div>

              <div className="space-y-2 pt-4 border-t">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Étudiant</p>
                  <p className="text-base">{result.attestation.studentName}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Filière</p>
                  <p className="text-base">{result.attestation.filiere}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Année</p>
                  <p className="text-base">{result.attestation.annee}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Date d'émission</p>
                  <p className="text-base">
                    {new Date(result.attestation.createdAt).toLocaleDateString('fr-FR', {
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric',
                    })}
                  </p>
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Statut</p>
                  <p className="text-base capitalize">{result.attestation.status.toLowerCase()}</p>
                </div>
              </div>
            </>
          ) : (
            <div className="flex items-center gap-2 text-red-600">
              <XCircle className="h-6 w-6" />
              <span className="font-semibold">Attestation invalide</span>
            </div>
          )}

          {result.error && (
            <p className="text-sm text-muted-foreground mt-2">{result.error}</p>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

