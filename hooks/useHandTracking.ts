'use client';

import { useRef, useState, useCallback, useEffect } from 'react';
import {
  FilesetResolver,
  HandLandmarker,
  type HandLandmarkerResult,
} from '@mediapipe/tasks-vision';
import { useHandStore } from '@/stores/handStore';

interface UseHandTrackingReturn {
  isLoading: boolean;
  error: string | null;
  startTracking: (video: HTMLVideoElement) => Promise<void>;
  stopTracking: () => void;
}

export function useHandTracking(): UseHandTrackingReturn {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handLandmarkerRef = useRef<HandLandmarker | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const lastTimestampRef = useRef<number>(0);
  const fpsTimestampsRef = useRef<number[]>([]);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const isRunningRef = useRef(false);

  // Store the loop function in a ref so it can reference itself
  const loopRef = useRef<() => void>(() => {});

  const { setLandmarks, setTracking, setFps } = useHandStore();

  // Initialize MediaPipe HandLandmarker
  const initializeHandLandmarker = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);

      // Load WASM files from CDN
      const vision = await FilesetResolver.forVisionTasks(
        'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm'
      );

      // Create HandLandmarker instance
      const handLandmarker = await HandLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath:
            'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task',
          delegate: 'GPU', // Use WebGL acceleration
        },
        runningMode: 'VIDEO',
        numHands: 2,
      });

      handLandmarkerRef.current = handLandmarker;
      setIsLoading(false);

      return handLandmarker;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to initialize hand tracking';
      setError(message);
      setIsLoading(false);
      console.error('HandLandmarker initialization error:', err);
      throw err;
    }
  }, []);

  // Calculate FPS
  const calculateFps = useCallback(() => {
    const now = performance.now();
    fpsTimestampsRef.current.push(now);

    // Keep only last second of timestamps
    const oneSecondAgo = now - 1000;
    fpsTimestampsRef.current = fpsTimestampsRef.current.filter(
      (t) => t > oneSecondAgo
    );

    return fpsTimestampsRef.current.length;
  }, []);

  // Update the loop function ref whenever dependencies change
  useEffect(() => {
    loopRef.current = () => {
      const video = videoRef.current;

      if (!isRunningRef.current || !handLandmarkerRef.current || !video || video.paused || video.ended) {
        return;
      }

      const timestamp = performance.now();

      // MediaPipe requires strictly increasing timestamps
      if (timestamp <= lastTimestampRef.current) {
        animationFrameRef.current = requestAnimationFrame(loopRef.current);
        return;
      }

      lastTimestampRef.current = timestamp;

      try {
        // Run detection
        const results: HandLandmarkerResult =
          handLandmarkerRef.current.detectForVideo(video, timestamp);

        // Update store with results
        if (results.landmarks && results.landmarks.length > 0) {
          const handednessLabels = results.handedness.map(
            (h) => h[0]?.categoryName || 'Unknown'
          );
          setLandmarks(results.landmarks, handednessLabels);
        } else {
          setLandmarks([], []);
        }

        // Update FPS
        const fps = calculateFps();
        setFps(fps);
      } catch (err) {
        console.error('Detection error:', err);
      }

      // Schedule next frame through the ref
      animationFrameRef.current = requestAnimationFrame(loopRef.current);
    };
  }, [setLandmarks, setFps, calculateFps]);

  // Start tracking
  const startTracking = useCallback(
    async (video: HTMLVideoElement) => {
      try {
        // Initialize if not already done
        if (!handLandmarkerRef.current) {
          await initializeHandLandmarker();
        }

        videoRef.current = video;
        isRunningRef.current = true;
        setTracking(true);
        lastTimestampRef.current = 0;
        fpsTimestampsRef.current = [];

        // Start detection loop through the ref
        loopRef.current();
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Failed to start tracking';
        setError(message);
      }
    },
    [initializeHandLandmarker, setTracking]
  );

  // Stop tracking
  const stopTracking = useCallback(() => {
    isRunningRef.current = false;
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }
    setTracking(false);
  }, [setTracking]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopTracking();
      if (handLandmarkerRef.current) {
        handLandmarkerRef.current.close();
        handLandmarkerRef.current = null;
      }
    };
  }, [stopTracking]);

  return {
    isLoading,
    error,
    startTracking,
    stopTracking,
  };
}
