"use client"

import { ProtectedRoute } from "@/frontend/components/ProtectedRoute"
import { GalleryPortalPage } from "@/frontend/components/gallery/GalleryPortalPage"

export default function StudentGalleryPage() {
  return (
    <ProtectedRoute>
      <GalleryPortalPage
        listApiPath="/api/student/gallery"
        detailApiPath={(id) => `/api/student/gallery/${id}`}
        backHref="/dashboard"
        title="Galerie photos"
        subtitle="Photos de sorties et événements publiées pour votre groupe."
      />
    </ProtectedRoute>
  )
}
