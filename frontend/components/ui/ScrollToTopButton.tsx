"use client"

import { useCallback, useEffect, useState } from "react"
import { usePathname } from "next/navigation"
import { AnimatePresence, motion, useReducedMotion } from "framer-motion"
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
          initial={reduceMotion ? { opacity: 1 } : { opacity: 0, y: 12, scale: 0.88 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 10, scale: 0.9 }}
          transition={
            reduceMotion
              ? { duration: 0 }
              : { duration: 0.28, ease: [0.22, 1, 0.36, 1] }
          }
          whileHover={reduceMotion ? undefined : { y: -2 }}
          whileTap={reduceMotion ? undefined : { scale: 0.94 }}
          className={cn("scroll-to-top-btn", className)}
        >
          <span className="scroll-to-top-btn__ring" aria-hidden />
          <span className="scroll-to-top-btn__icon" aria-hidden>
            <svg
              viewBox="0 0 24 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="scroll-to-top-btn__svg"
            >
              <path
                d="M12 5.25v13"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
              />
              <path
                d="M7.4 10.1 12 5.25l4.6 4.85"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M8.75 5.25h6.5"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
                opacity="0.45"
              />
            </svg>
          </span>
        </motion.button>
      ) : null}
    </AnimatePresence>
  )
}
