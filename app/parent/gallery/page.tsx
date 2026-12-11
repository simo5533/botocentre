"use client"

import { GalleryPortalPage } from "@/frontend/components/gallery/GalleryPortalPage"

export default function ParentGalleryPage() {
  return (
    <GalleryPortalPage
      listApiPath="/api/parent/gallery"
      detailApiPath={(id) => `/api/parent/gallery/${id}`}
      backHref="/parent/dashboard"
      title="Galerie photos"
      subtitle="Photos de sorties et événements publiées pour les groupes de vos enfants."
    />
  )
}
