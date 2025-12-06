'use client';

import { useState, useCallback, useEffect } from 'react';
import { useWebcam } from '@/hooks/useWebcam';
import { useHandTracking } from '@/hooks/useHandTracking';
import { useGestureDetection } from '@/hooks/useGestureDetection';
import { useHandStore } from '@/stores/handStore';
import { useGameStore, GamePhase, BearState, GAME_CONFIG } from '@/stores/gameStore';
import { WebcamFeed } from '@/components/dom/WebcamFeed';
import ClientCanvas from '@/components/shared/ClientCanvas';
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

function getBearStateColor(state: BearState): string {
  switch (state) {
    case BearState.APPROACHING:
      return 'text-red-400';
    case BearState.HESITATING:
      return 'text-yellow-400';
    case BearState.RETREATING:
    case BearState.FLED:
      return 'text-green-400';
  }
}

function getBearStateName(state: BearState): string {
  switch (state) {
    case BearState.APPROACHING:
      return 'Charging!';
    case BearState.HESITATING:
      return 'Hesitating...';
    case BearState.RETREATING:
      return 'FLEEING!';
    case BearState.FLED:
      return 'Gone!';
  }
}

export default function GamePage() {
  const [cameraStarted, setCameraStarted] = useState(false);

  const { videoRef, isReady: isCameraReady, error: cameraError, startCamera } = useWebcam();
  const { isLoading: isTrackingLoading, error: trackingError, startTracking } = useHandTracking();

  // Gesture detection runs automatically when landmarks change
  useGestureDetection();

  // Hand tracking state
  const fps = useHandStore((state) => state.fps);
  const handCount = useHandStore((state) => state.handCount);
  const isTracking = useHandStore((state) => state.isTracking);
  const gesture = useHandStore((state) => state.gesture);
  const scarePower = useHandStore((state) => state.scarePower);

  // Game state
  const gamePhase = useGameStore((state) => state.phase);
  const bearDistance = useGameStore((state) => state.bearDistance);
  const bearState = useGameStore((state) => state.bearState);
  const bearScareLevel = useGameStore((state) => state.bearScareLevel);
  const score = useGameStore((state) => state.score);
  const minDistance = useGameStore((state) => state.minDistance);
  const timeElapsed = useGameStore((state) => state.timeElapsed);
  const startGame = useGameStore((state) => state.startGame);
  const reset = useGameStore((state) => state.reset);

  const handleStartCamera = useCallback(async () => {
    setCameraStarted(true);
    await startCamera();
  }, [startCamera]);

  // Start tracking once camera is ready
  const handleCameraReady = useCallback(async () => {
    if (videoRef.current && isCameraReady) {
      await startTracking(videoRef.current);
    }
  }, [videoRef, isCameraReady, startTracking]);

  // Start tracking when camera becomes ready
  useEffect(() => {
    if (isCameraReady && !isTracking && !isTrackingLoading && cameraStarted) {
      handleCameraReady();
    }
  }, [isCameraReady, isTracking, isTrackingLoading, cameraStarted, handleCameraReady]);

  const handlePlayAgain = useCallback(() => {
    reset();
    startGame();
  }, [reset, startGame]);

  const error = cameraError || trackingError;
  const maxScarePower = 6;
  const scarePowerPercent = Math.min((scarePower / maxScarePower) * 100, 100);

  // Calculate danger level based on bear distance
  const dangerPercent = Math.max(0, Math.min(100,
    ((GAME_CONFIG.INITIAL_DISTANCE - bearDistance) / (GAME_CONFIG.INITIAL_DISTANCE - GAME_CONFIG.LOSE_DISTANCE)) * 100
  ));

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-black">
      {/* Start Screen Overlay */}
      {gamePhase === GamePhase.MENU && (
        <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-gray-900">
          <h1 className="text-5xl font-bold text-white mb-4">Bear Scare!</h1>
          <p className="text-xl text-gray-400 mb-8 text-center max-w-md px-4">
            A bear is charging at you! Scare it away before it reaches you - but the closer you let it get, the higher your score!
          </p>

          {!cameraStarted ? (
            <button
              onClick={handleStartCamera}
              className="px-8 py-4 bg-blue-600 hover:bg-blue-700 rounded-lg text-xl font-semibold text-white transition-colors mb-4"
            >
              Enable Camera
            </button>
          ) : !isTracking ? (
            <div className="text-center mb-4">
              <div className="w-12 h-12 border-4 border-green-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
              <p className="text-gray-400">
                {!isCameraReady ? 'Starting camera...' : 'Loading hand tracking...'}
              </p>
            </div>
          ) : (
            <button
              onClick={startGame}
              className="px-8 py-4 bg-green-600 hover:bg-green-700 rounded-lg text-xl font-semibold text-white transition-colors mb-4"
            >
              Start Game
            </button>
          )}

          <div className="text-sm text-gray-500 text-center max-w-sm">
            <p className="mb-2"><strong>How to play:</strong></p>
            <ul className="text-left space-y-1">
              <li>Let the bear get close for a higher score</li>
              <li>Wave your hands aggressively to scare it</li>
              <li>Use both hands for maximum scare power</li>
              <li>Scare it off before it reaches you!</li>
            </ul>
          </div>
        </div>
      )}

      {/* Win Screen */}
      {gamePhase === GamePhase.WON && (
        <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-green-900/90">
          <h1 className="text-5xl font-bold text-white mb-4">You Scared the Bear!</h1>
          <p className="text-2xl text-green-300 mb-8">The bear ran away!</p>

          <div className="text-center mb-8">
            <p className="text-lg text-gray-300 mb-1">Closest Distance</p>
            <p className="text-4xl font-bold text-orange-400 mb-4">{minDistance.toFixed(1)}m</p>

            <p className="text-xl text-white mb-2">Score</p>
            <p className="text-6xl font-bold text-yellow-400">{score}</p>
            <p className="text-gray-400 mt-2">Time: {timeElapsed.toFixed(1)}s</p>
          </div>

          <button
            onClick={handlePlayAgain}
            className="px-8 py-4 bg-green-600 hover:bg-green-700 rounded-lg text-xl font-semibold text-white transition-colors"
          >
            Play Again
          </button>
        </div>
      )}

      {/* Lose Screen */}
      {gamePhase === GamePhase.LOST && (
        <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-red-900/90">
          <h1 className="text-5xl font-bold text-white mb-4">The Bear Got You!</h1>
          <p className="text-2xl text-red-300 mb-8">You waited too long...</p>

          <div className="text-center mb-8">
            <p className="text-xl text-white mb-2">Score</p>
            <p className="text-4xl font-bold text-gray-500">0</p>
            <p className="text-gray-400 mt-2">Survived: {timeElapsed.toFixed(1)}s</p>
          </div>

          <button
            onClick={handlePlayAgain}
            className="px-8 py-4 bg-red-600 hover:bg-red-700 rounded-lg text-xl font-semibold text-white transition-colors"
          >
            Try Again
          </button>
        </div>
      )}

      {/* 3D Scene - Full Screen */}
      <div className="absolute inset-0">
        <ClientCanvas />
      </div>

      {/* Game UI Overlay - only show when playing */}
      {gamePhase === GamePhase.PLAYING && (
        <div className="absolute inset-0 pointer-events-none">
          {/* Danger Vignette */}
          <div
            className="absolute inset-0 pointer-events-none transition-opacity duration-300"
            style={{
              boxShadow: `inset 0 0 ${50 + dangerPercent}px ${dangerPercent / 2}px rgba(255, 0, 0, ${dangerPercent / 200})`,
            }}
          />

          {/* Top Bar - Gesture & Scare Power */}
          <div className="absolute top-4 left-4 right-4 flex justify-between items-start gap-4">
            {/* Current Gesture */}
            <div className={`p-3 rounded-lg bg-black/70 backdrop-blur pointer-events-auto ${gesture !== ScareGesture.NONE ? 'ring-2 ring-green-500' : ''}`}>
              <div className="text-xs text-gray-400 uppercase tracking-wider">Gesture</div>
              <div className={`text-xl font-bold ${gesture !== ScareGesture.NONE ? getScarePowerColor(scarePower) : 'text-gray-500'}`}>
                {GESTURE_NAMES[gesture]}
              </div>
            </div>

            {/* Scare Power Meter */}
            <div className="flex-1 max-w-md p-3 rounded-lg bg-black/70 backdrop-blur">
              <div className="flex justify-between items-center mb-1">
                <span className="text-xs text-gray-400 uppercase tracking-wider">Scare Power</span>
                <span className={`font-mono font-bold ${getScarePowerColor(scarePower)}`}>
                  {scarePower.toFixed(1)}
                </span>
              </div>
              <div className="h-3 bg-gray-800 rounded-full overflow-hidden">
                <div
                  className={`h-full transition-all duration-150 ${getScarePowerBarColor(scarePower)}`}
                  style={{ width: `${scarePowerPercent}%` }}
                />
              </div>
            </div>

            {/* Closest Distance (potential score indicator) */}
            <div className="p-3 rounded-lg bg-black/70 backdrop-blur text-right">
              <div className="text-xs text-gray-400 uppercase tracking-wider">Closest</div>
              <div className="text-xl font-bold text-orange-400">{minDistance.toFixed(1)}m</div>
            </div>
          </div>

          {/* Bottom Center - Bear Info */}
          <div className="absolute bottom-24 left-1/2 -translate-x-1/2 flex gap-4">
            {/* Bear Distance */}
            <div className="p-3 rounded-lg bg-black/70 backdrop-blur text-center min-w-[120px]">
              <div className="text-xs text-gray-400 uppercase tracking-wider">Distance</div>
              <div className={`text-2xl font-bold ${bearDistance < 8 ? 'text-red-400 animate-pulse' : bearDistance < 15 ? 'text-yellow-400' : 'text-white'}`}>
                {bearDistance.toFixed(1)}m
              </div>
            </div>

            {/* Bear State */}
            <div className="p-3 rounded-lg bg-black/70 backdrop-blur text-center min-w-[120px]">
              <div className="text-xs text-gray-400 uppercase tracking-wider">Bear</div>
              <div className={`text-xl font-bold ${getBearStateColor(bearState)}`}>
                {getBearStateName(bearState)}
              </div>
            </div>

            {/* Bear Scare Level */}
            <div className="p-3 rounded-lg bg-black/70 backdrop-blur text-center min-w-[100px]">
              <div className="text-xs text-gray-400 uppercase tracking-wider">Fear</div>
              <div className="text-xl font-bold text-purple-400">
                {Math.round(bearScareLevel)}%
              </div>
            </div>
          </div>

          {/* Stats - bottom left */}
          <div className="absolute bottom-4 left-4 p-2 rounded-lg bg-black/50 backdrop-blur">
            <div className="flex gap-4 text-xs text-gray-400">
              <span>FPS: <span className={fps >= 30 ? 'text-green-400' : 'text-yellow-400'}>{fps}</span></span>
              <span>Hands: <span className={handCount > 0 ? 'text-green-400' : 'text-gray-500'}>{handCount}</span></span>
              <span>Time: {timeElapsed.toFixed(1)}s</span>
            </div>
          </div>
        </div>
      )}

      {/* Webcam Picture-in-Picture */}
      {cameraStarted && (
        <div className="absolute bottom-4 right-4 w-64 aspect-video rounded-lg overflow-hidden border-2 border-white/30 shadow-lg z-40">
          <WebcamFeed videoRef={videoRef} showLandmarks={true} />

          {/* Loading overlay for webcam */}
          {(!isCameraReady || isTrackingLoading) && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/80">
              <div className="text-center">
                <div className="w-8 h-8 border-3 border-green-500 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
                <p className="text-xs text-gray-300">
                  {!isCameraReady ? 'Camera...' : 'Loading...'}
                </p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Error Display */}
      {error && (
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 p-4 bg-red-900/90 border border-red-700 rounded-lg text-red-200 z-50">
          <strong>Error:</strong> {error}
        </div>
      )}
    </div>
  );
}
