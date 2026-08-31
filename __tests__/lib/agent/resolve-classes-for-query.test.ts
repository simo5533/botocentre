import { foldFr, parseClassSpec, completeClassSpec } from "@/lib/agent/parse-class-spec"
import { extractExplicitClassIdFromQuery } from "@/lib/agent/resolve-classes-for-query"

describe("extractExplicitClassIdFromQuery", () => {
  it("extrait #25 sans le mot classe", () => {
    expect(extractExplicitClassIdFromQuery("génère emploi du temps #25 2ème année collège")).toBe(25)
  })

  it("extrait classe #25", () => {
    expect(extractExplicitClassIdFromQuery("génère emploi du temps classe #25")).toBe(25)
  })
})

describe("parseClassSpec for schedule download", () => {
  it("parses 2eme annee college", () => {
    const spec = completeClassSpec(
      parseClassSpec("telecharger emploi du temps de 2 eme annee college"),
    )
    expect(spec.filiere).toBe("Collège")
    expect(spec.annee).toBe("2ème année collège")
  })

  it("parses deuxieme annee colege (typos)", () => {
    const spec = completeClassSpec(parseClassSpec("donne emploi temps des classe de deuxieme anne colege"))
    expect(spec.filiere).toBe("Collège")
    expect(spec.annee).toBe("2ème année collège")
  })
})
