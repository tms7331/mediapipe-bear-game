import type { NormalizedLandmark } from '@mediapipe/tasks-vision';

// Gesture types that will scare the bear
export enum ScareGesture {
  NONE = 'none',
  OPEN_PALM = 'open_palm',
  WAVE = 'wave',
  ARMS_RAISED = 'arms_raised',
  CLAP = 'clap',
  AGGRESSIVE_WAVE = 'aggressive_wave',
}

// Scare power multipliers for each gesture
export const GESTURE_POWER: Record<ScareGesture, number> = {
  [ScareGesture.NONE]: 0,
  [ScareGesture.OPEN_PALM]: 1,
  [ScareGesture.WAVE]: 2,
  [ScareGesture.ARMS_RAISED]: 2.5,
  [ScareGesture.CLAP]: 3,
  [ScareGesture.AGGRESSIVE_WAVE]: 4,
};

// Human-readable names for display
export const GESTURE_NAMES: Record<ScareGesture, string> = {
  [ScareGesture.NONE]: 'No Gesture',
  [ScareGesture.OPEN_PALM]: 'Open Palm',
  [ScareGesture.WAVE]: 'Waving',
  [ScareGesture.ARMS_RAISED]: 'Arms Raised',
  [ScareGesture.CLAP]: 'Clap!',
  [ScareGesture.AGGRESSIVE_WAVE]: 'Aggressive Wave!',
};

// MediaPipe hand landmark indices
const WRIST = 0;
const THUMB_TIP = 4;
const INDEX_TIP = 8;
const MIDDLE_TIP = 12;
const RING_TIP = 16;
const PINKY_TIP = 20;

// Base joints for fingers
const THUMB_IP = 3;
const INDEX_MCP = 5;
const MIDDLE_MCP = 9;
const RING_MCP = 13;
const PINKY_MCP = 17;

// Detection thresholds
const WAVE_AMPLITUDE_THRESHOLD = 0.08; // Minimum X movement for wave detection
const WAVE_FREQUENCY_MIN = 2; // Minimum direction changes for wave
const CLAP_DISTANCE_THRESHOLD = 0.15; // Palm distance threshold for clap
const RAISED_Y_THRESHOLD = 0.35; // Y position threshold for raised arms (lower = higher in frame)
const AGGRESSIVE_WAVE_SPEED = 0.15; // Movement speed threshold for aggressive wave

/**
 * Check if a hand has an open palm (all fingers extended)
 */
export function isOpenPalm(landmarks: NormalizedLandmark[]): boolean {
  if (landmarks.length < 21) return false;

  // Check if fingertips are above (lower Y) their MCP joints
  const fingerChecks = [
    // Thumb: tip above IP joint
    landmarks[THUMB_TIP].y < landmarks[THUMB_IP].y,
    // Index: tip above MCP
    landmarks[INDEX_TIP].y < landmarks[INDEX_MCP].y,
    // Middle: tip above MCP
    landmarks[MIDDLE_TIP].y < landmarks[MIDDLE_MCP].y,
    // Ring: tip above MCP
    landmarks[RING_TIP].y < landmarks[RING_MCP].y,
    // Pinky: tip above MCP
    landmarks[PINKY_TIP].y < landmarks[PINKY_MCP].y,
  ];

  // All fingers must be extended
  return fingerChecks.every(Boolean);
}

/**
 * Check if hands are raised (high in the frame)
 */
export function areHandsRaised(landmarks: NormalizedLandmark[][]): boolean {
  if (landmarks.length === 0) return false;

  // Check if all detected hands have their wrists high in the frame
  return landmarks.every((hand) => {
    const wristY = hand[WRIST].y;
    return wristY < RAISED_Y_THRESHOLD;
  });
}

/**
 * Get the palm center position
 */
export function getPalmCenter(landmarks: NormalizedLandmark[]): { x: number; y: number } {
  // Average of wrist and MCP joints
  const points = [landmarks[WRIST], landmarks[INDEX_MCP], landmarks[MIDDLE_MCP], landmarks[RING_MCP], landmarks[PINKY_MCP]];

  const x = points.reduce((sum, p) => sum + p.x, 0) / points.length;
  const y = points.reduce((sum, p) => sum + p.y, 0) / points.length;

  return { x, y };
}

/**
 * History buffer for motion-based gesture detection
 */
export interface FrameHistory {
  landmarks: NormalizedLandmark[][];
  timestamp: number;
}

/**
 * Detect wave gesture from frame history
 */
export function detectWave(history: FrameHistory[]): boolean {
  if (history.length < 10) return false;

  // Find a hand that appears consistently
  const recentFrames = history.slice(-15);

  // Track wrist X positions over time
  const wristXPositions: number[] = [];

  for (const frame of recentFrames) {
    if (frame.landmarks.length > 0) {
      // Use the first detected hand
      wristXPositions.push(frame.landmarks[0][WRIST].x);
    }
  }

  if (wristXPositions.length < 8) return false;

  // Count direction changes (oscillations)
  let directionChanges = 0;
  let lastDirection = 0;
  let maxMovement = 0;

  for (let i = 1; i < wristXPositions.length; i++) {
    const diff = wristXPositions[i] - wristXPositions[i - 1];
    const direction = Math.sign(diff);

    maxMovement = Math.max(maxMovement, Math.abs(diff));

    if (direction !== 0 && direction !== lastDirection && lastDirection !== 0) {
      directionChanges++;
    }
    if (direction !== 0) {
      lastDirection = direction;
    }
  }

  // Calculate total amplitude
  const minX = Math.min(...wristXPositions);
  const maxX = Math.max(...wristXPositions);
  const amplitude = maxX - minX;

  // Wave detected if we have enough oscillations and amplitude
  return directionChanges >= WAVE_FREQUENCY_MIN && amplitude >= WAVE_AMPLITUDE_THRESHOLD;
}

/**
 * Detect aggressive wave (fast, large movements)
 */
export function detectAggressiveWave(history: FrameHistory[]): boolean {
  if (history.length < 10) return false;

  const recentFrames = history.slice(-10);

  // Calculate movement speeds
  const speeds: number[] = [];

  for (let i = 1; i < recentFrames.length; i++) {
    const prev = recentFrames[i - 1];
    const curr = recentFrames[i];

    if (prev.landmarks.length > 0 && curr.landmarks.length > 0) {
      const prevCenter = getPalmCenter(prev.landmarks[0]);
      const currCenter = getPalmCenter(curr.landmarks[0]);

      const timeDelta = (curr.timestamp - prev.timestamp) / 1000; // seconds
      if (timeDelta > 0) {
        const distance = Math.sqrt(
          Math.pow(currCenter.x - prevCenter.x, 2) +
          Math.pow(currCenter.y - prevCenter.y, 2)
        );
        speeds.push(distance / timeDelta);
      }
    }
  }

  if (speeds.length < 5) return false;

  // Check if average speed is high enough
  const avgSpeed = speeds.reduce((a, b) => a + b, 0) / speeds.length;

  return avgSpeed > AGGRESSIVE_WAVE_SPEED && detectWave(history);
}

/**
 * Detect clap gesture (two hands coming together)
 */
export function detectClap(history: FrameHistory[]): boolean {
  if (history.length < 5) return false;

  const recentFrames = history.slice(-8);

  // Need frames with two hands
  const twoHandFrames = recentFrames.filter(f => f.landmarks.length >= 2);
  if (twoHandFrames.length < 4) return false;

  // Calculate palm distances over time
  const distances: number[] = [];

  for (const frame of twoHandFrames) {
    const palm1 = getPalmCenter(frame.landmarks[0]);
    const palm2 = getPalmCenter(frame.landmarks[1]);

    const distance = Math.sqrt(
      Math.pow(palm1.x - palm2.x, 2) +
      Math.pow(palm1.y - palm2.y, 2)
    );
    distances.push(distance);
  }

  // Clap detected if distance decreased significantly and reached small value
  if (distances.length < 3) return false;

  const firstDistance = distances[0];
  const lastDistance = distances[distances.length - 1];
  const minDistance = Math.min(...distances);

  // Hands came together (distance decreased) and got close
  return firstDistance > CLAP_DISTANCE_THRESHOLD * 2 &&
         minDistance < CLAP_DISTANCE_THRESHOLD &&
         lastDistance < CLAP_DISTANCE_THRESHOLD * 1.5;
}

/**
 * Classify the current gesture from landmarks and history
 */
export function classifyGesture(
  currentLandmarks: NormalizedLandmark[][],
  history: FrameHistory[]
): ScareGesture {
  if (currentLandmarks.length === 0) {
    return ScareGesture.NONE;
  }

  // Check for dynamic gestures first (higher priority)

  // Aggressive wave (highest power)
  if (detectAggressiveWave(history)) {
    return ScareGesture.AGGRESSIVE_WAVE;
  }

  // Clap (requires two hands)
  if (detectClap(history)) {
    return ScareGesture.CLAP;
  }

  // Arms raised (requires hands high in frame)
  if (areHandsRaised(currentLandmarks)) {
    return ScareGesture.ARMS_RAISED;
  }

  // Regular wave
  if (detectWave(history)) {
    return ScareGesture.WAVE;
  }

  // Check for static gestures

  // Open palm (any hand showing open palm)
  const hasOpenPalm = currentLandmarks.some(hand => isOpenPalm(hand));
  if (hasOpenPalm) {
    return ScareGesture.OPEN_PALM;
  }

  return ScareGesture.NONE;
}

/**
 * Calculate total scare power based on gesture and number of hands
 */
export function calculateScarePower(
  gesture: ScareGesture,
  handCount: number
): number {
  const basePower = GESTURE_POWER[gesture];

  // Bonus for using both hands
  const handMultiplier = handCount >= 2 ? 1.5 : 1;

  return basePower * handMultiplier;
}
