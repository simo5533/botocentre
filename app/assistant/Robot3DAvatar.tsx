/**
 * Robot 3D Avatar Component - Production Ready
 *
 * 3D robot avatar with animations, lip-sync, and state-based gestures
 * Uses React Three Fiber + Drei for 3D rendering
 *
 * Features:
 * - Real-time lip-sync with audio analysis
 * - State-based animations (idle, listening, thinking, speaking, error)
 * - Fallback 3D robot if GLB model is missing
 * - Floor reflection and professional lighting
 * - 60fps performance optimized
 */

'use client'

import React, { Suspense, useRef, useEffect, useMemo } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { useGLTF, useAnimations, Html, ContactShadows } from '@react-three/drei'
import * as THREE from 'three'
import type { VoiceState } from '@/ai/voice/stateMachine'

interface Robot3DAvatarProps {
  state: VoiceState
  audioRef?: React.RefObject<HTMLAudioElement | null>
  ttsStatus?: 'idle' | 'speaking' | 'done'
  className?: string
}

// Enhanced Fallback Robot 3D (if GLB model is missing)
function FallbackRobot({ state }: { state: VoiceState }) {
  const bodyRef = useRef<THREE.Mesh>(null)
  const eyeLeftRef = useRef<THREE.Mesh>(null)
  const eyeRightRef = useRef<THREE.Mesh>(null)
  const glowRef = useRef<THREE.Mesh>(null)
  const blinkTimerRef = useRef(0)

  // Professional Green color scheme - Elegant & Luxurious
  const { primaryColor, accentColor, glowIntensity } = useMemo(() => {
    switch (state) {
      case 'idle':
        return {
          primaryColor: '#5bb450', // Primary green
          accentColor: '#72bf6a', // Light green
          glowIntensity: 0.4,
        }
      case 'listening':
        return {
          primaryColor: '#72bf6a', // Light green
          accentColor: '#8bca84', // Soft green
          glowIntensity: 0.7,
        }
      case 'thinking':
        return {
          primaryColor: '#46923c', // Medium-dark green
          accentColor: '#5bb450', // Primary green
          glowIntensity: 0.6,
        }
      case 'speaking':
        return {
          primaryColor: '#72bf6a', // Light green
          accentColor: '#8bca84', // Soft green
          glowIntensity: 0.8,
        }
      case 'error':
        return {
          primaryColor: '#ef4444',
          accentColor: '#f87171',
          glowIntensity: 0.5,
        }
      default:
        return {
          primaryColor: '#5bb450', // Primary green
          accentColor: '#72bf6a', // Light green
          glowIntensity: 0.4,
        }
    }
  }, [state])

  useFrame(({ clock }) => {
    if (!bodyRef.current) return

    const time = clock.elapsedTime

    // Breathing animation (idle)
    if (state === 'idle') {
      const scale = 1 + Math.sin(time * 0.5) * 0.02
      bodyRef.current.scale.setScalar(scale)
      if (glowRef.current) {
        glowRef.current.scale.setScalar(scale * 1.1)
      }
    }

    // Listening animation (pulsation + lean forward)
    if (state === 'listening') {
      const scale = 1 + Math.sin(time * 2) * 0.05
      bodyRef.current.scale.setScalar(scale)
      bodyRef.current.rotation.x = Math.sin(time * 0.3) * 0.1
      bodyRef.current.position.z = -0.2
      if (glowRef.current) {
        glowRef.current.scale.setScalar(scale * 1.15)
      }
    }

    // Thinking animation (rotation + glow pulse)
    if (state === 'thinking') {
      bodyRef.current.rotation.y = Math.sin(time * 0.5) * 0.1
      if (glowRef.current) {
        const pulseIntensity = glowIntensity * 0.5 + Math.sin(time * 2) * (glowIntensity * 0.3)
        ;(glowRef.current.material as THREE.MeshStandardMaterial).emissiveIntensity = pulseIntensity
      }
    }

    // Speaking animation (bounce + mouth simulation)
    if (state === 'speaking') {
      const bounce = Math.sin(time * 3) * 0.03
      bodyRef.current.position.y = bounce
      // Simulate mouth opening
      const mouthOpen = 0.8 + Math.sin(time * 5) * 0.2
      bodyRef.current.scale.y = mouthOpen
    }

    // Error animation (shake)
    if (state === 'error') {
      bodyRef.current.rotation.z = Math.sin(time * 5) * 0.05
      bodyRef.current.position.x = Math.sin(time * 5) * 0.02
    }

    // Blink eyes every 3-6 seconds
    blinkTimerRef.current += clock.getDelta()
    if (blinkTimerRef.current > 3 + Math.random() * 3) {
      blinkTimerRef.current = 0
      if (eyeLeftRef.current && eyeRightRef.current) {
        const blinkDuration = 0.15
        const blinkScale = 0.1
        eyeLeftRef.current.scale.y = blinkScale
        eyeRightRef.current.scale.y = blinkScale
        setTimeout(() => {
          if (eyeLeftRef.current && eyeRightRef.current) {
            eyeLeftRef.current.scale.y = 0.2
            eyeRightRef.current.scale.y = 0.2
          }
        }, blinkDuration * 1000)
      }
    }
  })

  return (
    <group>
      {/* Premium Glow effect - Multi-layer for luxury look */}
      <mesh ref={glowRef} position={[0, 0, 0]}>
        <sphereGeometry args={[1.15, 32, 32]} />
        <meshStandardMaterial
          color={accentColor}
          emissive={accentColor}
          emissiveIntensity={glowIntensity * 0.5}
          transparent
          opacity={0.4}
        />
      </mesh>
      {/* Outer glow ring */}
      <mesh position={[0, 0, 0]}>
        <sphereGeometry args={[1.25, 32, 32]} />
        <meshStandardMaterial
          color={primaryColor}
          emissive={primaryColor}
          emissiveIntensity={glowIntensity * 0.3}
          transparent
          opacity={0.2}
        />
      </mesh>

      {/* Premium Body - High metalness for luxury look */}
      <mesh ref={bodyRef} position={[0, 0, 0]} castShadow>
        <sphereGeometry args={[1, 32, 32]} />
        <meshStandardMaterial
          color={primaryColor}
          emissive={accentColor}
          emissiveIntensity={0.3}
          metalness={0.9}
          roughness={0.1}
          envMapIntensity={1.5}
        />
      </mesh>

      {/* Premium Eyes - Brighter with blue glow */}
      <mesh ref={eyeLeftRef} position={[-0.3, 0.2, 0.8]} castShadow>
        <sphereGeometry args={[0.15, 16, 16]} />
        <meshStandardMaterial
          color="#ffffff"
          emissive={accentColor}
          emissiveIntensity={0.8}
          metalness={0.5}
          roughness={0.2}
        />
      </mesh>
      <mesh ref={eyeRightRef} position={[0.3, 0.2, 0.8]} castShadow>
        <sphereGeometry args={[0.15, 16, 16]} />
        <meshStandardMaterial
          color="#ffffff"
          emissive={accentColor}
          emissiveIntensity={0.8}
          metalness={0.5}
          roughness={0.2}
        />
      </mesh>

      {/* Simple mouth (for speaking state) */}
      {state === 'speaking' && (
        <mesh position={[0, -0.2, 0.8]} scale={[1, 0.5, 1]}>
          <circleGeometry args={[0.2, 16]} />
          <meshStandardMaterial color="#000000" />
        </mesh>
      )}
    </group>
  )
}

// Audio analyzer for lip-sync
function useAudioAnalyzer(audioRef?: React.RefObject<HTMLAudioElement | null>, enabled = false) {
  const analyserRef = useRef<AnalyserNode | null>(null)
  const audioContextRef = useRef<AudioContext | null>(null)
  const dataArrayRef = useRef<Uint8Array | null>(null)

  useEffect(() => {
    if (!enabled || !audioRef?.current) {
      // Cleanup when disabled
      if (audioContextRef.current) {
        audioContextRef.current.close().catch(() => {})
        audioContextRef.current = null
      }
      analyserRef.current = null
      dataArrayRef.current = null
      return
    }

    const audio = audioRef.current
    if (!audio.src) return

    try {
      // Create AudioContext and connect to audio element
      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)()
      const analyser = audioContext.createAnalyser()
      analyser.fftSize = 256
      analyser.smoothingTimeConstant = 0.8

      const source = audioContext.createMediaElementSource(audio)
      source.connect(analyser)
      analyser.connect(audioContext.destination)

      analyserRef.current = analyser
      audioContextRef.current = audioContext
      dataArrayRef.current = new Uint8Array(analyser.frequencyBinCount)
    } catch (error) {
      // Audio context creation failed (e.g., autoplay blocked)
      console.warn('[Robot3D] Audio analyzer setup failed:', error)
    }

    return () => {
      try {
        if (audioContextRef.current) {
          audioContextRef.current.close().catch(() => {})
        }
      } catch (e) {
        // Ignore cleanup errors
      }
    }
  }, [enabled, audioRef])

  return { analyserRef, dataArrayRef }
}

// Main robot model component (loads GLB)
function RobotModel({
  state,
  audioRef,
  ttsStatus,
}: {
  state: VoiceState
  audioRef?: React.RefObject<HTMLAudioElement | null>
  ttsStatus?: 'idle' | 'speaking' | 'done'
}) {
  const groupRef = useRef<THREE.Group>(null)

  // Load GLB model - useGLTF will throw if 404, caught by ErrorBoundary
  const gltf = useGLTF('/models/robot.glb')
  const { scene, animations } = gltf
  const { actions } = useAnimations(animations, scene)

  // Find mouth/jaw mesh for lip-sync fallback
  const mouthMeshRef = useRef<THREE.Mesh | null>(null)
  const jawBoneRef = useRef<THREE.Bone | null>(null)

  // Find morph targets/blendshapes for visemes
  const morphTargetsRef = useRef<{
    mesh: THREE.SkinnedMesh | THREE.Mesh
    targets: { [key: string]: number }
  } | null>(null)

  // Audio analyzer for lip-sync
  const isSpeaking = ttsStatus === 'speaking'
  const { analyserRef, dataArrayRef } = useAudioAnalyzer(audioRef, isSpeaking)
  const previousAmplitudeRef = useRef(0) // For smoothing lip-sync

  // Find mouth/jaw in the model
  useEffect(() => {
    if (!scene) return

    scene.traverse((child: THREE.Object3D) => {
      if (child instanceof THREE.Mesh || child instanceof THREE.SkinnedMesh) {
        // Look for mouth mesh
        if (
          child.name.toLowerCase().includes('mouth') ||
          child.name.toLowerCase().includes('jaw')
        ) {
          mouthMeshRef.current = child as THREE.Mesh
        }

        // Look for morph targets (visemes)
        if (child.morphTargetDictionary && child.morphTargetInfluences) {
          const targets: { [key: string]: number } = {}
          const dict = child.morphTargetDictionary as { [key: string]: number }

          // Common viseme names (ARKit, etc.)
          const visemeNames = [
            'AA',
            'EE',
            'IH',
            'OH',
            'OU',
            'M',
            'P',
            'B',
            'F',
            'V',
            'TH',
            'D',
            'T',
            'K',
            'G',
            'N',
            'L',
            'S',
            'Z',
            'SH',
            'CH',
            'J',
            'Y',
            'W',
            'R',
          ]

          visemeNames.forEach(name => {
            const key = Object.keys(dict).find(k => k.toLowerCase().includes(name.toLowerCase()))
            if (key) {
              targets[key] = dict[key]
            }
          })

          if (Object.keys(targets).length > 0) {
            morphTargetsRef.current = {
              mesh: child as THREE.SkinnedMesh | THREE.Mesh,
              targets,
            }
          }
        }
      }

      // Look for jaw bone
      if (child instanceof THREE.Bone && child.name.toLowerCase().includes('jaw')) {
        jawBoneRef.current = child
      }
    })
  }, [scene])

  // Play animations based on state
  useEffect(() => {
    if (!actions) return

    // Stop all animations first
    Object.values(actions).forEach((action: any) => {
      if (action) {
        action.stop()
        action.reset()
      }
    })

    // Play state-specific animation
    const stateToAnimation: Record<VoiceState, string[]> = {
      idle: ['idle', 'Idle', 'IDLE', 'breathing', 'Breathing'],
      listening: ['listening', 'Listening', 'LISTENING', 'lean_in', 'LeanIn'],
      thinking: ['thinking', 'Thinking', 'THINKING', 'look_around', 'LookAround'],
      speaking: ['speaking', 'Speaking', 'SPEAKING', 'talk', 'Talk'],
      error: ['error', 'Error', 'ERROR', 'sad', 'Sad'],
      transcribing: ['thinking', 'Thinking', 'THINKING'],
      offline: ['idle', 'Idle', 'IDLE'],
    }

    const possibleNames = stateToAnimation[state] || ['idle']
    let foundAction = null

    for (const name of possibleNames) {
      if (actions[name]) {
        foundAction = actions[name]
        break
      }
    }

    if (foundAction) {
      foundAction.reset().fadeIn(0.3).play()
      if (state === 'idle' || state === 'listening') {
        foundAction.setLoop(THREE.LoopRepeat, Infinity)
      }
    }
  }, [state, actions])

  // Lip-sync animation (real-time audio analysis)
  useFrame(() => {
    if (!isSpeaking || !analyserRef.current || !dataArrayRef.current) {
      // Reset mouth/jaw when not speaking
      if (mouthMeshRef.current) {
        mouthMeshRef.current.scale.y = 1
      }
      if (jawBoneRef.current) {
        jawBoneRef.current.rotation.x = 0
      }
      if (morphTargetsRef.current) {
        morphTargetsRef.current.mesh.morphTargetInfluences?.forEach((_: number, i: number) => {
          if (morphTargetsRef.current?.mesh.morphTargetInfluences) {
            morphTargetsRef.current.mesh.morphTargetInfluences[i] = 0
          }
        })
      }
      previousAmplitudeRef.current = 0
      return
    }

    // Analyze audio
    if (!analyserRef.current || !dataArrayRef.current) return

    try {
      // Create a new Uint8Array from the buffer to avoid type issues
      const buffer = dataArrayRef.current.buffer
      const dataArray =
        buffer instanceof ArrayBuffer
          ? new Uint8Array(buffer, dataArrayRef.current.byteOffset, dataArrayRef.current.byteLength)
          : new Uint8Array(dataArrayRef.current)

      analyserRef.current.getByteFrequencyData(dataArray)

      // Use higher frequency bands (speech is typically 300-3400 Hz)
      // Focus on mid-range frequencies for better lip-sync
      const midStart = Math.floor(dataArray.length * 0.1) // Skip very low frequencies
      const midEnd = Math.floor(dataArray.length * 0.6) // Focus on mid-range
      const speechData = dataArray.slice(midStart, midEnd)
      const average = speechData.reduce((a, b) => a + b, 0) / speechData.length
      const normalized = Math.min(average / 128, 1) // Normalize to 0-1

      // Apply smoothing for more natural lip movement
      const smoothed = normalized * 0.7 + previousAmplitudeRef.current * 0.3
      previousAmplitudeRef.current = smoothed

      // Apply lip-sync
      if (morphTargetsRef.current && morphTargetsRef.current.mesh.morphTargetInfluences) {
        // Use morph targets (visemes) - simple mapping based on amplitude
        const influences = morphTargetsRef.current.mesh.morphTargetInfluences
        const targetKeys = Object.keys(morphTargetsRef.current.targets)

        if (targetKeys.length > 0) {
          // Map amplitude to viseme (simplified)
          const visemeIndex = Math.floor(normalized * targetKeys.length)
          const targetIndex = morphTargetsRef.current.targets[targetKeys[visemeIndex]]

          if (targetIndex !== undefined && influences[targetIndex] !== undefined) {
            // Reset all
            influences.forEach((_: number, i: number) => {
              influences[i] = 0
            })
            // Set active viseme with smoothed amplitude
            influences[targetIndex] = smoothed * 0.8
          }
        }
      } else if (mouthMeshRef.current) {
        // Fallback: scale mouth mesh with smoothed amplitude
        mouthMeshRef.current.scale.y = 1 + smoothed * 0.5
      } else if (jawBoneRef.current) {
        // Fallback: rotate jaw bone with smoothed amplitude
        jawBoneRef.current.rotation.x = smoothed * 0.3
      }
    } catch (e) {
      // Ignore audio analysis errors
    }
  })

  // State-based transformations (if no animations in GLB)
  useFrame(({ clock }) => {
    if (!groupRef.current) return

    // Float animation (all states)
    const floatY = Math.sin(clock.elapsedTime * 0.5) * 0.05
    groupRef.current.position.y = floatY

    // State-specific movements (only if no animations are playing)
    const hasActiveAnimation = Object.values(actions).some((action: any) => action?.isRunning())

    if (!hasActiveAnimation) {
      switch (state) {
        case 'listening':
          // Lean in slightly
          groupRef.current.rotation.x = Math.sin(clock.elapsedTime * 0.3) * 0.05
          groupRef.current.position.z = -0.1
          break
        case 'thinking':
          // Look around
          groupRef.current.rotation.y = Math.sin(clock.elapsedTime * 0.2) * 0.2
          groupRef.current.rotation.x = Math.cos(clock.elapsedTime * 0.15) * 0.1
          break
        case 'speaking':
          // Slight bounce
          groupRef.current.position.y = floatY + Math.sin(clock.elapsedTime * 2) * 0.02
          break
        case 'error':
          // Shake
          groupRef.current.rotation.z = Math.sin(clock.elapsedTime * 5) * 0.05
          groupRef.current.position.x = Math.sin(clock.elapsedTime * 5) * 0.02
          break
        default:
          // Idle: gentle float only
          groupRef.current.rotation.x = 0
          groupRef.current.rotation.y = 0
          groupRef.current.rotation.z = 0
          groupRef.current.position.z = 0
          groupRef.current.position.x = 0
      }
    }
  })

  return (
    <group ref={groupRef}>
      <primitive object={scene} />
    </group>
  )
}

// Premium floor plane with blue reflection
function Floor() {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.5, 0]} receiveShadow>
      <planeGeometry args={[10, 10]} />
      <meshStandardMaterial
        color="#0f172a"
        metalness={0.3}
        roughness={0.4}
        transparent
        opacity={0.5}
        emissive="#5bb450"
        emissiveIntensity={0.05}
      />
    </mesh>
  )
}

// Loading fallback
function LoadingFallback() {
  return (
    <Html center>
      <div className="text-sm text-white opacity-50">Chargement du robot...</div>
    </Html>
  )
}

// Main component
export function Robot3DAvatar({
  state,
  audioRef,
  ttsStatus = 'idle',
  className,
}: Robot3DAvatarProps) {
  // Start with error state (pessimistic) - will be cleared if model exists
  const [hasError, setHasError] = React.useState(true)
  const [modelChecked, setModelChecked] = React.useState(false)

  // Check if model exists on mount (non-blocking) - MUST run first
  React.useEffect(() => {
    if (modelChecked) return

    // Immediately check if model exists
    fetch('/models/robot.glb', { method: 'HEAD' })
      .then(response => {
        if (response.ok) {
          // Model exists - clear error state
          setHasError(false)
          if (process.env.NODE_ENV === 'development') {
            console.log('🤖 [Robot3D] Model found at /public/models/robot.glb')
          }
        } else {
          // 404 - model doesn't exist
          throw new Error('Model not found')
        }
        setModelChecked(true)
      })
      .catch(() => {
        // 404 or network error - model doesn't exist
        setHasError(true)
        setModelChecked(true)
        if (process.env.NODE_ENV === 'development') {
          console.log(
            '🤖 [Robot3D] Model missing – place your file in /public/models/robot.glb\n' +
              '   Using fallback 3D robot (sphere + eyes)'
          )
        }
      })
  }, [modelChecked])

  return (
    <div className={className} style={{ width: '100%', height: '100%', position: 'relative' }}>
      <Canvas
        gl={{ antialias: true, alpha: true }}
        dpr={[1, 2]} // Limit pixel ratio for performance
        camera={{ position: [0, 0, 5], fov: 50 }}
        onCreated={({ gl }) => {
          // Optimize renderer
          gl.setPixelRatio(Math.min(window.devicePixelRatio, 2))
          gl.shadowMap.enabled = true
          gl.shadowMap.type = THREE.PCFSoftShadowMap
        }}
      >
        <Suspense fallback={<LoadingFallback />}>
          {/* Premium luxury lighting setup - Emerald accents */}
          <ambientLight intensity={0.5} color="#f8fafc" />
          <directionalLight
            position={[5, 5, 5]}
            intensity={1.5}
            color="#ffffff"
            castShadow
            shadow-mapSize-width={2048}
            shadow-mapSize-height={2048}
            shadow-camera-far={10}
            shadow-bias={-0.0001}
          />
          <directionalLight position={[-5, 3, -5]} intensity={0.4} color="#72bf6a" />
          <pointLight position={[0, 3, 3]} intensity={0.6} color="#5bb450" distance={8} decay={2} />
          <spotLight
            position={[0, 5, 0]}
            angle={0.4}
            penumbra={0.6}
            intensity={0.8}
            color="#8bca84"
            castShadow
            distance={10}
            decay={2}
          />

          {/* Premium environment - Disabled to avoid HDR file dependency */}
          {/* <Environment preset="night" /> */}

          {/* Floor with soft reflection */}
          <Floor />
          <ContactShadows position={[0, -1.4, 0]} opacity={0.3} scale={5} blur={2.5} far={2} />

          {/* Robot model or fallback */}
          {hasError || !modelChecked ? (
            <FallbackRobot state={state} />
          ) : (
            <>
              <ErrorListener onError={() => setHasError(true)} />
              <ErrorBoundary onError={() => setHasError(true)}>
                <Suspense fallback={<LoadingFallback />}>
                  <RobotModel state={state} audioRef={audioRef} ttsStatus={ttsStatus} />
                </Suspense>
              </ErrorBoundary>
            </>
          )}
        </Suspense>
      </Canvas>
    </div>
  )
}

// Error listener for window-level errors (catches fetch/network errors)
function ErrorListener({ onError }: { onError: () => void }) {
  useEffect(() => {
    const handleError = (event: ErrorEvent) => {
      const isModelError =
        event.message?.includes('robot.glb') ||
        event.message?.includes('404') ||
        event.message?.includes('Not Found') ||
        event.message?.includes('Could not load') ||
        event.filename?.includes('robot.glb')

      if (isModelError) {
        onError()
      }
    }

    const handleUnhandledRejection = (event: PromiseRejectionEvent) => {
      const reason = event.reason
      const message = reason?.message || String(reason || '')
      const isModelError =
        message.includes('robot.glb') ||
        message.includes('404') ||
        message.includes('Not Found') ||
        message.includes('Could not load')

      if (isModelError) {
        event.preventDefault()
        onError()
      }
    }

    window.addEventListener('error', handleError)
    window.addEventListener('unhandledrejection', handleUnhandledRejection)

    return () => {
      window.removeEventListener('error', handleError)
      window.removeEventListener('unhandledrejection', handleUnhandledRejection)
    }
  }, [onError])
  return null
}

// Error boundary for GLB loading (catches React errors)
class ErrorBoundaryClass extends React.Component<
  { children: React.ReactNode; onError: () => void },
  { hasError: boolean }
> {
  constructor(props: { children: React.ReactNode; onError: () => void }) {
    super(props)
    this.state = { hasError: false }
  }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    const is404 =
      error.message?.includes('404') ||
      error.message?.includes('Not Found') ||
      error.message?.includes('robot.glb') ||
      error.message?.includes('Could not load') ||
      error.stack?.includes('robot.glb')

    if (is404) {
      this.props.onError()
      return
    }

    if (process.env.NODE_ENV === 'development') {
      console.warn('[Robot3D] Model loading error (fallback will be used):', {
        message: error.message,
        stack: error.stack,
        componentStack: errorInfo.componentStack,
      })
    }
    this.props.onError()
  }

  render() {
    if (this.state.hasError) {
      return null
    }
    return this.props.children
  }
}

// Wrapper component for ErrorBoundary
function ErrorBoundary({ children, onError }: { children: React.ReactNode; onError: () => void }) {
  return <ErrorBoundaryClass onError={onError}>{children}</ErrorBoundaryClass>
}
