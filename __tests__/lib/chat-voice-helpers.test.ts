import { stripMarkdownForSpeech } from "@/lib/chat-voice-helpers"

describe("stripMarkdownForSpeech", () => {
  it("does not read PDF URLs aloud", () => {
    const spoken = stripMarkdownForSpeech(
      "Voici le fichier : [Télécharger Bulletin PDF](https://botoschool.ma/api/student/bulletin/pdf)",
    )
    expect(spoken).toContain("lien PDF")
    expect(spoken).not.toContain("https://")
    expect(spoken).not.toContain("/api/")
  })
})
