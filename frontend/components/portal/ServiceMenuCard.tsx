/**
 * Carte de service premium 3D — menus latéraux BotoSchool
 * Une seule source visuelle pour élève, parent, professeur, admin.
 */

"use client"

import Link from "next/link"
import Image from "next/image"
import type { LucideIcon } from "lucide-react"
import type { ReactNode } from "react"
import { cn } from "@/lib/utils"

export type ServiceMenuCardColor =
  | "blue"
  | "orange"
  | "green"
  | "purple"
  | "pink"
  | "cyan"
  | "lavender"
  | "slate"

export type ServiceMenuCardVariant = "student" | "parent" | "teacher" | "admin"

export type ServiceMenuCardProps = {
  label: string
  /** Remplace le texte du label (ex. MessagesClasseNavLabel). */
  labelContent?: ReactNode
  description?: string
  icon: LucideIcon
  /** Logo image (ex. Agent IA) — remplace le glyphe Lucide si présent. */
  iconSrc?: string
  /** Icône image circulaire (logo Agent IA). */
  iconSrcRounded?: boolean
  href?: string
  active?: boolean
  color?: ServiceMenuCardColor
  variant?: ServiceMenuCardVariant
  onClick?: () => void
  disabled?: boolean
  className?: string
}

export function ServiceMenuCard({
  label,
  labelContent,
  description,
  icon: Icon,
  iconSrc,
  iconSrcRounded = false,
  href,
  active = false,
  color = "blue",
  variant = "student",
  onClick,
  disabled = false,
  className,
}: ServiceMenuCardProps) {
  const content = (
    <>
      <span
        className={cn(
          "service-menu-card__icon",
          `service-menu-card__icon--${color}`,
          active && "service-menu-card__icon--active",
          iconSrcRounded && "overflow-hidden !rounded-full",
        )}
        aria-hidden
      >
        {iconSrc ? (
          <Image
            src={iconSrc}
            alt=""
            width={20}
            height={20}
            className={cn(
              "service-menu-card__glyph h-full w-full object-cover object-[50%_42%] scale-[1.15]",
              iconSrcRounded && "rounded-full",
            )}
            aria-hidden
          />
        ) : (
          <Icon className="service-menu-card__glyph" strokeWidth={active ? 2.25 : 2} />
        )}
      </span>
      <span className="service-menu-card__text">
        <span className="service-menu-card__label">{labelContent ?? label}</span>
        {description ? <span className="service-menu-card__desc">{description}</span> : null}
      </span>
      {active ? <span className="service-menu-card__active-dot" aria-hidden /> : null}
    </>
  )

  const classes = cn(
    "service-menu-card",
    `service-menu-card--${variant}`,
    `service-menu-card--tone-${color}`,
    active && "service-menu-card--active",
    disabled && "service-menu-card--disabled",
    className,
  )

  if (disabled) {
    return (
      <span className={classes} aria-disabled="true" role="link">
        {content}
      </span>
    )
  }

  if (href) {
    return (
      <Link
        href={href}
        onClick={onClick}
        className={classes}
        aria-current={active ? "page" : undefined}
        aria-label={label}
      >
        {content}
      </Link>
    )
  }

  return (
    <button
      type="button"
      onClick={onClick}
      className={classes}
      aria-current={active ? "page" : undefined}
      aria-label={label}
    >
      {content}
    </button>
  )
}
