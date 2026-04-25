/**
 * Waveform Ring Component
 * 
 * Animated waveform visualization around the orb using Web Audio API
 */

"use client"

import { memo, useEffect, useRef, useState } from "react"
import { motion } from "framer-motion"
import { cn } from "@/lib/utils"

export interface WaveformRingProps {
  isActive: boolean
  audioStream?: MediaStream | null
  className?: string
  barCount?: number
}

export const WaveformRing = memo(function WaveformRing({
  isActive,
  audioStream,
  className,
  barCount = 32,
}: WaveformRingProps) {
  const [audioData, setAudioData] = useState<number[]>([])
  const audioContextRef = useRef<AudioContext | null>(null)
  const analyserRef = useRef<AnalyserNode | null>(null)
  const animationFrameRef = useRef<number | null>(null)

  useEffect(() => {
    if (!isActive || !audioStream) {
      setAudioData(new Array(barCount).fill(0))
      return
    }

    // Initialize Web Audio API
    try {
      const AudioContext = window.AudioContext || (window as any).webkitAudioContext
      const audioContext = new AudioContext()
      const analyser = audioContext.createAnalyser()
      const source = audioContext.createMediaStreamSource(audioStream)

      analyser.fftSize = 256
      analyser.smoothingTimeConstant = 0.8
      source.connect(analyser)

      audioContextRef.current = audioContext
      analyserRef.current = analyser

      // Animation loop
      const dataArray = new Uint8Array(analyser.frequencyBinCount)

      const updateWaveform = () => {
        if (!analyserRef.current) return

        analyserRef.current.getByteFrequencyData(dataArray)

        // Downsample to barCount bars
        const step = Math.floor(dataArray.length / barCount)
        const bars: number[] = []

        for (let i = 0; i < barCount; i++) {
          const index = i * step
          const value = dataArray[index] || 0
          // Normalize to 0-1 range
          bars.push(value / 255)
        }

        setAudioData(bars)
        animationFrameRef.current = requestAnimationFrame(updateWaveform)
      }

      updateWaveform()
    } catch (error) {
      console.error("Waveform error:", error)
      // Fallback: animated bars without audio data
      const fallbackBars = new Array(barCount).fill(0).map(() => Math.random() * 0.5 + 0.3)
      setAudioData(fallbackBars)
    }

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current)
      }
      if (audioContextRef.current) {
        audioContextRef.current.close().catch(console.error)
      }
    }
  }, [isActive, audioStream, barCount])

  // Fallback animation if no audio stream
  useEffect(() => {
    if (!isActive || audioStream) return

    const interval = setInterval(() => {
      setAudioData(
        new Array(barCount).fill(0).map(() => Math.random() * 0.4 + 0.2)
      )
    }, 100)

    return () => clearInterval(interval)
  }, [isActive, audioStream, barCount])

  if (!isActive) {
    return null
  }

  const radius = 120
  const angleStep = (2 * Math.PI) / barCount

  return (
    <svg
      className={cn("absolute inset-0 w-full h-full", className)}
      viewBox="0 0 300 300"
    >
      <g transform="translate(150, 150)">
        {audioData.map((amplitude, index) => {
          const angle = index * angleStep - Math.PI / 2
          const barHeight = amplitude * 40 + 5
          const x1 = Math.cos(angle) * radius
          const y1 = Math.sin(angle) * radius
          const x2 = Math.cos(angle) * (radius + barHeight)
          const y2 = Math.sin(angle) * (radius + barHeight)

          return (
            <motion.line
              key={index}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke="url(#waveformGradient)"
              strokeWidth="3"
              strokeLinecap="round"
              animate={{
                opacity: [0.5, 1, 0.5],
              }}
              transition={{
                duration: 0.5,
                repeat: Infinity,
                delay: (index / barCount) * 0.5,
              }}
            />
          )
        })}
        <defs>
          <linearGradient id="waveformGradient" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#34D399" stopOpacity="0.6" />
            <stop offset="50%" stopColor="#10B981" stopOpacity="0.8" />
            <stop offset="100%" stopColor="#059669" stopOpacity="0.6" />
          </linearGradient>
        </defs>
      </g>
    </svg>
  )
})

