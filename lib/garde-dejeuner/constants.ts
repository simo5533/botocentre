export const GARDE_DEJEUNER_DEFAULT_FEE_KEY = "gardeDejeunerDefaultMonthlyFee"

export const GARDE_DEJEUNER_STATUS = {
  ACTIVE: "ACTIVE",
  INACTIVE: "INACTIVE",
} as const

export type GardeDejeunerStatus = (typeof GARDE_DEJEUNER_STATUS)[keyof typeof GARDE_DEJEUNER_STATUS]

export const GARDE_DEJEUNER_STATUS_LABEL: Record<GardeDejeunerStatus, string> = {
  ACTIVE: "Actif",
  INACTIVE: "Inactif",
}
