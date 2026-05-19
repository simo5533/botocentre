import type { MassarConfig } from '@/lib/massar/config'

export type MassarAbsencePayload = {
  type: 'ABSENCE'
  codeMassar: string
  date: string
  subject: string
  className: string | null
  establishmentCode: string | null
  justified: boolean | null
  action: 'CREATE' | 'DELETE'
}

export type MassarGradePayload = {
  type: 'GRADE'
  codeMassar: string
  moduleName: string
  semester: number
  gradeIndex: number
  value: number
  establishmentCode: string | null
}

export type MassarOutboundPayload = MassarAbsencePayload | MassarGradePayload

export async function pushToMassarApi(
  config: MassarConfig,
  payload: MassarOutboundPayload
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!config.enabled) {
    return { ok: false, error: 'Synchronisation MASSAR désactivée.' }
  }
  if (!config.apiBaseUrl) {
    return {
      ok: false,
      error: 'URL API MASSAR non configurée (Paramètres MASSAR ou MASSAR_API_BASE_URL).',
    }
  }

  const base = config.apiBaseUrl.replace(/\/$/, '')
  const path = payload.type === 'ABSENCE' ? '/absences' : '/grades'
  const url = `${base}${path}`

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(process.env.MASSAR_API_TOKEN
          ? { Authorization: `Bearer ${process.env.MASSAR_API_TOKEN}` }
          : {}),
      },
      body: JSON.stringify({
        establishmentCode: config.establishmentCode,
        ...payload,
      }),
    })
    if (!res.ok) {
      const text = await res.text().catch(() => '')
      return {
        ok: false,
        error: `MASSAR HTTP ${res.status}${text ? ` — ${text.slice(0, 200)}` : ''}`,
      }
    }
    return { ok: true }
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'Erreur réseau MASSAR'
    return { ok: false, error: msg }
  }
}
