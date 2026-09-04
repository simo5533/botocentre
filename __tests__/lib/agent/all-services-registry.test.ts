/**
 * Vérifie que tous les services Agent IA sont enregistrés et routables (mots-clés).
 */
import { ensureAgentToolsRegistered } from "@/lib/agent/tools"
import { getTool, listToolsForRole } from "@/lib/agent/tool-registry"
import { ADMIN_AGENT_TOOL_NAMES } from "@/lib/agent/tools/admin-tool-registry"
import {
  parseKeywordCommand,
  parseParentKeywordCommand,
  parseProfessorKeywordCommand,
  parseStudentKeywordCommand,
} from "@/lib/agent/keyword-commands"

const ADMIN_READ_TOOLS = [
  "admin_get_dashboard_summary",
  "admin_list_students",
  "admin_list_registration_requests",
  "admin_get_unpaid_students",
  "admin_list_absences",
  "admin_get_calendar_events",
  "admin_get_massar_queue_summary",
] as const

const PROFESSOR_TOOLS = [
  "professor_get_today_schedule",
  "professor_list_own_classes",
  "professor_get_own_class_students",
  "professor_list_own_class_absences",
  "professor_create_absence",
  "professor_record_grade",
  "professor_fill_random_grades",
  "professor_get_download_links",
] as const

const STUDENT_TOOLS = [
  "student_get_profile",
  "student_get_grades",
  "student_get_absences",
  "student_get_schedule",
  "student_get_attestations",
  "student_create_attestation",
  "student_get_download_links",
  "student_get_payments",
  "student_explain_feature",
  "student_portal_overview",
  "student_list_sections",
] as const

const PARENT_TOOLS = [
  "parent_get_children",
  "parent_get_grades",
  "parent_get_absences",
  "parent_get_schedule",
  "parent_get_download_links",
  "parent_get_messages",
  "parent_get_transport",
  "parent_create_reclamation",
  "parent_explain_feature",
  "parent_portal_overview",
  "parent_list_sections",
] as const

type KeywordCase = { prompt: string; toolName: string }

const ADMIN_KEYWORD_CASES: KeywordCase[] = [
  { prompt: "liste eleves", toolName: "listStudents" },
  { prompt: "impayes", toolName: "listUnpaidStudents" },
  { prompt: "stats", toolName: "getAdminStatsSummary" },
  { prompt: "liste absences", toolName: "listAbsences" },
  { prompt: "liste classes", toolName: "listClasses" },
  { prompt: "liste inscriptions en attente", toolName: "listPendingEnrollments" },
  { prompt: "liste calendrier", toolName: "listCalendarEvents" },
  { prompt: "liste personnel", toolName: "listPersonnel" },
  { prompt: "ajoute Sara Benali sara@test.com", toolName: "createStudent" },
  { prompt: "supprime Omar Laasri", toolName: "deleteStudent" },
  { prompt: "montant omar laasri 2000 dh", toolName: "recordPayment" },
  { prompt: "ajoute absence omar laasri", toolName: "createAbsence" },
  { prompt: "crée classe 2ème collège", toolName: "createClass" },
  { prompt: "génère emploi du temps #25", toolName: "generateClassSchedule" },
  { prompt: "donne emploi temps 2eme annee college", toolName: "getDownloadLinks" },
]

/** Outils sans mot-clé dédié (routés par heuristique / LLM) — registre seulement. */
const ADMIN_TOOLS_LLM_ONLY = ["listAttestations", "justifyAbsence", "updateStudent", "getStudent"] as const

const PROFESSOR_KEYWORD_CASES: KeywordCase[] = [
  { prompt: "mes classes", toolName: "professor_list_own_classes" },
  { prompt: "emploi du temps", toolName: "professor_get_today_schedule" },
  { prompt: "ajoute absence omar laasri", toolName: "professor_create_absence" },
  { prompt: "note omar 15", toolName: "professor_record_grade" },
  { prompt: "ajouter les notes aleatoire", toolName: "professor_fill_random_grades" },
  { prompt: "mes eleves", toolName: "professor_get_own_class_students" },
  { prompt: "absences", toolName: "professor_list_own_class_absences" },
]

const STUDENT_KEYWORD_CASES: KeywordCase[] = [
  { prompt: "mes notes", toolName: "student_get_grades" },
  { prompt: "mes absences", toolName: "student_get_absences" },
  { prompt: "mon emploi du temps", toolName: "student_get_schedule" },
  { prompt: "génère une attestation", toolName: "student_create_attestation" },
  { prompt: "je veux un bulletin", toolName: "student_get_download_links" },
  { prompt: "mes paiements", toolName: "student_get_payments" },
  { prompt: "mon profil", toolName: "student_get_profile" },
]

const PARENT_KEYWORD_CASES: KeywordCase[] = [
  { prompt: "mes enfants", toolName: "parent_get_children" },
  { prompt: "notes de l'enfant", toolName: "parent_get_grades" },
  { prompt: "absences", toolName: "parent_get_absences" },
  { prompt: "emploi du temps", toolName: "parent_get_schedule" },
  { prompt: "transport", toolName: "parent_get_transport" },
  { prompt: "messages", toolName: "parent_get_messages" },
  { prompt: "télécharger bulletin", toolName: "parent_get_download_links" },
]

describe("Agent IA — registre complet des services", () => {
  beforeAll(() => {
    ensureAgentToolsRegistered()
  })

  it("enregistre tous les outils admin canoniques", () => {
    for (const name of ADMIN_AGENT_TOOL_NAMES) {
      expect(getTool(name)).toBeDefined()
      expect(getTool(name)?.inputSchema).toBeDefined()
    }
  })

  it("enregistre les lectures admin legacy", () => {
    for (const name of ADMIN_READ_TOOLS) {
      expect(getTool(name)?.allowedRoles).toContain("ADMIN")
    }
  })

  it("enregistre les outils professeur", () => {
    for (const name of PROFESSOR_TOOLS) {
      expect(getTool(name)?.allowedRoles).toContain("PROFESSOR")
    }
  })

  it("enregistre les outils élève", () => {
    for (const name of STUDENT_TOOLS) {
      expect(getTool(name)?.allowedRoles).toContain("STUDENT")
    }
  })

  it("enregistre les outils parent", () => {
    for (const name of PARENT_TOOLS) {
      expect(getTool(name)?.allowedRoles).toContain("PARENT")
    }
  })

  it("compte les outils par rôle", () => {
    expect(listToolsForRole("ADMIN").length).toBeGreaterThanOrEqual(ADMIN_AGENT_TOOL_NAMES.length)
    expect(listToolsForRole("PROFESSOR").length).toBe(PROFESSOR_TOOLS.length)
    expect(listToolsForRole("STUDENT").length).toBe(STUDENT_TOOLS.length)
    expect(listToolsForRole("PARENT").length).toBe(PARENT_TOOLS.length)
  })

  it("expose les outils admin sans mot-clé (LLM / heuristique)", () => {
    for (const name of ADMIN_TOOLS_LLM_ONLY) {
      expect(getTool(name)).toBeDefined()
    }
    expect(getTool("student_get_attestations")).toBeDefined()
  })
})

describe.each(ADMIN_KEYWORD_CASES)("Admin keyword: $prompt", ({ prompt, toolName }) => {
  it(`route vers ${toolName}`, () => {
    expect(parseKeywordCommand(prompt)?.toolName).toBe(toolName)
  })
})

describe.each(PROFESSOR_KEYWORD_CASES)("Prof keyword: $prompt", ({ prompt, toolName }) => {
  it(`route vers ${toolName}`, () => {
    expect(parseProfessorKeywordCommand(prompt)?.toolName).toBe(toolName)
  })
})

describe.each(STUDENT_KEYWORD_CASES)("Student keyword: $prompt", ({ prompt, toolName }) => {
  it(`route vers ${toolName}`, () => {
    expect(parseStudentKeywordCommand(prompt)?.toolName).toBe(toolName)
  })
})

describe.each(PARENT_KEYWORD_CASES)("Parent keyword: $prompt", ({ prompt, toolName }) => {
  it(`route vers ${toolName}`, () => {
    expect(parseParentKeywordCommand(prompt)?.toolName).toBe(toolName)
  })
})
