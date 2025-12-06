'use client';

import dynamic from 'next/dynamic';

// Dynamic import Scene to prevent SSR issues with Three.js
const Scene = dynamic(() => import('@/components/canvas/Scene'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full bg-gray-900 flex items-center justify-center">
      <div className="text-center">
        <div className="w-12 h-12 border-4 border-green-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
        <p className="text-gray-400">Loading 3D scene...</p>
      </div>
    </div>
  ),
});

export default function ClientCanvas() {
  return <Scene />;
}
