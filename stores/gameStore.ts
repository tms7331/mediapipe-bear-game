import { create } from 'zustand';

export enum GamePhase {
  MENU = 'menu',
  PLAYING = 'playing',
  WON = 'won',
  LOST = 'lost',
}

export enum BearState {
  APPROACHING = 'approaching',
  HESITATING = 'hesitating',
  RETREATING = 'retreating',
  FLED = 'fled',
}

// Game configuration constants
export const GAME_CONFIG = {
  INITIAL_DISTANCE: 25,
  LOSE_DISTANCE: 2,
  FLED_DISTANCE: 35, // Bear runs away to this distance

  BASE_SPEED: 3, // Units per second
  AGGRESSIVE_SPEED_MULTIPLIER: 1.5, // Faster when close
  RETREAT_SPEED: 8, // Bear flees fast when scared

  SCARE_DECAY: 15, // Scare level drops per second when not being scared
  SCARE_MULTIPLIER: 20, // How much scare power affects scare level

  SCARE_THRESHOLD_HESITATE: 40, // Bear hesitates above this
  SCARE_THRESHOLD_RETREAT: 80, // Bear retreats above this (and you win!)

  // Scoring: points = base + (distance_factor * multiplier)
  // Closer = higher score
  MAX_SCORE: 1000,
  MIN_SCORE: 100,
};

interface GameState {
  // Game phase
  phase: GamePhase;

  // Bear state
  bearDistance: number;
  bearState: BearState;
  bearScareLevel: number; // 0-100
  targetBearDistance: number; // For smooth interpolation

  // Score tracking
  score: number;
  minDistance: number; // Closest the bear got - used for scoring
  timeElapsed: number; // In seconds

  // Actions
  startGame: () => void;
  updateGame: (delta: number, scarePower: number) => void;
  setPhase: (phase: GamePhase) => void;
  reset: () => void;
}

export const useGameStore = create<GameState>((set, get) => ({
  phase: GamePhase.MENU,
  bearDistance: GAME_CONFIG.INITIAL_DISTANCE,
  bearState: BearState.APPROACHING,
  bearScareLevel: 0,
  targetBearDistance: GAME_CONFIG.INITIAL_DISTANCE,
  score: 0,
  minDistance: GAME_CONFIG.INITIAL_DISTANCE,
  timeElapsed: 0,

  startGame: () =>
    set({
      phase: GamePhase.PLAYING,
      bearDistance: GAME_CONFIG.INITIAL_DISTANCE,
      targetBearDistance: GAME_CONFIG.INITIAL_DISTANCE,
      bearState: BearState.APPROACHING,
      bearScareLevel: 0,
      score: 0,
      minDistance: GAME_CONFIG.INITIAL_DISTANCE,
      timeElapsed: 0,
    }),

  updateGame: (delta: number, scarePower: number) => {
    const state = get();
    if (state.phase !== GamePhase.PLAYING) return;

    // If bear has fled, just wait for animation to finish
    if (state.bearState === BearState.FLED) {
      return;
    }

    // Update time
    const newTimeElapsed = state.timeElapsed + delta;

    // Update scare level
    let newScareLevel = state.bearScareLevel;

    // Apply scare power (positive influence)
    if (scarePower > 0) {
      newScareLevel += scarePower * GAME_CONFIG.SCARE_MULTIPLIER * delta;
    }

    // Natural decay when not being scared
    newScareLevel -= GAME_CONFIG.SCARE_DECAY * delta;

    // Clamp scare level
    newScareLevel = Math.max(0, Math.min(100, newScareLevel));

    // Determine bear state based on scare level
    let newBearState: BearState = state.bearState;

    // Once retreating, bear keeps fleeing
    if (state.bearState === BearState.RETREATING) {
      newBearState = BearState.RETREATING;
    } else if (newScareLevel >= GAME_CONFIG.SCARE_THRESHOLD_RETREAT) {
      // Bear is scared enough to flee!
      newBearState = BearState.RETREATING;
    } else if (newScareLevel >= GAME_CONFIG.SCARE_THRESHOLD_HESITATE) {
      newBearState = BearState.HESITATING;
    } else {
      newBearState = BearState.APPROACHING;
    }

    // Calculate movement based on state
    let newTargetDistance = state.targetBearDistance;

    switch (newBearState) {
      case BearState.APPROACHING:
        // Speed increases as bear gets closer (more aggressive)
        const distanceFactor = Math.max(
          0.5,
          1 + (GAME_CONFIG.INITIAL_DISTANCE - state.bearDistance) / GAME_CONFIG.INITIAL_DISTANCE
        );
        newTargetDistance -= GAME_CONFIG.BASE_SPEED * distanceFactor * delta;
        break;

      case BearState.HESITATING:
        // Bear stops when hesitating
        break;

      case BearState.RETREATING:
        // Bear flees quickly
        newTargetDistance += GAME_CONFIG.RETREAT_SPEED * delta;
        break;
    }

    // Track minimum distance (closest the bear got)
    const newMinDistance = Math.min(state.minDistance, newTargetDistance);

    // Check win/lose conditions
    let newPhase: GamePhase = state.phase;
    let newScore = state.score;

    // Bear fled far enough - you win!
    if (newBearState === BearState.RETREATING && newTargetDistance >= GAME_CONFIG.FLED_DISTANCE) {
      newBearState = BearState.FLED;
      newPhase = GamePhase.WON;

      // Calculate score based on how close the bear got
      // Closer = higher score
      const dangerRange = GAME_CONFIG.INITIAL_DISTANCE - GAME_CONFIG.LOSE_DISTANCE;
      const howClose = GAME_CONFIG.INITIAL_DISTANCE - newMinDistance;
      const closenessRatio = Math.max(0, Math.min(1, howClose / dangerRange));

      // Score scales from MIN_SCORE (scared early) to MAX_SCORE (scared at last moment)
      newScore = Math.round(
        GAME_CONFIG.MIN_SCORE +
        (GAME_CONFIG.MAX_SCORE - GAME_CONFIG.MIN_SCORE) * Math.pow(closenessRatio, 1.5)
      );
    }
    // Bear reached you - you lose!
    else if (newTargetDistance <= GAME_CONFIG.LOSE_DISTANCE) {
      newPhase = GamePhase.LOST;
      newScore = 0;
    }

    set({
      bearScareLevel: newScareLevel,
      bearState: newBearState,
      targetBearDistance: newTargetDistance,
      minDistance: newMinDistance,
      score: newScore,
      timeElapsed: newTimeElapsed,
      phase: newPhase,
    });
  },

  setPhase: (phase) => set({ phase }),

  reset: () =>
    set({
      phase: GamePhase.MENU,
      bearDistance: GAME_CONFIG.INITIAL_DISTANCE,
      targetBearDistance: GAME_CONFIG.INITIAL_DISTANCE,
      bearState: BearState.APPROACHING,
      bearScareLevel: 0,
      score: 0,
      minDistance: GAME_CONFIG.INITIAL_DISTANCE,
      timeElapsed: 0,
    }),
}));
