import type { Metadata } from "next"
import type { ReactNode } from "react"

export const metadata: Metadata = {
  title: "BotoSchool — Social Media Posts",
  robots: { index: false, follow: false },
}

/** Layout isolé — pas d'impact SEO */
export default function SocialBotoSchoolLayout({ children }: { children: ReactNode }) {
  return <>{children}</>
}
