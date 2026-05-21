import { cn } from "@/lib/utils"

export const MOBILE_BRAND_TAGLINE = "Le cerveau digitale de votre école"

type MobileBrandBarProps = {
  className?: string
  as?: "p" | "span"
}

/** Slogan BoToSchool affiché dans les barres du haut sur petit écran. */
export function MobileBrandBar({ className, as: Tag = "p" }: MobileBrandBarProps) {
  return (
    <Tag
      className={cn(
        "text-center text-xs font-semibold text-[#2563EB] leading-snug",
        className,
      )}
    >
      {MOBILE_BRAND_TAGLINE}
    </Tag>
  )
}
