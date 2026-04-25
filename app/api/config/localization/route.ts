/**
 * API Localisation : pays actif + villes pour le transport (multi-pays).
 * Utilisé par la page transport étudiant pour afficher les villes du pays configuré.
 */

import { NextResponse } from "next/server"
import { prisma } from "@/database/db"
import { getCitiesForCountry, COUNTRY_NAMES } from "@/lib/cities-by-country"

const DEFAULT_COUNTRY = "MA"

export async function GET() {
  try {
    const row = await prisma.appConfig.findUnique({
      where: { key: "defaultCountry" },
    })
    const countryCode = (row?.value ?? DEFAULT_COUNTRY).toUpperCase()
    const countryName = COUNTRY_NAMES[countryCode] ?? "Maroc"
    const cities = getCitiesForCountry(countryCode)

    return NextResponse.json({
      success: true,
      data: { countryCode, countryName, cities },
      timestamp: new Date().toISOString(),
    })
  } catch (e) {
    console.error("GET /api/config/localization error:", e)
    return NextResponse.json(
      {
        success: false,
        error: "Erreur lors du chargement de la localisation.",
        timestamp: new Date().toISOString(),
      },
      { status: 500 }
    )
  }
}
