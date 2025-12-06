'use client';

import { useEffect, useRef, useCallback } from 'react';
import { useHandStore } from '@/stores/handStore';
import {
  classifyGesture,
  calculateScarePower,
  ScareGesture,
  type FrameHistory,
} from '@/lib/gestures';

const HISTORY_LENGTH = 20; // Number of frames to keep in history
const GESTURE_DEBOUNCE_MS = 150; // Minimum time between gesture changes

export function useGestureDetection() {
  const historyRef = useRef<FrameHistory[]>([]);
  const lastGestureRef = useRef<ScareGesture>(ScareGesture.NONE);
  const lastGestureTimeRef = useRef<number>(0);

  const landmarks = useHandStore((state) => state.landmarks);
  const handCount = useHandStore((state) => state.handCount);
  const setGesture = useHandStore((state) => state.setGesture);

  // Process landmarks and detect gestures
  const processFrame = useCallback(() => {
    const currentLandmarks = landmarks || [];
    const now = performance.now();

    // Add current frame to history
    historyRef.current.push({
      landmarks: currentLandmarks,
      timestamp: now,
    });

    // Trim history to max length
    if (historyRef.current.length > HISTORY_LENGTH) {
      historyRef.current = historyRef.current.slice(-HISTORY_LENGTH);
    }

    // Classify gesture
    const detectedGesture = classifyGesture(currentLandmarks, historyRef.current);

    // Debounce gesture changes to prevent flickering
    const timeSinceLastChange = now - lastGestureTimeRef.current;
    const shouldUpdateGesture =
      detectedGesture !== lastGestureRef.current &&
      timeSinceLastChange > GESTURE_DEBOUNCE_MS;

    // Always update if gesture is stronger, or if debounce period passed
    const currentPower = calculateScarePower(lastGestureRef.current, handCount);
    const newPower = calculateScarePower(detectedGesture, handCount);

    if (shouldUpdateGesture || newPower > currentPower) {
      lastGestureRef.current = detectedGesture;
      lastGestureTimeRef.current = now;
    }

    // Calculate final scare power with current hand count
    const scarePower = calculateScarePower(lastGestureRef.current, handCount);

    // Update store
    setGesture(lastGestureRef.current, scarePower);
  }, [landmarks, handCount, setGesture]);

  // Run gesture detection whenever landmarks change
  useEffect(() => {
    processFrame();
  }, [processFrame]);

  // Clear history on unmount
  useEffect(() => {
    return () => {
      historyRef.current = [];
    };
  }, []);
}
