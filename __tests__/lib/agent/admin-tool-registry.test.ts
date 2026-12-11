/**
 * Tests unitaires — schémas outils admin + normalisation entités.
 */
import {
  createAbsenceSchema,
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
import { parseKeywordCommand, parseProfessorKeywordCommand } from "@/lib/agent/keyword-commands"
import { completeClassSpec, parseClassSpec } from "@/lib/agent/parse-class-spec"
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

  it("accepte createAbsence par nom", () => {
    const r = createAbsenceSchema.safeParse({ name: "Omar Laasri", date: "2026-08-11" })
    expect(r.success).toBe(true)
  })
})

describe("entity normalization", () => {
  it("extrait un e-mail d’une phrase", () => {
    expect(extractEmail("Supprime Mohamed email sara@test.com")).toBe("sara@test.com")
  })

  it("extrait le nom hors mots-outils", () => {
    expect(extractStudentNameQuery("Supprime l'élève Sara Benali email sara@test.com")).toBe("Sara Benali")
  })

  it("extrait le nom depuis « ajoute l'absence a … »", () => {
    expect(extractStudentNameQuery("ajoute l'absence a Sara Benali")).toBe("Sara Benali")
  })

  it("parse un paiement « ajouter montant à Omar 2000 dh »", () => {
    const p = parseRecordPaymentTask("ajouter montant a omar laasri 2000 dh montant de paiment")
    expect(p).toEqual({ amount: 2000, nameQuery: "omar laasri" })
  })
})

describe("mots-clés agent", () => {
  it("ajoute élève + email", () => {
    const c = parseKeywordCommand("ajoute Sara Benali sara@test.com")
    expect(c?.toolName).toBe("createStudent")
    expect(c?.args.email).toBe("sara@test.com")
    expect(c?.args.firstName).toBe("Sara")
  })

  it("supprime par nom", () => {
    const c = parseKeywordCommand("supprime Omar Laasri")
    expect(c?.toolName).toBe("deleteStudent")
    expect(c?.args.name).toMatch(/Omar/i)
  })

  it("montant dh", () => {
    const c = parseKeywordCommand("montant omar laasri 2000 dh")
    expect(c?.toolName).toBe("recordPayment")
    expect(c?.args.amount).toBe(2000)
  })

  it("liste élèves", () => {
    expect(parseKeywordCommand("liste eleves")?.toolName).toBe("listStudents")
  })

  it("impayés", () => {
    expect(parseKeywordCommand("impayes")?.toolName).toBe("listUnpaidStudents")
  })

  it("stats", () => {
    expect(parseKeywordCommand("stats")?.toolName).toBe("getAdminStatsSummary")
  })

  it("ajoute une absence par nom", () => {
    const c = parseKeywordCommand("ajoute absence omar laasri")
    expect(c?.toolName).toBe("createAbsence")
    expect(String(c?.args.name)).toMatch(/omar/i)
    expect(c?.args.date).toMatch(/^\d{4}-\d{2}-\d{2}$/)
  })

  it("absence + nom sans verbe « ajoute »", () => {
    const c = parseKeywordCommand("absence omar laasri")
    expect(c?.toolName).toBe("createAbsence")
    expect(String(c?.args.name)).toMatch(/omar/i)
  })

  it("l’absence de l’élève", () => {
    const c = parseKeywordCommand("ajoute l'absence a sara benali")
    expect(c?.toolName).toBe("createAbsence")
    expect(String(c?.args.name)).toMatch(/sara/i)
  })

  it("liste absences n’est pas une création", () => {
    expect(parseKeywordCommand("liste absences")?.toolName).toBe("listAbsences")
  })

  it("crée classe collège (pas Primaire)", () => {
    const c = parseKeywordCommand("crée classe 2ème collège")
    expect(c?.toolName).toBe("createClass")
    expect(c?.args.filiere).toBe("Collège")
    expect(c?.args.annee).toBe("2ème année collège")
  })

  it("demande le niveau si classe sans précision", () => {
    const c = parseKeywordCommand("crée une classe")
    expect(c?.toolName).toBe("createClass")
    expect(c?.missing).toContain("niveau/année")
  })

  it("liste classes collège", () => {
    const c = parseKeywordCommand("liste les classes du college")
    expect(c?.toolName).toBe("listClasses")
    expect(c?.args.filiere).toBe("Collège")
  })

  it("génère emploi du temps 2ème collège", () => {
    const c = parseKeywordCommand("génère emploi du temps 2ème année collège")
    expect(c?.toolName).toBe("generateClassSchedule")
    expect(c?.args.queryHint).toMatch(/2/i)
  })

  it("génère emploi du temps avec #25", () => {
    const c = parseKeywordCommand("génère emploi du temps #25 2ème année collège")
    expect(c?.toolName).toBe("generateClassSchedule")
    expect(c?.args.classId).toBe(25)
  })

  it("génère emploi du temps avec seulement #25", () => {
    const c = parseKeywordCommand("#25")
    expect(c?.toolName).toBe("generateClassSchedule")
    expect(c?.args.classId).toBe(25)
  })

  it("emploi du temps → liens PDF (sans LLM)", () => {
    const c = parseKeywordCommand("donne emploi temps des classe de deuxieme anne colege")
    expect(c?.toolName).toBe("getDownloadLinks")
    expect(c?.args.documentType).toBe("emploi")
  })
})

describe("mots-clés agent professeur", () => {
  it("ajoute une absence", () => {
    const c = parseProfessorKeywordCommand("ajoute absence omar laasri")
    expect(c?.toolName).toBe("professor_create_absence")
    expect(String(c?.args.name)).toMatch(/omar/i)
  })

  it("note /20", () => {
    const c = parseProfessorKeywordCommand("note omar 15")
    expect(c?.toolName).toBe("professor_record_grade")
    expect(c?.args.value).toBe(15)
    expect(String(c?.args.name)).toMatch(/omar/i)
  })

  it("mes classes", () => {
    expect(parseProfessorKeywordCommand("mes classes")?.toolName).toBe("professor_list_own_classes")
  })

  it("emploi du temps", () => {
    expect(parseProfessorKeywordCommand("emploi du temps")?.toolName).toBe("professor_get_today_schedule")
  })

  it("notes aléatoires", () => {
    expect(parseProfessorKeywordCommand("ajouter les notes aleatoire")?.toolName).toBe(
      "professor_fill_random_grades",
    )
    expect(parseKeywordCommand("ajouter les notes aleatoire")?.toolName).toBe("fillRandomGrades")
  })
})

describe("parse class spec", () => {
  it("complète l’année si seul le niveau est dit", () => {
    const s = completeClassSpec(parseClassSpec("crée classe lycée"))
    expect(s.filiere).toBe("Lycée")
    expect(s.annee).toBe("Tronc commun Sciences")
  })
})

describe("entity dates / paiement", () => {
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
  it("expose 36 outils canoniques", () => {
    expect(ADMIN_AGENT_TOOL_NAMES).toHaveLength(36)
    expect(ADMIN_AGENT_TOOL_NAMES).toContain("enrollStudentSubject")
    expect(ADMIN_AGENT_TOOL_NAMES).toContain("createAbsence")
    expect(ADMIN_AGENT_TOOL_NAMES).toContain("generateClassSchedule")
  })

  it("écritures risk≥2 demandent confirmation", () => {
    expect(requiresConfirmation(2)).toBe(true)
    expect(requiresConfirmation(3)).toBe(true)
    expect(requiresConfirmation(4)).toBe(true)
    expect(requiresConfirmation(1)).toBe(false)
  })
})
