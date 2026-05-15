/** Carte embarquée OpenStreetMap (iframe export) — marqueur à lat/lng (position chauffeur / bus). */
export function osmEmbedUrl(lat: number, lng: number, bboxDelta = 0.012): string {
  const bbox = `${lng - bboxDelta},${lat - bboxDelta},${lng + bboxDelta},${lat + bboxDelta}`
  return `https://www.openstreetmap.org/export/embed.html?bbox=${encodeURIComponent(bbox)}&layer=mapnik&marker=${lat}%2C${lng}`
}

/** Lien pour ouvrir la même zone dans OSM (carte pleine page). */
export function osmExternalMapUrl(lat: number, lng: number, zoom = 16): string {
  return `https://www.openstreetmap.org/#map=${zoom}/${lat}/${lng}`
}
