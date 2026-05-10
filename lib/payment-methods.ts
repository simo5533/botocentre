import { z } from "zod"

/** Codes stockés en base pour les lignes de paiement mensuel. */
export const PAYMENT_METHOD_CODES = ["CASH", "CHEQUE", "TRANSFER", "OTHER"] as const
export type PaymentMethodCode = (typeof PAYMENT_METHOD_CODES)[number]

export const paymentMethodValueSchema = z.enum(
  PAYMENT_METHOD_CODES as unknown as [PaymentMethodCode, ...PaymentMethodCode[]]
)

export const PAYMENT_METHOD_LABELS: Record<PaymentMethodCode, string> = {
  CASH: "Espèces",
  CHEQUE: "Chèque",
  TRANSFER: "Virement",
  OTHER: "Autre",
}

export function isPaymentMethodCode(v: string): v is PaymentMethodCode {
  return (PAYMENT_METHOD_CODES as readonly string[]).includes(v)
}

export function paymentMethodLabel(code: string | null | undefined): string {
  if (!code) return "—"
  return isPaymentMethodCode(code) ? PAYMENT_METHOD_LABELS[code] : code
}

export function paymentMethodSelectOptions(): { value: PaymentMethodCode; label: string }[] {
  return PAYMENT_METHOD_CODES.map((value) => ({ value, label: PAYMENT_METHOD_LABELS[value] }))
}
