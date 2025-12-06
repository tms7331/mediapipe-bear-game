'use client';

import { useState, useCallback } from 'react';
import { useWebcam } from '@/hooks/useWebcam';
import { useHandTracking } from '@/hooks/useHandTracking';
import { useHandStore } from '@/stores/handStore';
import { WebcamFeed } from '@/components/dom/WebcamFeed';

export default function Home() {
  const [hasStarted, setHasStarted] = useState(false);

  const { videoRef, isReady: isCameraReady, error: cameraError, startCamera } = useWebcam();
  const { isLoading: isTrackingLoading, error: trackingError, startTracking } = useHandTracking();

  const fps = useHandStore((state) => state.fps);
  const handCount = useHandStore((state) => state.handCount);
  const isTracking = useHandStore((state) => state.isTracking);

  const handleStart = useCallback(async () => {
    setHasStarted(true);
    await startCamera();
  }, [startCamera]);

  // Start tracking once camera is ready
  const handleCameraReady = useCallback(async () => {
    if (videoRef.current && isCameraReady) {
      await startTracking(videoRef.current);
    }
  }, [videoRef, isCameraReady, startTracking]);

  // Effect to start tracking when camera becomes ready
  if (isCameraReady && !isTracking && !isTrackingLoading && hasStarted) {
    handleCameraReady();
  }

  const error = cameraError || trackingError;

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gray-900 text-white p-8">
      <h1 className="text-3xl font-bold mb-2">Hand Tracking Test</h1>
      <p className="text-gray-400 mb-8">Phase 1: MediaPipe Hand Landmark Detection</p>

      {!hasStarted ? (
        <button
          onClick={handleStart}
          className="px-8 py-4 bg-green-600 hover:bg-green-700 rounded-lg text-xl font-semibold transition-colors"
        >
          Start Camera
        </button>
      ) : (
        <div className="flex flex-col items-center gap-4 w-full max-w-2xl">
          {/* Webcam Feed */}
          <div className="relative w-full aspect-video bg-black rounded-lg overflow-hidden border-2 border-gray-700">
            <WebcamFeed videoRef={videoRef} showLandmarks={true} />

            {/* Loading overlay */}
            {(!isCameraReady || isTrackingLoading) && (
              <div className="absolute inset-0 flex items-center justify-center bg-black/80">
                <div className="text-center">
                  <div className="w-12 h-12 border-4 border-green-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
                  <p className="text-gray-300">
                    {!isCameraReady ? 'Starting camera...' : 'Loading hand tracking model...'}
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Debug Info */}
          <div className="flex gap-8 text-lg">
            <div className="flex items-center gap-2">
              <span className="text-gray-400">FPS:</span>
              <span className={`font-mono font-bold ${fps >= 30 ? 'text-green-400' : fps >= 15 ? 'text-yellow-400' : 'text-red-400'}`}>
                {fps}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-gray-400">Hands:</span>
              <span className={`font-mono font-bold ${handCount > 0 ? 'text-green-400' : 'text-gray-500'}`}>
                {handCount}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-gray-400">Status:</span>
              <span className={`font-mono font-bold ${isTracking ? 'text-green-400' : 'text-yellow-400'}`}>
                {isTracking ? 'Tracking' : 'Initializing'}
              </span>
            </div>
          </div>

          {/* Instructions */}
          <div className="mt-4 p-4 bg-gray-800 rounded-lg text-center max-w-md">
            <p className="text-gray-300">
              Show your hand(s) to the camera. Green dots will appear on your hand landmarks.
              Both hands can be tracked simultaneously.
            </p>
          </div>
        </div>
      )}

      {/* Error Display */}
      {error && (
        <div className="mt-4 p-4 bg-red-900/50 border border-red-700 rounded-lg text-red-200">
          <strong>Error:</strong> {error}
        </div>
      )}
    </div>
  );
}
