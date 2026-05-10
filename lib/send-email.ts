/**
 * Envoi d'e-mails transactionnels via l'API Resend (HTTPS, sans paquet npm).
 * Variables : RESEND_API_KEY, EMAIL_FROM (ex. "Botoschool <noreply@votredomaine.com>").
 */

import { logger } from "@/lib/logger"

export type SendEmailResult = { ok: true } | { ok: false; error: string }

export function emailStatusLabel(r: SendEmailResult): string {
  if (r.ok === false) return r.error
  return "sent"
}

export function isEmailConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY?.trim() && process.env.EMAIL_FROM?.trim())
}

export async function sendEmail(params: {
  to: string[]
  subject: string
  text: string
  html?: string
}): Promise<SendEmailResult> {
  const key = process.env.RESEND_API_KEY?.trim()
  const from = process.env.EMAIL_FROM?.trim()
  if (!key || !from) {
    logger.warn("[send-email] RESEND_API_KEY ou EMAIL_FROM manquant — e-mail non envoyé")
    return { ok: false, error: "Configuration e-mail absente (RESEND_API_KEY, EMAIL_FROM)." }
  }
  const to = params.to.map((e) => e.trim()).filter(Boolean)
  if (to.length === 0) {
    return { ok: false, error: "Aucun destinataire." }
  }
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to,
        subject: params.subject,
        text: params.text,
        ...(params.html ? { html: params.html } : {}),
      }),
    })
    const data = (await res.json().catch(() => ({}))) as { message?: string }
    if (!res.ok) {
      const err = data?.message || res.statusText || "Erreur Resend"
      logger.error("[send-email] Resend error", { status: res.status, err })
      return { ok: false, error: err }
    }
    return { ok: true }
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e)
    logger.error("[send-email] fetch failed", { error: e })
    return { ok: false, error: msg }
  }
}
