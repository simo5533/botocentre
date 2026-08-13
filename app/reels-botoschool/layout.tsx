import type { ReactNode } from "react"
import "./reels-fonts.css"

export const metadata = {
  title: "BotoSchool — Reel 30s",
  robots: { index: false, follow: false },
}

export default function ReelsLayout({ children }: { children: ReactNode }) {
  return <div className="reels-botoschool-root">{children}</div>
}
