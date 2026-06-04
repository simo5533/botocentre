"use client"

import { PORTAL_HEADER_INTRO } from "@/lib/portal-brand"

export function PortalHeaderIntro() {
  return (
    <div className="header-intro flex min-w-0 flex-col leading-tight">
      <p className="header-intro-title line-clamp-2 md:line-clamp-none">
        <span className="md:hidden max-[400px]:hidden">{PORTAL_HEADER_INTRO.titleMobile}</span>
        <span className="hidden max-[400px]:inline md:hidden">{PORTAL_HEADER_INTRO.titleMobileXs}</span>
        <span className="hidden md:inline">{PORTAL_HEADER_INTRO.titleDesktop}</span>
      </p>
      <p className="header-intro-subtitle hidden md:block">
        {PORTAL_HEADER_INTRO.subtitleDesktop}
      </p>
    </div>
  )
}
