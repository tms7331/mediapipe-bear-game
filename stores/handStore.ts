import { create } from 'zustand';
import type { NormalizedLandmark } from '@mediapipe/tasks-vision';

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

  // Actions
  setLandmarks: (landmarks: NormalizedLandmark[][], handedness: string[]) => void;
  setTracking: (isTracking: boolean) => void;
  setFps: (fps: number) => void;
  reset: () => void;
}

export const useHandStore = create<HandState>((set) => ({
  landmarks: null,
  handedness: [],
  isTracking: false,
  fps: 0,
  handCount: 0,

  setLandmarks: (landmarks, handedness) =>
    set({
      landmarks,
      handedness,
      handCount: landmarks.length,
    }),

  setTracking: (isTracking) => set({ isTracking }),

  setFps: (fps) => set({ fps }),

  reset: () =>
    set({
      landmarks: null,
      handedness: [],
      isTracking: false,
      fps: 0,
      handCount: 0,
    }),
}));
