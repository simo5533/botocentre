import type {
  Student as PrismaStudent,
  AttestationRequest as PrismaAttestationRequest,
  ChatMessage as PrismaChatMessage,
} from "@prisma/client"

// Frontend-safe Student type (password excluded)
export type Student = Omit<PrismaStudent, "password"> & {
  avatar?: string
}

// Use Prisma types directly for these
export type AttestationRequest = PrismaAttestationRequest & {
  type?: "Attestation" | "Relevé" | "Certificat" // Optional for backward compatibility
}

export type ChatMessage = PrismaChatMessage & {
  timestamp?: number // Optional for backward compatibility
}

// Legacy session type (not used with real DB, but kept for type compatibility)
export type AuthSession = {
  student: Student
  token: string
  expiresAt: number
}

// Type pour les sections du tableau de bord
export type DashboardSection =
  | "overview"
  | "attestations"
  | "documents"
  | "inscriptions"
  | "calendar"
  | "class"
  | "support"
  | "absences"
  | "notes"
  | "canteen"
