import type { ReactNode } from "react"
import { Manrope, Space_Grotesk } from "next/font/google"

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-reel-display",
  weight: ["500", "600", "700"],
})

const manrope = Manrope({
  subsets: ["latin"],
  variable: "--font-reel-body",
  weight: ["500", "600", "700", "800"],
})

export const metadata = {
  title: "BotoSchool — Reel 30s",
  robots: { index: false, follow: false },
}

export default function ReelsLayout({ children }: { children: ReactNode }) {
  return (
    <div
      className={`${spaceGrotesk.variable} ${manrope.variable} [font-family:var(--font-reel-body)] [&_.font-display]:[font-family:var(--font-reel-display)]`}
    >
      {children}
    </div>
  )
}
