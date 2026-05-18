"use client"

import { useId } from "react"
import { ImagePlus, X } from "lucide-react"
import { Label } from "@/frontend/components/ui/label"
import { Button } from "@/frontend/components/ui/button"

type Props = {
  value: string | null
  onChange: (dataUrl: string | null) => void
  disabled?: boolean
}

export function LostFoundPhotoField({ value, onChange, disabled }: Props) {
  const inputId = useId()

  return (
    <div className="space-y-2">
      <Label htmlFor={inputId} className="flex items-center gap-2">
        <ImagePlus className="h-4 w-4 text-slate-500" />
        Photo de l&apos;objet (optionnel)
      </Label>
      {value ? (
        <div className="flex items-start gap-3">
          <img
            src={value}
            alt="Aperçu"
            className="h-28 w-28 rounded-lg border border-slate-200 object-cover bg-white shrink-0"
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={disabled}
            onClick={() => onChange(null)}
          >
            <X className="h-4 w-4 mr-1" />
            Retirer
          </Button>
        </div>
      ) : (
        <p className="text-xs text-slate-500">Aide à identifier l&apos;objet (couleur, forme, marque…).</p>
      )}
      <input
        id={inputId}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        disabled={disabled}
        className="block w-full text-sm text-slate-600 file:mr-3 file:rounded-md file:border-0 file:bg-amber-50 file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-amber-900 hover:file:bg-amber-100"
        onChange={(e) => {
          const f = e.target.files?.[0]
          e.target.value = ""
          if (!f) return
          if (f.size > 1.5 * 1024 * 1024) {
            alert("Image trop volumineuse (maximum 1,5 Mo).")
            return
          }
          const fr = new FileReader()
          fr.onload = () => {
            if (typeof fr.result === "string") onChange(fr.result)
          }
          fr.readAsDataURL(f)
        }}
      />
      <p className="text-xs text-slate-400">JPEG, PNG ou WebP · max. 1,5 Mo</p>
    </div>
  )
}
