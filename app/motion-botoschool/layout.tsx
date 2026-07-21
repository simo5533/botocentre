import type { Metadata } from "next"
import type { ReactNode } from "react"

export const metadata: Metadata = {
  title: "BotoSchool — Motion Video",
  robots: { index: false, follow: false },
}

/** Layout isolé — pas d'impact SEO, fond neutre pour l'enregistrement */
export default function MotionBotoSchoolLayout({ children }: { children: ReactNode }) {
  return <>{children}</>
}
