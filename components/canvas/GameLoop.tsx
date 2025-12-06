'use client';

import { useFrame } from '@react-three/fiber';
import { useGameStore, GamePhase } from '@/stores/gameStore';
import { useHandStore } from '@/stores/handStore';

export function GameLoop() {
  const phase = useGameStore((state) => state.phase);
  const updateGame = useGameStore((state) => state.updateGame);
  const scarePower = useHandStore((state) => state.scarePower);

  useFrame((_, delta) => {
    // Only update game logic when playing
    if (phase === GamePhase.PLAYING) {
      // Cap delta to prevent huge jumps if tab was inactive
      const cappedDelta = Math.min(delta, 0.1);
      updateGame(cappedDelta, scarePower);
    }
  });

  // This component doesn't render anything
  return null;
}
