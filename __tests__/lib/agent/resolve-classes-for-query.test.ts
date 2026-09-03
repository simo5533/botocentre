import { foldFr, parseClassSpec, completeClassSpec } from "@/lib/agent/parse-class-spec"
import { extractExplicitClassIdFromQuery, pickUniqueClassFromCandidates } from "@/lib/agent/resolve-classes-for-query"

describe("extractExplicitClassIdFromQuery", () => {
  it("extrait #25 sans le mot classe", () => {
    expect(extractExplicitClassIdFromQuery("génère emploi du temps #25 2ème année collège")).toBe(25)
  })

  it("extrait classe #25", () => {
    expect(extractExplicitClassIdFromQuery("génère emploi du temps classe #25")).toBe(25)
  })

  it("extrait #25 seul", () => {
    expect(extractExplicitClassIdFromQuery("#25")).toBe(25)
    expect(extractExplicitClassIdFromQuery("25")).toBe(25)
  })
})

describe("pickUniqueClassFromCandidates", () => {
  const sample = [
    { id: 25, name: "2ème année collège 2", annee: "2ème année collège", filiere: "Collège" },
    { id: 24, name: "2ème collège A", annee: "2ème année collège", filiere: "Collège" },
  ]

  it("choisit par id dans le message", () => {
    const picked = pickUniqueClassFromCandidates("génère emploi du temps #25", sample)
    expect(picked).toHaveLength(1)
    expect(picked[0]?.id).toBe(25)
  })

  it("choisit par nom unique (collège A)", () => {
    const picked = pickUniqueClassFromCandidates("génère emploi du temps 2ème collège A", sample)
    expect(picked).toHaveLength(1)
    expect(picked[0]?.id).toBe(24)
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
