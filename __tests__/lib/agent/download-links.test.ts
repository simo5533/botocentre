import { detectDownloadDocumentKind, formatDownloadLinksForUser } from "@/lib/agent/download-links"
import { toAbsoluteAppUrl } from "@/lib/app-base-url"

describe("download-links", () => {
  it("detects bulletin download intent", () => {
    expect(detectDownloadDocumentKind("télécharger mon bulletin")).toBe("bulletin")
    expect(detectDownloadDocumentKind("lien pdf attestation")).toBe("attestation")
    expect(detectDownloadDocumentKind("export emploi du temps")).toBe("emploi")
    expect(detectDownloadDocumentKind("télécharger archive promotion")).toBe("archive_pdf")
    expect(detectDownloadDocumentKind("lien reçu paiement")).toBe("payment_pdf")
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

  it("formats full absolute URLs for all downloadable items", () => {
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
    expect(msg).toContain("https://botoschool.ma/api/student/bulletin/pdf")
    expect(msg).toContain("https://botoschool.ma/api/attestations/3/download")
    expect(msg).toContain("https://botoschool.ma/dashboard")
    expect(msg).not.toContain("[Bulletin PDF](/api/")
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
})
