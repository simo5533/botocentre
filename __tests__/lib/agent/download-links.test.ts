import { detectDownloadDocumentKind, formatDownloadLinksForUser } from "@/lib/agent/download-links"

describe("download-links", () => {
  it("detects bulletin download intent", () => {
    expect(detectDownloadDocumentKind("télécharger mon bulletin")).toBe("bulletin")
    expect(detectDownloadDocumentKind("lien pdf attestation")).toBe("attestation")
    expect(detectDownloadDocumentKind("export emploi du temps")).toBe("emploi")
  })

  it("ignores navigation-only questions", () => {
    expect(detectDownloadDocumentKind("où voir mon bulletin")).toBeNull()
    expect(detectDownloadDocumentKind("comment consulter mes notes")).toBeNull()
  })

  it("formats markdown download links", () => {
    const msg = formatDownloadLinksForUser(
      [{ label: "Bulletin PDF", url: "/api/student/bulletin/pdf", available: true }],
      "Voici le lien :",
    )
    expect(msg).toContain("[Bulletin PDF](/api/student/bulletin/pdf)")
    expect(msg).toContain("Voici le lien")
  })
})
