'use client';

import Link from 'next/link';

export default function Home() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gray-900 text-white p-8">
      <h1 className="text-5xl font-bold mb-4">Bear Scare!</h1>
      <p className="text-xl text-gray-400 mb-8 text-center max-w-md">
        A MediaPipe hand tracking game where you scare away a charging bear using hand gestures.
      </p>

      <div className="flex flex-col gap-4">
        <Link
          href="/game"
          className="px-8 py-4 bg-green-600 hover:bg-green-700 rounded-lg text-xl font-semibold text-center transition-colors"
        >
          Play Game
        </Link>

        <Link
          href="/test"
          className="px-8 py-4 bg-gray-700 hover:bg-gray-600 rounded-lg text-lg font-semibold text-center transition-colors"
        >
          Hand Tracking Test
        </Link>

        <div className="text-center text-gray-500 text-sm mt-8">
          <p className="mb-2">Built with:</p>
          <ul className="space-y-1">
            <li>Next.js + React</li>
            <li>MediaPipe Hand Tracking</li>
            <li>Three.js / React Three Fiber</li>
            <li>Zustand</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
