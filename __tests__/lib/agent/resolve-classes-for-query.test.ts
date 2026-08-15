import { foldFr, parseClassSpec, completeClassSpec } from "@/lib/agent/parse-class-spec"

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
