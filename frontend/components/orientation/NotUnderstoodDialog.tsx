"use client"

import { useState } from "react"
import { HelpCircle, Loader2 } from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/frontend/components/ui/dialog"
import { Button } from "@/frontend/components/ui/button"
import { Label } from "@/frontend/components/ui/label"
import { Textarea } from "@/frontend/components/ui/textarea"
import { HELP_TYPES } from "@/lib/orientation/constants"

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSubmit: (data: { helpType: string; message: string }) => Promise<void>
}

export function NotUnderstoodDialog({ open, onOpenChange, onSubmit }: Props) {
  const [helpType, setHelpType] = useState<string>(HELP_TYPES[0].value)
  const [message, setMessage] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")

  const handleSubmit = async () => {
    if (!message.trim()) {
      setError("Expliquez ce que vous n'avez pas compris.")
      return
    }
    setLoading(true)
    setError("")
    try {
      await onSubmit({ helpType, message: message.trim() })
      setMessage("")
      onOpenChange(false)
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur")
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <HelpCircle className="w-5 h-5 text-amber-600" />
            Je n&apos;ai pas compris
          </DialogTitle>
          <DialogDescription>
            Décrivez ce qui n&apos;est pas clair. L&apos;école sera notifiée et pourra vous aider.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Que souhaitez-vous ?</Label>
            <div className="space-y-2">
              {HELP_TYPES.map((h) => (
                <label key={h.value} className="flex items-center gap-2 rounded-lg border p-3 cursor-pointer hover:bg-slate-50">
                  <input
                    type="radio"
                    name="helpType"
                    value={h.value}
                    checked={helpType === h.value}
                    onChange={() => setHelpType(h.value)}
                  />
                  <span className="text-sm">{h.label}</span>
                </label>
              ))}
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="not-understood-msg">Votre message</Label>
            <Textarea
              id="not-understood-msg"
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Expliquez ce que vous n'avez pas compris…"
            />
          </div>
          {error && <p className="text-sm text-red-600">{error}</p>}
        </div>
        <DialogFooter className="flex-col sm:flex-row gap-2">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={loading}>
            Annuler
          </Button>
          <Button type="button" onClick={handleSubmit} disabled={loading}>
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : "Envoyer ma demande"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
