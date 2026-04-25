/**
 * TTS Unit Tests
 */

import { sanitizeForTTS, chunkTextForTTS } from "../tts"

describe("sanitizeForTTS", () => {
  it("removes markdown code blocks", () => {
    const input = "Hello ```code``` world"
    const result = sanitizeForTTS(input)
    expect(result).toBe("Hello  world")
  })

  it("removes inline code", () => {
    const input = "Use `console.log()` to debug"
    const result = sanitizeForTTS(input)
    expect(result).toBe("Use console.log() to debug")
  })

  it("removes bold/italic markdown", () => {
    const input = "This is **bold** and *italic*"
    const result = sanitizeForTTS(input)
    expect(result).toBe("This is bold and italic")
  })

  it("removes links", () => {
    const input = "Visit [Google](https://google.com)"
    const result = sanitizeForTTS(input)
    expect(result).toBe("Visit Google")
  })

  it("removes repeated consecutive phrases", () => {
    const input = "Hello world. Hello world. How are you?"
    const result = sanitizeForTTS(input)
    expect(result).toContain("Hello world")
    expect(result).toContain("How are you")
    // Should only appear once
    const matches = result.match(/Hello world/g)
    expect(matches?.length).toBeLessThanOrEqual(1)
  })

  it("collapses multiple spaces", () => {
    const input = "Hello    world"
    const result = sanitizeForTTS(input)
    expect(result).toBe("Hello world")
  })

  it("handles empty string", () => {
    expect(sanitizeForTTS("")).toBe("")
  })
})

describe("chunkTextForTTS", () => {
  it("splits by sentence boundaries", () => {
    const input = "First sentence. Second sentence! Third sentence?"
    const chunks = chunkTextForTTS(input)
    expect(chunks.length).toBeGreaterThan(1)
    expect(chunks[0]).toContain("First sentence")
    expect(chunks[1]).toContain("Second sentence")
  })

  it("respects max chunk length", () => {
    const longText = "A".repeat(500) + ". " + "B".repeat(500) + "."
    const chunks = chunkTextForTTS(longText, 200)
    chunks.forEach((chunk) => {
      expect(chunk.length).toBeLessThanOrEqual(250) // Some margin for sentence boundaries
    })
  })

  it("handles single sentence", () => {
    const input = "Hello world."
    const chunks = chunkTextForTTS(input)
    expect(chunks.length).toBe(1)
    expect(chunks[0]).toBe("Hello world.")
  })

  it("handles empty string", () => {
    const chunks = chunkTextForTTS("")
    expect(chunks.length).toBe(0)
  })

  it("preserves punctuation", () => {
    const input = "Hello! How are you? I'm fine."
    const chunks = chunkTextForTTS(input)
    const joined = chunks.join(" ")
    expect(joined).toContain("!")
    expect(joined).toContain("?")
    expect(joined).toContain(".")
  })
})

