import { create } from 'zustand';
import type { NormalizedLandmark } from '@mediapipe/tasks-vision';
import { ScareGesture } from '@/lib/gestures';

interface HandState {
  // Array of hands, each hand has 21 landmarks
  landmarks: NormalizedLandmark[][] | null;
  // Which hand is which ("Left" or "Right")
  handedness: string[];
  // Is tracking active and detecting hands
  isTracking: boolean;
  // FPS for performance monitoring
  fps: number;
  // Number of hands currently detected
  handCount: number;
  // Currently detected gesture
  gesture: ScareGesture;
  // Current scare power (0-6 typically)
  scarePower: number;

  // Actions
  setLandmarks: (landmarks: NormalizedLandmark[][], handedness: string[]) => void;
  setTracking: (isTracking: boolean) => void;
  setFps: (fps: number) => void;
  setGesture: (gesture: ScareGesture, scarePower: number) => void;
  reset: () => void;
}

export const useHandStore = create<HandState>((set) => ({
  landmarks: null,
  handedness: [],
  isTracking: false,
  fps: 0,
  handCount: 0,
  gesture: ScareGesture.NONE,
  scarePower: 0,

  setLandmarks: (landmarks, handedness) =>
    set({
      landmarks,
      handedness,
      handCount: landmarks.length,
    }),

  setTracking: (isTracking) => set({ isTracking }),

  setFps: (fps) => set({ fps }),

  setGesture: (gesture, scarePower) => set({ gesture, scarePower }),

  reset: () =>
    set({
      landmarks: null,
      handedness: [],
      isTracking: false,
      fps: 0,
      handCount: 0,
      gesture: ScareGesture.NONE,
      scarePower: 0,
    }),
}));
