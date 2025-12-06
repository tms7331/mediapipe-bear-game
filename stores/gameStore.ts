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
}

// Game configuration constants
export const GAME_CONFIG = {
  INITIAL_DISTANCE: 20,
  WIN_DISTANCE: 30,
  LOSE_DISTANCE: 2,

  BASE_SPEED: 2, // Units per second
  AGGRESSIVE_SPEED_MULTIPLIER: 1.5, // Faster when close
  RETREAT_SPEED: 3, // Retreat faster than approach

  SCARE_DECAY: 10, // Scare level drops per second when not being scared
  SCARE_MULTIPLIER: 15, // How much scare power affects scare level

  SCARE_THRESHOLD_HESITATE: 40, // Bear hesitates above this
  SCARE_THRESHOLD_RETREAT: 70, // Bear retreats above this
};

interface GameState {
  // Game phase
  phase: GamePhase;

  // Bear state
  bearDistance: number;
  bearState: BearState;
  bearScareLevel: number; // 0-100
  targetBearDistance: number; // For smooth interpolation

  // Score and time
  score: number;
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
  timeElapsed: 0,

  startGame: () =>
    set({
      phase: GamePhase.PLAYING,
      bearDistance: GAME_CONFIG.INITIAL_DISTANCE,
      targetBearDistance: GAME_CONFIG.INITIAL_DISTANCE,
      bearState: BearState.APPROACHING,
      bearScareLevel: 0,
      score: 0,
      timeElapsed: 0,
    }),

  updateGame: (delta: number, scarePower: number) => {
    const state = get();
    if (state.phase !== GamePhase.PLAYING) return;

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
    let newBearState: BearState;
    if (newScareLevel >= GAME_CONFIG.SCARE_THRESHOLD_RETREAT) {
      newBearState = BearState.RETREATING;
    } else if (newScareLevel >= GAME_CONFIG.SCARE_THRESHOLD_HESITATE) {
      newBearState = BearState.HESITATING;
    } else {
      newBearState = BearState.APPROACHING;
    }

    // Calculate movement based on state
    let moveSpeed = 0;
    switch (newBearState) {
      case BearState.APPROACHING:
        // Speed increases as bear gets closer (more aggressive)
        const distanceFactor = Math.max(
          0.5,
          1 + (GAME_CONFIG.INITIAL_DISTANCE - state.bearDistance) / GAME_CONFIG.INITIAL_DISTANCE
        );
        moveSpeed = -GAME_CONFIG.BASE_SPEED * distanceFactor;
        break;

      case BearState.HESITATING:
        // Bear stops when hesitating
        moveSpeed = 0;
        break;

      case BearState.RETREATING:
        // Bear backs away
        moveSpeed = GAME_CONFIG.RETREAT_SPEED;
        break;
    }

    // Apply movement
    const newTargetDistance = Math.max(0, state.targetBearDistance + moveSpeed * delta);

    // Calculate score
    let newScore = state.score;

    // Points for keeping bear hesitating
    if (newBearState === BearState.HESITATING) {
      newScore += Math.round(delta * 10);
    }

    // Points for making bear retreat
    if (newBearState === BearState.RETREATING) {
      newScore += Math.round(delta * 25);
    }

    // Bonus points when bear state changes to retreating
    if (state.bearState !== BearState.RETREATING && newBearState === BearState.RETREATING) {
      newScore += 50;
    }

    // Check win/lose conditions
    let newPhase: GamePhase = state.phase;

    if (newTargetDistance >= GAME_CONFIG.WIN_DISTANCE) {
      newPhase = GamePhase.WON;
      // Survival bonus
      newScore += Math.round(newTimeElapsed * 10);
    } else if (newTargetDistance <= GAME_CONFIG.LOSE_DISTANCE) {
      newPhase = GamePhase.LOST;
    }

    set({
      bearScareLevel: newScareLevel,
      bearState: newBearState,
      targetBearDistance: newTargetDistance,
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
      timeElapsed: 0,
    }),
}));
