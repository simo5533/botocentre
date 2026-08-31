import { detectDownloadDocumentKind, formatDownloadLinksForUser } from "@/lib/agent/download-links"
import { parseKeywordCommand } from "@/lib/agent/keyword-commands"
import { toAbsoluteAppUrl, isDirectDownloadUrl } from "@/lib/app-base-url"

describe("download-links", () => {
  it("detects bulletin download intent", () => {
    expect(detectDownloadDocumentKind("télécharger mon bulletin")).toBe("bulletin")
    expect(detectDownloadDocumentKind("je veux un bulletin")).toBe("bulletin")
    expect(detectDownloadDocumentKind("donne-moi le bulletin")).toBe("bulletin")
    expect(detectDownloadDocumentKind("lien pdf attestation")).toBe("attestation")
    expect(detectDownloadDocumentKind("je veux une attestation")).toBe("attestation")
    expect(detectDownloadDocumentKind("export emploi du temps")).toBe("emploi")
    expect(detectDownloadDocumentKind("télécharger archive promotion")).toBe("archive_pdf")
    expect(detectDownloadDocumentKind("lien reçu paiement")).toBe("payment_pdf")
    expect(parseKeywordCommand("je veux un bulletin")?.toolName).toBe("getDownloadLinks")
    expect(parseKeywordCommand("je veux une attestation")?.toolName).toBe("getDownloadLinks")
    expect(parseKeywordCommand("je veux un bulletin")?.args.documentType).toBe("bulletin")
  })

  it("detects emploi without du and informal phrasing", () => {
    expect(detectDownloadDocumentKind("donne emploi temps des classes de 2eme annee college")).toBe("emploi")
    expect(detectDownloadDocumentKind("donne moi leur emploi du temps")).toBe("emploi")
    expect(detectDownloadDocumentKind("download class schedules")).toBe("emploi")
  })

  it("ignores navigation-only questions", () => {
    expect(detectDownloadDocumentKind("où voir mon bulletin")).toBeNull()
    expect(detectDownloadDocumentKind("comment consulter mes notes")).toBeNull()
  })

  it("does not treat 'pour' or 'vous' as navigation-only", () => {
    expect(detectDownloadDocumentKind("le bulletin s'il vous plait")).toBe("bulletin")
    expect(detectDownloadDocumentKind("je voudrais le bulletin")).toBe("bulletin")
  })

  it("formats clickable absolute PDF download links", () => {
    const msg = formatDownloadLinksForUser(
      [
        { label: "Bulletin PDF", url: "/api/student/bulletin/pdf", available: true, directFile: true },
        {
          label: "Attestation",
          url: "/api/attestations/3/download",
          available: true,
          directFile: true,
        },
        {
          label: "Emploi du temps",
          url: "/dashboard",
          available: true,
          note: "Consultation à l'écran",
        },
      ],
      "Voici le lien :",
      "https://botoschool.ma",
    )
    expect(msg).toContain("[Télécharger Bulletin PDF](https://botoschool.ma/api/student/bulletin/pdf)")
    expect(msg).toContain("[Télécharger Attestation](https://botoschool.ma/api/attestations/3/download)")
    expect(msg).toContain("[Emploi du temps](https://botoschool.ma/dashboard)")
    expect(msg).not.toContain("[Bulletin PDF](/api/")
    expect(msg).not.toContain("/admin/bulletin")
  })

  it("builds absolute URLs from path", () => {
    expect(toAbsoluteAppUrl("/api/student/bulletin/pdf", "https://botoschool.ma")).toBe(
      "https://botoschool.ma/api/student/bulletin/pdf",
    )
    expect(toAbsoluteAppUrl("/api/admin/payments/export-pdf", "https://botoschool.ma")).toBe(
      "https://botoschool.ma/api/admin/payments/export-pdf",
    )
    expect(toAbsoluteAppUrl("/api/admin/classes/3/schedule/export-pdf", "https://botoschool.ma")).toBe(
      "https://botoschool.ma/api/admin/classes/3/schedule/export-pdf",
    )
  })

  it("detects direct download URLs", () => {
    expect(isDirectDownloadUrl("/api/admin/classes/25/schedule/export-pdf")).toBe(true)
    expect(isDirectDownloadUrl("https://www.botoschool.app/api/admin/classes/25/schedule/export-pdf")).toBe(
      true,
    )
    expect(isDirectDownloadUrl("/admin/classes?classId=25")).toBe(false)
  })
})
