/**
 * Envoi d'e-mails : priorité Gmail (SMTP) si GMAIL_USER + GMAIL_APP_PASSWORD,
 * sinon API Resend (RESEND_API_KEY + EMAIL_FROM).
 *
 * Gmail : compte Google avec « mot de passe d'application » (sécurité Google).
 */

import nodemailer from "nodemailer"
import { logger } from "@/lib/logger"

export type SendEmailResult = { ok: true } | { ok: false; error: string }

export function emailStatusLabel(r: SendEmailResult): string {
  if (r.ok === false) return r.error
  return "sent"
}

export function isGmailConfigured(): boolean {
  return Boolean(process.env.GMAIL_USER?.trim() && process.env.GMAIL_APP_PASSWORD?.trim())
}

export function isResendConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY?.trim() && process.env.EMAIL_FROM?.trim())
}

export function isEmailConfigured(): boolean {
  return isGmailConfigured() || isResendConfigured()
}

async function sendViaGmail(params: {
  to: string[]
  subject: string
  text: string
  html?: string
  replyTo?: string | null
}): Promise<SendEmailResult> {
  const user = process.env.GMAIL_USER?.trim()
  const pass = process.env.GMAIL_APP_PASSWORD?.trim().replace(/\s/g, "")
  if (!user || !pass) {
    return { ok: false, error: "Gmail non configuré (GMAIL_USER, GMAIL_APP_PASSWORD)." }
  }
  const to = params.to.map((e) => e.trim()).filter(Boolean)
  if (to.length === 0) {
    return { ok: false, error: "Aucun destinataire." }
  }
  try {
    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: { user, pass },
    })
    const fromName = process.env.GMAIL_FROM_NAME?.trim() || "Portail scolaire"
    await transporter.sendMail({
      from: `"${fromName}" <${user}>`,
      to,
      subject: params.subject,
      text: params.text,
      ...(params.html ? { html: params.html } : {}),
      ...(params.replyTo?.trim() ? { replyTo: params.replyTo.trim() } : {}),
    })
    return { ok: true }
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e)
    logger.error("[send-email] Gmail SMTP failed", { error: e })
    return { ok: false, error: msg }
  }
}

async function sendViaResend(params: {
  to: string[]
  subject: string
  text: string
  html?: string
}): Promise<SendEmailResult> {
  const key = process.env.RESEND_API_KEY?.trim()
  const from = process.env.EMAIL_FROM?.trim()
  if (!key || !from) {
    logger.warn("[send-email] RESEND_API_KEY ou EMAIL_FROM manquant")
    return { ok: false, error: "Resend non configuré (RESEND_API_KEY, EMAIL_FROM)." }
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
    logger.error("[send-email] Resend fetch failed", { error: e })
    return { ok: false, error: msg }
  }
}

/**
 * Envoie un e-mail (Gmail en priorité, sinon Resend).
 * `replyTo` : pris en charge uniquement avec Gmail.
 */
export async function sendEmail(params: {
  to: string[]
  subject: string
  text: string
  html?: string
  replyTo?: string | null
}): Promise<SendEmailResult> {
  if (isGmailConfigured()) {
    return sendViaGmail(params)
  }
  if (isResendConfigured()) {
    return sendViaResend(params)
  }
  logger.warn("[send-email] Aucun transport (ni Gmail ni Resend)")
  return {
    ok: false,
    error: "Aucune messagerie configurée. Définissez GMAIL_USER + GMAIL_APP_PASSWORD (Gmail) ou RESEND_API_KEY + EMAIL_FROM.",
  }
}
