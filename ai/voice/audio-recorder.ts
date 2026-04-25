/**
 * Audio Recorder Utilities
 * 
 * MediaRecorder + Web Audio API for waveform visualization
 */

export interface AudioRecorderOptions {
  onDataAvailable?: (blob: Blob) => void
  onAudioData?: (audioData: Float32Array) => void
  sampleRate?: number
}

export class AudioRecorder {
  private mediaRecorder: MediaRecorder | null = null
  private audioContext: AudioContext | null = null
  private analyser: AnalyserNode | null = null
  private source: MediaStreamAudioSourceNode | null = null
  private stream: MediaStream | null = null
  private animationFrame: number | null = null
  private onAudioDataCallback?: (audioData: Float32Array) => void

  async start(): Promise<MediaStream> {
    try {
      // Get user media
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      })

      this.stream = stream

      // Setup MediaRecorder
      const options: MediaRecorderOptions = {
        mimeType: MediaRecorder.isTypeSupported("audio/webm")
          ? "audio/webm"
          : MediaRecorder.isTypeSupported("audio/mp4")
          ? "audio/mp4"
          : "audio/ogg",
      }

      this.mediaRecorder = new MediaRecorder(stream, options)

      // Setup Web Audio API for waveform
      const AudioContext = window.AudioContext || (window as any).webkitAudioContext
      this.audioContext = new AudioContext()
      this.analyser = this.audioContext.createAnalyser()
      this.source = this.audioContext.createMediaStreamSource(stream)

      this.analyser.fftSize = 256
      this.analyser.smoothingTimeConstant = 0.8
      this.source.connect(this.analyser)

      // Start recording
      this.mediaRecorder.start()

      // Start audio data analysis
      this.startAudioAnalysis()

      return stream
    } catch (error) {
      throw new Error(
        error instanceof Error
          ? error.message
          : "Impossible d'accéder au microphone"
      )
    }
  }

  private startAudioAnalysis() {
    if (!this.analyser || !this.onAudioDataCallback) return

    const dataArray = new Float32Array(this.analyser.frequencyBinCount)

    const analyze = () => {
      if (!this.analyser) return

      this.analyser.getFloatFrequencyData(dataArray)
      this.onAudioDataCallback?.(dataArray)

      this.animationFrame = requestAnimationFrame(analyze)
    }

    analyze()
  }

  stop(): Promise<Blob> {
    return new Promise((resolve, reject) => {
      if (!this.mediaRecorder) {
        reject(new Error("Aucun enregistrement en cours"))
        return
      }

      const chunks: Blob[] = []

      this.mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunks.push(event.data)
        }
      }

      this.mediaRecorder.onstop = () => {
        const blob = new Blob(chunks, { type: this.mediaRecorder?.mimeType || "audio/webm" })
        this.cleanup()
        resolve(blob)
      }

      this.mediaRecorder.onerror = (error) => {
        this.cleanup()
        reject(error)
      }

      this.mediaRecorder.stop()
    })
  }

  setOnAudioData(callback: (audioData: Float32Array) => void) {
    this.onAudioDataCallback = callback
  }

  private cleanup() {
    if (this.animationFrame) {
      cancelAnimationFrame(this.animationFrame)
      this.animationFrame = null
    }

    if (this.stream) {
      this.stream.getTracks().forEach((track) => track.stop())
      this.stream = null
    }

    if (this.audioContext) {
      this.audioContext.close().catch(console.error)
      this.audioContext = null
    }

    this.analyser = null
    this.source = null
    this.mediaRecorder = null
  }

  getStream(): MediaStream | null {
    return this.stream
  }
}

