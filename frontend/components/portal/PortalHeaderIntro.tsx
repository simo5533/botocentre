"use client"

import { PORTAL_HEADER_INTRO } from "@/lib/portal-brand"

export function PortalHeaderIntro() {
  return (
    <div className="header-intro flex min-w-0 flex-col leading-tight">
      <p className="header-intro-subtitle line-clamp-2 max-w-[11rem] md:max-w-[14rem]">
        {PORTAL_HEADER_INTRO.subtitleDesktop}
      </p>
    </div>
  )
}
