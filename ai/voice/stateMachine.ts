/**
 * Voice State Machine
 * 
 * Clean state machine for voice assistant lifecycle
 */

export type VoiceState =
  | "idle"
  | "listening"
  | "transcribing"
  | "thinking"
  | "speaking"
  | "error"
  | "offline"

export interface VoiceStateMachine {
  state: VoiceState
  canTransitionTo: (target: VoiceState) => boolean
  transition: (target: VoiceState) => boolean
  reset: () => void
}

const VALID_TRANSITIONS: Record<VoiceState, VoiceState[]> = {
  idle: ["listening", "speaking", "offline", "error"], // Allow idle -> speaking for auto-TTS
  listening: ["transcribing", "idle", "error", "offline"],
  transcribing: ["thinking", "idle", "error"],
  thinking: ["speaking", "idle", "error"],
  speaking: ["idle", "error"],
  error: ["idle", "listening"], // Allow retry from error
  offline: ["idle"],
}

export function createVoiceStateMachine(): VoiceStateMachine {
  let currentState: VoiceState = "idle"

  return {
    get state() {
      return currentState
    },

    canTransitionTo(target: VoiceState): boolean {
      return VALID_TRANSITIONS[currentState].includes(target)
    },

    transition(target: VoiceState): boolean {
      if (this.canTransitionTo(target)) {
        currentState = target
        return true
      }
      console.warn(`Invalid transition from ${currentState} to ${target}`)
      return false
    },

    reset() {
      currentState = "idle"
    },
  }
}

