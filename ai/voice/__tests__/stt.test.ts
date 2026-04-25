/**
 * STT Unit Tests
 */

// Mock Web Speech API
const mockRecognition = {
  lang: "",
  continuous: false,
  interimResults: false,
  onstart: null as (() => void) | null,
  onresult: null as ((event: any) => void) | null,
  onerror: null as ((event: any) => void) | null,
  onend: null as (() => void) | null,
  start: jest.fn(),
  stop: jest.fn(),
}

beforeEach(() => {
  // Reset mocks
  mockRecognition.start.mockClear()
  mockRecognition.stop.mockClear()
  mockRecognition.onstart = null
  mockRecognition.onresult = null
  mockRecognition.onerror = null
  mockRecognition.onend = null

  // Setup global mock
  ;(global as any).window = {
    SpeechRecognition: jest.fn(() => mockRecognition),
    webkitSpeechRecognition: jest.fn(() => mockRecognition),
  }
})

describe("listenOnce", () => {
  it("resolves with final transcript when speech detected", async () => {
    const { listenOnce } = require("../stt")

    const promise = listenOnce("fr-FR")

    // Simulate recognition start
    setTimeout(() => {
      if (mockRecognition.onstart) mockRecognition.onstart()
    }, 10)

    // Simulate result
    setTimeout(() => {
      if (mockRecognition.onresult) {
        mockRecognition.onresult({
          resultIndex: 0,
          results: [
            {
              0: { transcript: "Hello world" },
              isFinal: true,
            },
          ],
        })
      }
    }, 50)

    // Simulate end
    setTimeout(() => {
      if (mockRecognition.onend) mockRecognition.onend()
    }, 100)

    const transcript = await promise
    expect(transcript).toBe("Hello world")
    expect(mockRecognition.start).toHaveBeenCalled()
  })

  it("rejects with no-speech when transcript is empty", async () => {
    const { listenOnce } = require("../stt")

    const promise = listenOnce("fr-FR")

    setTimeout(() => {
      if (mockRecognition.onstart) mockRecognition.onstart()
    }, 10)

    setTimeout(() => {
      if (mockRecognition.onend) mockRecognition.onend()
    }, 100)

    await expect(promise).rejects.toThrow("no-speech")
  })

  it("stops on silence timeout", async () => {
    const { listenOnce } = require("../stt")
    jest.useFakeTimers()

    const promise = listenOnce("fr-FR")

    // Start recognition
    setTimeout(() => {
      if (mockRecognition.onstart) mockRecognition.onstart()
    }, 10)

    // Simulate one result
    setTimeout(() => {
      if (mockRecognition.onresult) {
        mockRecognition.onresult({
          resultIndex: 0,
          results: [
            {
              0: { transcript: "Hello" },
              isFinal: false,
            },
          ],
        })
      }
    }, 50)

    // Fast-forward past silence timeout (1200ms)
    jest.advanceTimersByTime(1300)

    // Should have stopped
    expect(mockRecognition.stop).toHaveBeenCalled()

    jest.useRealTimers()
  })

  it("stops on max duration", async () => {
    const { listenOnce } = require("../stt")
    jest.useFakeTimers()

    const promise = listenOnce("fr-FR")

    setTimeout(() => {
      if (mockRecognition.onstart) mockRecognition.onstart()
    }, 10)

    // Fast-forward past max duration (12s)
    jest.advanceTimersByTime(12001)

    // Should have stopped
    expect(mockRecognition.stop).toHaveBeenCalled()

    jest.useRealTimers()
  })

  it("handles error events", async () => {
    const { listenOnce } = require("../stt")

    const promise = listenOnce("fr-FR")

    setTimeout(() => {
      if (mockRecognition.onstart) mockRecognition.onstart()
    }, 10)

    setTimeout(() => {
      if (mockRecognition.onerror) {
        mockRecognition.onerror({ error: "not-allowed" })
      }
    }, 50)

    await expect(promise).rejects.toThrow("Accès au microphone refusé")
  })
})

