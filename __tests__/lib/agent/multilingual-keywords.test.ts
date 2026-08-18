import { detectDownloadDocumentKind } from "@/lib/agent/download-links"
import { detectLocale } from "@/lib/agent/language"
import { parseKeywordCommand, parseProfessorKeywordCommand, parseStudentKeywordCommand, parseParentKeywordCommand } from "@/lib/agent/keyword-commands"
import { completeClassSpec, parseClassSpec } from "@/lib/agent/parse-class-spec"

describe("multilingual agent keywords", () => {
  it("detects English schedule download", () => {
    expect(detectDownloadDocumentKind("download schedule for 2nd year middle school")).toBe("emploi")
    const cmd = parseKeywordCommand("show timetable second year college")
    expect(cmd?.toolName).toBe("getDownloadLinks")
    expect(cmd?.args.documentType).toBe("emploi")
  })

  it("detects Arabic schedule download", () => {
    expect(detectDownloadDocumentKind("تحميل جدول الحصص للسنة الثانية إعدادي")).toBe("emploi")
    const cmd = parseKeywordCommand("اعطني جدول استعمال الزمن للسنة الثانية إعدادي")
    expect(cmd?.toolName).toBe("getDownloadLinks")
  })

  it("parses Arabic class year", () => {
    const spec = completeClassSpec(parseClassSpec("السنة الثانية إعدادي"))
    expect(spec.filiere).toBe("Collège")
    expect(spec.annee).toBe("2ème année collège")
  })

  it("routes English list students", () => {
    expect(parseKeywordCommand("list students")?.toolName).toBe("listStudents")
    expect(parseKeywordCommand("show unpaid")?.toolName).toBe("listUnpaidStudents")
  })

  it("routes Arabic list classes", () => {
    expect(parseKeywordCommand("اعرض الأقسام")?.toolName).toBe("listClasses")
  })

  it("keeps professor personal schedule in English", () => {
    expect(detectDownloadDocumentKind("my schedule today")).toBeNull()
    expect(parseProfessorKeywordCommand("my schedule")?.toolName).toBe("professor_get_today_schedule")
  })

  it("routes student keywords to student tools", () => {
    expect(parseStudentKeywordCommand("mes notes")?.toolName).toBe("student_get_grades")
    expect(parseStudentKeywordCommand("je veux un bulletin")?.toolName).toBe("student_get_download_links")
    expect(parseStudentKeywordCommand("télécharger attestation")?.toolName).toBe("student_get_download_links")
    expect(parseStudentKeywordCommand("génère une attestation")?.toolName).toBe("student_create_attestation")
    expect(parseStudentKeywordCommand("mon emploi du temps")?.toolName).toBe("student_get_schedule")
    expect(parseStudentKeywordCommand("mes absences")?.toolName).toBe("student_get_absences")
  })

  it("routes parent keywords to parent tools", () => {
    expect(parseParentKeywordCommand("notes de l’enfant")?.toolName).toBe("parent_get_grades")
    expect(parseParentKeywordCommand("je veux un bulletin")?.toolName).toBe("parent_get_download_links")
    expect(parseParentKeywordCommand("télécharger bulletin")?.toolName).toBe("parent_get_download_links")
    expect(parseParentKeywordCommand("absences")?.toolName).toBe("parent_get_absences")
    expect(parseParentKeywordCommand("emploi du temps")?.toolName).toBe("parent_get_schedule")
    expect(parseParentKeywordCommand("transport")?.toolName).toBe("parent_get_transport")
    expect(parseParentKeywordCommand("réclamation")?.missing).toEqual(["subject", "message"])
  })

  it("detects locale from Arabic and English", () => {
    expect(detectLocale("اعرض قائمة التلاميذ")).toBe("ar")
    expect(detectLocale("list all students please")).toBe("en")
  })
})
