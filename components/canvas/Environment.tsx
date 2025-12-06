'use client';

import { useRef } from 'react';
import * as THREE from 'three';

// Simple tree component
function Tree({ position }: { position: [number, number, number] }) {
  const treeRef = useRef<THREE.Group>(null);

  return (
    <group ref={treeRef} position={position}>
      {/* Trunk */}
      <mesh position={[0, 1.5, 0]} castShadow>
        <cylinderGeometry args={[0.2, 0.3, 3, 8]} />
        <meshStandardMaterial color="#4E342E" roughness={0.9} />
      </mesh>

      {/* Foliage - stacked cones */}
      <mesh position={[0, 4, 0]} castShadow>
        <coneGeometry args={[1.5, 2.5, 8]} />
        <meshStandardMaterial color="#2E7D32" roughness={0.8} />
      </mesh>

      <mesh position={[0, 5.2, 0]} castShadow>
        <coneGeometry args={[1.2, 2, 8]} />
        <meshStandardMaterial color="#388E3C" roughness={0.8} />
      </mesh>

      <mesh position={[0, 6.2, 0]} castShadow>
        <coneGeometry args={[0.8, 1.5, 8]} />
        <meshStandardMaterial color="#43A047" roughness={0.8} />
      </mesh>
    </group>
  );
}

// Simple rock component
function Rock({ position, scale = 1 }: { position: [number, number, number]; scale?: number }) {
  return (
    <mesh position={position} scale={scale} castShadow receiveShadow>
      <dodecahedronGeometry args={[0.5, 0]} />
      <meshStandardMaterial color="#757575" roughness={0.9} />
    </mesh>
  );
}

export function Environment() {
  // Generate tree positions (avoiding the center path where the bear will be)
  const treePositions: [number, number, number][] = [
    // Left side trees
    [-8, 0, -5],
    [-10, 0, -15],
    [-6, 0, -25],
    [-12, 0, -35],
    [-7, 0, -45],
    [-9, 0, -55],
    [-5, 0, -10],
    [-11, 0, -20],
    [-8, 0, -30],

    // Right side trees
    [8, 0, -5],
    [10, 0, -15],
    [6, 0, -25],
    [12, 0, -35],
    [7, 0, -45],
    [9, 0, -55],
    [5, 0, -10],
    [11, 0, -20],
    [8, 0, -30],

    // Background trees
    [-4, 0, -60],
    [0, 0, -65],
    [4, 0, -60],
    [-6, 0, -70],
    [6, 0, -70],
  ];

  // Rock positions
  const rockPositions: { pos: [number, number, number]; scale: number }[] = [
    { pos: [-3, 0.3, -8], scale: 1.2 },
    { pos: [4, 0.2, -12], scale: 0.8 },
    { pos: [-5, 0.25, -20], scale: 1 },
    { pos: [3, 0.15, -18], scale: 0.6 },
    { pos: [-2, 0.2, -30], scale: 0.9 },
    { pos: [5, 0.3, -35], scale: 1.1 },
  ];

  return (
    <group>
      {/* Ground */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -30]} receiveShadow>
        <planeGeometry args={[100, 100]} />
        <meshStandardMaterial color="#4CAF50" roughness={0.9} />
      </mesh>

      {/* Path (slightly darker strip where bear walks) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, -30]} receiveShadow>
        <planeGeometry args={[4, 80]} />
        <meshStandardMaterial color="#3E8A43" roughness={0.95} />
      </mesh>

      {/* Trees */}
      {treePositions.map((pos, index) => (
        <Tree key={`tree-${index}`} position={pos} />
      ))}

      {/* Rocks */}
      {rockPositions.map((rock, index) => (
        <Rock key={`rock-${index}`} position={rock.pos} scale={rock.scale} />
      ))}

      {/* Fog for atmosphere */}
    </group>
  );
}
