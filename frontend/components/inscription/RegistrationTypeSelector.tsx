"use client"

import { useId, useRef, type KeyboardEvent } from "react"
import { motion, useReducedMotion } from "framer-motion"
import { School, Smartphone } from "lucide-react"
import { cn } from "@/lib/utils"

export type RegistrationType = "school" | "application"

export interface RegistrationTypeSelectorProps {
  value: RegistrationType
  onChange: (value: RegistrationType) => void
  disabled?: boolean
}

const OPTIONS: {
  value: RegistrationType
  label: string
  Icon: typeof School
}[] = [
  {
    value: "school",
    label: "Inscription à l’école",
    Icon: School,
  },
  {
    value: "application",
    label: "Inscription dans l’application",
    Icon: Smartphone,
  },
]

/**
 * Sélecteur exclusif (segmented control) — type d’inscription sur /inscription.
 */
export function RegistrationTypeSelector({
  value,
  onChange,
  disabled = false,
}: RegistrationTypeSelectorProps) {
  const groupId = useId()
  const reduceMotion = useReducedMotion()
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([])

  const focusOption = (index: number) => {
    const el = optionRefs.current[index]
    el?.focus()
  }

  const selectByIndex = (index: number) => {
    const next = OPTIONS[index]
    if (!next || disabled) return
    onChange(next.value)
    focusOption(index)
  }

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (disabled) return
    const currentIndex = OPTIONS.findIndex((o) => o.value === value)
    if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      event.preventDefault()
      selectByIndex((currentIndex + 1) % OPTIONS.length)
    } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      event.preventDefault()
      selectByIndex((currentIndex - 1 + OPTIONS.length) % OPTIONS.length)
    } else if (event.key === "Home") {
      event.preventDefault()
      selectByIndex(0)
    } else if (event.key === "End") {
      event.preventDefault()
      selectByIndex(OPTIONS.length - 1)
    }
  }

  return (
    <section
      className={cn(
        "rounded-2xl border border-[var(--bs-border)] bg-[var(--bs-surface)]",
        "p-4 sm:p-5 shadow-[0_8px_24px_rgba(16,42,67,0.06)]",
        "mt-1 mb-1 sm:mt-2 sm:mb-1.5",
      )}
      aria-labelledby={`${groupId}-title`}
    >
      <div className="mb-3 space-y-1">
        <h2
          id={`${groupId}-title`}
          className="text-sm font-semibold text-[var(--bs-navy)]"
        >
          Type d’inscription
        </h2>
        <p className="text-sm text-[var(--bs-text-secondary)]">
          Sélectionnez le parcours d’inscription souhaité.
        </p>
      </div>

      <div
        role="radiogroup"
        aria-label="Type d’inscription"
        aria-disabled={disabled || undefined}
        onKeyDown={onKeyDown}
        className={cn(
          "relative grid grid-cols-1 gap-1.5 sm:grid-cols-2",
          "rounded-2xl border border-[var(--bs-border)] bg-[var(--bs-app-bg)]/80 p-1.5",
        )}
      >
        {OPTIONS.map((option, index) => {
          const isActive = value === option.value
          const { Icon } = option
          return (
            <motion.button
              key={option.value}
              ref={(node) => {
                optionRefs.current[index] = node
              }}
              type="button"
              role="radio"
              aria-checked={isActive}
              tabIndex={isActive ? 0 : -1}
              disabled={disabled}
              onClick={() => onChange(option.value)}
              whileTap={disabled || reduceMotion ? undefined : { scale: 0.98 }}
              className={cn(
                "relative flex min-h-[54px] w-full items-center justify-center gap-2.5",
                "rounded-xl px-3 py-2.5 text-left sm:text-center",
                "transition-colors duration-200",
                "focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[var(--bs-primary)]/15 focus-visible:ring-offset-1",
                "disabled:cursor-not-allowed disabled:opacity-60",
                isActive
                  ? "text-[var(--bs-primary)]"
                  : "text-[var(--bs-navy)]/75 hover:text-[var(--bs-navy)]",
              )}
              style={{ minHeight: 54 }}
            >
              {isActive ? (
                <motion.span
                  layoutId={reduceMotion ? undefined : "registration-type-active"}
                  className={cn(
                    "absolute inset-0 rounded-xl",
                    "border border-[rgba(30,99,233,0.22)] bg-[var(--bs-surface)]",
                    "shadow-[0_6px_18px_rgba(30,99,233,0.12)]",
                  )}
                  transition={
                    reduceMotion
                      ? { duration: 0 }
                      : { type: "spring", stiffness: 420, damping: 34 }
                  }
                  aria-hidden
                />
              ) : null}
              <Icon
                className={cn(
                  "relative z-10 h-5 w-5 shrink-0",
                  isActive ? "text-[var(--bs-primary)]" : "text-[var(--bs-text-muted)]",
                )}
                aria-hidden="true"
              />
              <span className="relative z-10 text-sm font-semibold leading-snug">
                {option.label}
              </span>
            </motion.button>
          )
        })}
      </div>
    </section>
  )
}
