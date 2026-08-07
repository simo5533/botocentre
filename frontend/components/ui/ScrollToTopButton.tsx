"use client"

import { useCallback, useEffect, useState } from "react"
import { usePathname } from "next/navigation"
import { AnimatePresence, motion, useReducedMotion } from "framer-motion"
import { ArrowUp } from "lucide-react"
import { cn } from "@/lib/utils"

const SHOW_AFTER_PX = 400

const MAIN_SCROLL_SELECTORS = [
  "#main-content",
  "#admin-panel-main",
  "#student-dashboard-main",
  "main.overflow-y-auto",
  "main.portal-scroll-y",
  "[data-portal-scroll='main']",
] as const

function canScrollVertically(el: HTMLElement): boolean {
  const style = window.getComputedStyle(el)
  const overflowY = style.overflowY
  const scrollable =
    overflowY === "auto" || overflowY === "scroll" || overflowY === "overlay"
  return scrollable && el.scrollHeight > el.clientHeight + 1
}

function collectScrollTargets(): Array<Window | HTMLElement> {
  const targets: Array<Window | HTMLElement> = [window]

  for (const selector of MAIN_SCROLL_SELECTORS) {
    const el = document.querySelector(selector)
    if (el instanceof HTMLElement && canScrollVertically(el)) {
      targets.push(el)
    }
  }

  // Fallback : premier ancêtre scrollable du contenu principal
  const main = document.querySelector("main")
  if (main instanceof HTMLElement && canScrollVertically(main) && !targets.includes(main)) {
    targets.push(main)
  }

  return targets
}

function readScrollTop(target: Window | HTMLElement): number {
  if (!(target instanceof HTMLElement)) {
    return (
      window.scrollY ||
      document.documentElement.scrollTop ||
      document.body.scrollTop ||
      0
    )
  }
  return target.scrollTop
}

function maxScrollTop(targets: Array<Window | HTMLElement>): number {
  let max = 0
  for (const target of targets) {
    max = Math.max(max, readScrollTop(target))
  }
  return max
}

function scrollTargetsToTop(
  targets: Array<Window | HTMLElement>,
  behavior: ScrollBehavior,
) {
  for (const target of targets) {
    if (!(target instanceof HTMLElement)) {
      window.scrollTo({ top: 0, behavior })
      document.documentElement.scrollTo({ top: 0, behavior })
      document.body.scrollTo({ top: 0, behavior })
    } else {
      target.scrollTo({ top: 0, behavior })
    }
  }
}

type ScrollToTopButtonProps = {
  className?: string
  /** Seuil d’apparition en pixels (défaut 400). */
  threshold?: number
}

/**
 * Bouton flottant global « Retour en haut ».
 * Suit le vrai conteneur de scroll (window ou <main> overflow).
 */
export function ScrollToTopButton({
  className,
  threshold = SHOW_AFTER_PX,
}: ScrollToTopButtonProps) {
  const pathname = usePathname()
  const reduceMotion = useReducedMotion()
  const [visible, setVisible] = useState(false)

  const syncVisibility = useCallback(() => {
    const targets = collectScrollTargets()
    setVisible(maxScrollTop(targets) >= threshold)
  }, [threshold])

  useEffect(() => {
    let raf = 0
    let targets: Array<Window | HTMLElement> = []

    const onScroll = () => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(syncVisibility)
    }

    const unbind = () => {
      for (const target of targets) {
        target.removeEventListener("scroll", onScroll)
      }
      window.removeEventListener("resize", onScroll)
      targets = []
    }

    const bind = () => {
      unbind()
      targets = collectScrollTargets()
      for (const target of targets) {
        target.addEventListener("scroll", onScroll, { passive: true })
      }
      window.addEventListener("resize", onScroll, { passive: true })
      syncVisibility()
    }

    bind()
    const rebindTimer = window.setTimeout(bind, 150)

    return () => {
      cancelAnimationFrame(raf)
      window.clearTimeout(rebindTimer)
      unbind()
    }
  }, [pathname, syncVisibility])

  const handleClick = () => {
    const behavior: ScrollBehavior = reduceMotion ? "auto" : "smooth"
    scrollTargetsToTop(collectScrollTargets(), behavior)
    // Focus skip target if present for a11y
    const topAnchor =
      document.getElementById("main-content") ||
      document.getElementById("admin-panel-main") ||
      document.getElementById("student-dashboard-main") ||
      document.querySelector("main")
    if (topAnchor instanceof HTMLElement) {
      const hadTabIndex = topAnchor.hasAttribute("tabindex")
      if (!hadTabIndex) topAnchor.setAttribute("tabindex", "-1")
      topAnchor.focus({ preventScroll: true })
      if (!hadTabIndex) {
        window.setTimeout(() => topAnchor.removeAttribute("tabindex"), 0)
      }
    }
  }

  return (
    <AnimatePresence>
      {visible ? (
        <motion.button
          key="scroll-to-top"
          type="button"
          onClick={handleClick}
          aria-label="Retour en haut de la page"
          title="Retour en haut"
          initial={reduceMotion ? { opacity: 1 } : { opacity: 0, y: 10, scale: 0.92 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 8, scale: 0.94 }}
          transition={
            reduceMotion
              ? { duration: 0 }
              : { duration: 0.22, ease: [0.2, 0.8, 0.2, 1] }
          }
          className={cn(
            "scroll-to-top-btn",
            "fixed z-[55] inline-flex size-11 items-center justify-center",
            "rounded-full border border-[var(--bs-border-strong)]",
            "bg-[var(--bs-surface)]/95 text-[var(--bs-primary-strong)]",
            "shadow-[0_8px_24px_rgba(16,42,67,0.14)] backdrop-blur-md",
            "transition-[background,box-shadow,transform] duration-180",
            "hover:bg-[var(--bs-primary-soft)] hover:shadow-[0_10px_28px_rgba(30,99,233,0.18)]",
            "active:scale-[0.96]",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--bs-primary)]/40 focus-visible:ring-offset-2",
            "print:hidden",
            className,
          )}
        >
          <ArrowUp className="size-5" aria-hidden />
        </motion.button>
      ) : null}
    </AnimatePresence>
  )
}
