'use client';

import { useEffect, useRef } from 'react';
import { useHandStore } from '@/stores/handStore';

// MediaPipe hand landmark connections for drawing skeleton
const HAND_CONNECTIONS = [
  [0, 1], [1, 2], [2, 3], [3, 4],           // Thumb
  [0, 5], [5, 6], [6, 7], [7, 8],           // Index finger
  [0, 9], [9, 10], [10, 11], [11, 12],      // Middle finger
  [0, 13], [13, 14], [14, 15], [15, 16],    // Ring finger
  [0, 17], [17, 18], [18, 19], [19, 20],    // Pinky
  [5, 9], [9, 13], [13, 17],                // Palm
];

interface WebcamFeedProps {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  showLandmarks?: boolean;
}

export function WebcamFeed({ videoRef, showLandmarks = true }: WebcamFeedProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const landmarks = useHandStore((state) => state.landmarks);

  // Draw landmarks on canvas
  useEffect(() => {
    if (!showLandmarks || !canvasRef.current || !videoRef.current) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const video = videoRef.current;

    // Match canvas size to video
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;

    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (!landmarks || landmarks.length === 0) return;

    // Draw each hand
    landmarks.forEach((handLandmarks, handIndex) => {
      // Alternate colors for different hands
      const color = handIndex === 0 ? '#00FF00' : '#FF6B6B';
      const connectionColor = handIndex === 0 ? '#00CC00' : '#CC5555';

      // Draw connections first (so dots appear on top)
      ctx.strokeStyle = connectionColor;
      ctx.lineWidth = 2;

      HAND_CONNECTIONS.forEach(([start, end]) => {
        const startLandmark = handLandmarks[start];
        const endLandmark = handLandmarks[end];

        if (startLandmark && endLandmark) {
          ctx.beginPath();
          ctx.moveTo(
            startLandmark.x * canvas.width,
            startLandmark.y * canvas.height
          );
          ctx.lineTo(
            endLandmark.x * canvas.width,
            endLandmark.y * canvas.height
          );
          ctx.stroke();
        }
      });

      // Draw landmarks as dots
      ctx.fillStyle = color;
      handLandmarks.forEach((landmark, index) => {
        const x = landmark.x * canvas.width;
        const y = landmark.y * canvas.height;

        // Larger dots for fingertips (4, 8, 12, 16, 20) and wrist (0)
        const isFingertip = [0, 4, 8, 12, 16, 20].includes(index);
        const radius = isFingertip ? 6 : 4;

        ctx.beginPath();
        ctx.arc(x, y, radius, 0, 2 * Math.PI);
        ctx.fill();

        // Add white border for visibility
        ctx.strokeStyle = 'white';
        ctx.lineWidth = 1;
        ctx.stroke();
      });
    });
  }, [landmarks, showLandmarks, videoRef]);

  return (
    <div className="relative w-full h-full">
      <video
        ref={videoRef}
        className="w-full h-full object-cover scale-x-[-1]"
        playsInline
        muted
      />
      {showLandmarks && (
        <canvas
          ref={canvasRef}
          className="absolute top-0 left-0 w-full h-full pointer-events-none scale-x-[-1]"
        />
      )}
    </div>
  );
}
