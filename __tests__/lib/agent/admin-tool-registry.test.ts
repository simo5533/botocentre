/**
 * Tests unitaires — schémas outils admin + normalisation entités.
 */
import {
  createStudentSchema,
  deleteStudentSchema,
  recordPaymentSchema,
} from "@/lib/agent/tools/admin-tool-schemas"
import {
  extractEmail,
  extractStudentNameQuery,
  normalizePaymentMethod,
  normalizeYearMonth,
} from "@/lib/agent/entity-resolution/admin-entity-resolver"
import { ADMIN_AGENT_TOOL_NAMES } from "@/lib/agent/tools/admin-tool-registry"
import { parseRecordPaymentTask } from "@/lib/agent/write-routing"
import { requiresConfirmation } from "@/lib/agent/risk-engine"

describe("admin-tool-schemas", () => {
  it("accepte createStudent valide", () => {
    const r = createStudentSchema.safeParse({
      firstName: "Sara",
      lastName: "Benali",
      email: "sara@test.com",
      annee: "5ème A",
    })
    expect(r.success).toBe(true)
  })

  it("accepte createStudent sans annee (optionnelle)", () => {
    const r = createStudentSchema.safeParse({
      firstName: "Sara",
      lastName: "Benali",
      email: "sara@test.com",
    })
    expect(r.success).toBe(true)
  })

  it("refuse createStudent sans email", () => {
    const r = createStudentSchema.safeParse({
      firstName: "Sara",
      lastName: "Benali",
      annee: "5ème A",
    })
    expect(r.success).toBe(false)
  })

  it("refuse propriétés supplémentaires (strict)", () => {
    const r = createStudentSchema.safeParse({
      firstName: "Sara",
      lastName: "Benali",
      email: "sara@test.com",
      annee: "5ème A",
      schoolId: 1,
    })
    expect(r.success).toBe(false)
  })

  it("deleteStudent n’exige pas confirm du LLM", () => {
    const r = deleteStudentSchema.safeParse({ studentId: 12 })
    expect(r.success).toBe(true)
  })

  it("accepte deleteStudent par email", () => {
    const r = deleteStudentSchema.safeParse({ email: "sara@test.com" })
    expect(r.success).toBe(true)
  })

  it("accepte deleteStudent par nom", () => {
    const r = deleteStudentSchema.safeParse({ firstName: "Sara", lastName: "Benali" })
    expect(r.success).toBe(true)
  })

  it("recordPayment valide montant", () => {
    const r = recordPaymentSchema.safeParse({
      studentId: 1,
      amount: 500,
      yearMonth: "2026-08",
      paymentMethod: "CASH",
    })
    expect(r.success).toBe(true)
  })

  it("recordPayment refuse montant négatif", () => {
    const r = recordPaymentSchema.safeParse({ studentId: 1, amount: -1 })
    expect(r.success).toBe(false)
  })
})

describe("entity normalization", () => {
  it("extrait un e-mail d’une phrase", () => {
    expect(extractEmail("Supprime Mohamed email sara@test.com")).toBe("sara@test.com")
  })

  it("extrait le nom hors mots-outils", () => {
    expect(extractStudentNameQuery("Supprime l'élève Sara Benali email sara@test.com")).toBe("Sara Benali")
  })

  it("parse un paiement « ajouter montant à Omar 2000 dh »", () => {
    const p = parseRecordPaymentTask("ajouter montant a omar laasri 2000 dh montant de paiment")
    expect(p).toEqual({ amount: 2000, nameQuery: "omar laasri" })
  })

  it("normalise août 2026", () => {
    expect(normalizeYearMonth("août 2026")).toBe("2026-08")
  })

  it("normalise espèces → CASH", () => {
    expect(normalizePaymentMethod("espèces")).toBe("CASH")
  })

  it("normalise virement → TRANSFER", () => {
    expect(normalizePaymentMethod("virement")).toBe("TRANSFER")
  })
})

describe("registry catalog", () => {
  it("expose 32 outils canoniques", () => {
    expect(ADMIN_AGENT_TOOL_NAMES).toHaveLength(32)
  })

  it("écritures risk≥2 demandent confirmation", () => {
    expect(requiresConfirmation(2)).toBe(true)
    expect(requiresConfirmation(3)).toBe(true)
    expect(requiresConfirmation(4)).toBe(true)
    expect(requiresConfirmation(1)).toBe(false)
  })
})
