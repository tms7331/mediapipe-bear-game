'use client';

import { Canvas } from '@react-three/fiber';
import { Sky, PerspectiveCamera } from '@react-three/drei';
import { Bear } from './Bear';
import { Environment } from './Environment';
import { GameLoop } from './GameLoop';

export default function Scene() {
  return (
    <Canvas
      shadows
      gl={{ antialias: true }}
    >
      {/* Explicit camera looking down -Z axis */}
      <PerspectiveCamera
        makeDefault
        position={[0, 1.6, 0]}
        fov={75}
        near={0.1}
        far={1000}
        rotation={[0, 0, 0]}
      />

      {/* Game loop - updates game state every frame */}
      <GameLoop />

      {/* Sky */}
      <Sky
        distance={450000}
        sunPosition={[100, 50, 100]}
        inclination={0.6}
        azimuth={0.25}
      />

      {/* Fog for depth - increased near distance */}
      <fog attach="fog" args={['#87CEEB', 50, 150]} />

      {/* Ambient light for overall illumination - increased */}
      <ambientLight intensity={0.6} />

      {/* Main directional light (sun) */}
      <directionalLight
        position={[10, 20, 10]}
        intensity={1.2}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-far={100}
        shadow-camera-left={-30}
        shadow-camera-right={30}
        shadow-camera-top={30}
        shadow-camera-bottom={-30}
      />

      {/* Secondary fill light */}
      <directionalLight
        position={[-5, 10, -5]}
        intensity={0.4}
      />

      {/* Environment (ground, trees, rocks) */}
      <Environment />

      {/* Bear - position controlled by game store */}
      <Bear />
    </Canvas>
  );
}
