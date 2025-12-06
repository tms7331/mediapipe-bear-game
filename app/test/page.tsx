'use client';

import { useState, useCallback, useEffect } from 'react';
import { useWebcam } from '@/hooks/useWebcam';
import { useHandTracking } from '@/hooks/useHandTracking';
import { useGestureDetection } from '@/hooks/useGestureDetection';
import { useHandStore } from '@/stores/handStore';
import { WebcamFeed } from '@/components/dom/WebcamFeed';
import { GESTURE_NAMES, ScareGesture } from '@/lib/gestures';

// Color coding for scare power levels
function getScarePowerColor(power: number): string {
  if (power >= 4) return 'text-red-400';
  if (power >= 2.5) return 'text-orange-400';
  if (power >= 1) return 'text-yellow-400';
  return 'text-gray-500';
}

function getScarePowerBarColor(power: number): string {
  if (power >= 4) return 'bg-red-500';
  if (power >= 2.5) return 'bg-orange-500';
  if (power >= 1) return 'bg-yellow-500';
  return 'bg-gray-600';
}

export default function TestPage() {
  const [hasStarted, setHasStarted] = useState(false);

  const { videoRef, isReady: isCameraReady, error: cameraError, startCamera } = useWebcam();
  const { isLoading: isTrackingLoading, error: trackingError, startTracking } = useHandTracking();

  // Gesture detection runs automatically when landmarks change
  useGestureDetection();

  const fps = useHandStore((state) => state.fps);
  const handCount = useHandStore((state) => state.handCount);
  const isTracking = useHandStore((state) => state.isTracking);
  const gesture = useHandStore((state) => state.gesture);
  const scarePower = useHandStore((state) => state.scarePower);

  const handleStart = useCallback(async () => {
    setHasStarted(true);
    await startCamera();
  }, [startCamera]);

  // Start tracking once camera is ready
  useEffect(() => {
    async function initTracking() {
      if (videoRef.current && isCameraReady && !isTracking && !isTrackingLoading && hasStarted) {
        await startTracking(videoRef.current);
      }
    }
    initTracking();
  }, [videoRef, isCameraReady, isTracking, isTrackingLoading, hasStarted, startTracking]);

  const error = cameraError || trackingError;
  const maxScarePower = 6; // Maximum possible scare power (aggressive wave * 2 hands)
  const scarePowerPercent = Math.min((scarePower / maxScarePower) * 100, 100);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gray-900 text-white p-8">
      <h1 className="text-3xl font-bold mb-2">Hand Tracking Test</h1>
      <p className="text-gray-400 mb-8">MediaPipe Hand Landmark Detection + Gesture Recognition</p>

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

            {/* Gesture Overlay */}
            {isTracking && (
              <div className="absolute top-4 left-4 right-4">
                {/* Current Gesture Display */}
                <div className={`text-center p-3 rounded-lg bg-black/70 backdrop-blur ${gesture !== ScareGesture.NONE ? 'ring-2 ring-green-500' : ''}`}>
                  <div className="text-sm text-gray-400 uppercase tracking-wider mb-1">Detected Gesture</div>
                  <div className={`text-2xl font-bold ${gesture !== ScareGesture.NONE ? getScarePowerColor(scarePower) : 'text-gray-500'}`}>
                    {GESTURE_NAMES[gesture]}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Scare Power Meter */}
          {isTracking && (
            <div className="w-full">
              <div className="flex justify-between items-center mb-2">
                <span className="text-gray-400">Scare Power</span>
                <span className={`font-mono font-bold text-xl ${getScarePowerColor(scarePower)}`}>
                  {scarePower.toFixed(1)}
                </span>
              </div>
              <div className="h-4 bg-gray-800 rounded-full overflow-hidden">
                <div
                  className={`h-full transition-all duration-150 ${getScarePowerBarColor(scarePower)}`}
                  style={{ width: `${scarePowerPercent}%` }}
                />
              </div>
              <div className="flex justify-between text-xs text-gray-500 mt-1">
                <span>None</span>
                <span>Open Palm</span>
                <span>Wave</span>
                <span>Aggressive!</span>
              </div>
            </div>
          )}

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
          <div className="mt-4 p-4 bg-gray-800 rounded-lg text-center max-w-lg">
            <p className="text-gray-300 mb-2">
              <strong>Gesture Guide:</strong>
            </p>
            <ul className="text-sm text-gray-400 space-y-1 text-left">
              <li><span className="text-yellow-400">Open Palm</span> - Show your open hand</li>
              <li><span className="text-yellow-400">Wave</span> - Move hand side-to-side</li>
              <li><span className="text-orange-400">Arms Raised</span> - Raise hands high</li>
              <li><span className="text-orange-400">Clap</span> - Bring both hands together</li>
              <li><span className="text-red-400">Aggressive Wave</span> - Wave fast and big!</li>
            </ul>
            <p className="text-xs text-gray-500 mt-2">Using two hands gives 1.5x scare power!</p>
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
