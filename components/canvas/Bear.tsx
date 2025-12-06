'use client';

import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useGameStore, BearState } from '@/stores/gameStore';

export function Bear() {
  const bearRef = useRef<THREE.Group>(null);

  // Get bear state from game store
  const targetDistance = useGameStore((state) => state.targetBearDistance);
  const bearState = useGameStore((state) => state.bearState);

  // Use a ref to store the current interpolated distance
  const currentDistanceRef = useRef(targetDistance);

  // Animation state
  const animTimeRef = useRef(0);

  // Animate the bear position and body
  useFrame((_, delta) => {
    if (!bearRef.current) return;

    // Smooth interpolation toward target distance
    currentDistanceRef.current = THREE.MathUtils.lerp(
      currentDistanceRef.current,
      targetDistance,
      delta * 3 // Interpolation speed
    );

    // Update actual distance in store for UI display
    useGameStore.setState({ bearDistance: currentDistanceRef.current });

    // Position bear at negative Z (in front of player)
    bearRef.current.position.z = -currentDistanceRef.current;

    // Animate body based on state
    animTimeRef.current += delta;

    // Bobbing animation for walking
    if (bearState === BearState.APPROACHING) {
      // Walking bob
      bearRef.current.position.y = Math.sin(animTimeRef.current * 8) * 0.1;
      // Face the player (rotate to look at camera)
      bearRef.current.rotation.y = Math.PI; // Face +Z (toward camera at origin)
    } else if (bearState === BearState.RETREATING || bearState === BearState.FLED) {
      // Faster bob when retreating/fleeing
      bearRef.current.position.y = Math.sin(animTimeRef.current * 12) * 0.2;
      // Turn around when retreating (face away from player)
      bearRef.current.rotation.y = 0;
    } else {
      // Hesitating - minimal movement
      bearRef.current.position.y = Math.sin(animTimeRef.current * 2) * 0.02;
      bearRef.current.rotation.y = Math.PI; // Still facing player
    }
  });

  // Bear colors
  const baseFurColor = '#5D4037';
  const darkFurColor = '#3E2723';
  const noseColor = '#212121';
  const eyeColor = bearState === BearState.APPROACHING ? '#FF0000' : '#000000';

  // Scale up the bear to be more visible
  const bearScale = 1.5;

  return (
    <group ref={bearRef} position={[0, 0, -targetDistance]} scale={bearScale}>
      {/* Body - main torso */}
      <mesh position={[0, 1.2, 0]} castShadow>
        <capsuleGeometry args={[0.9, 1.4, 8, 16]} />
        <meshStandardMaterial color={baseFurColor} roughness={0.8} />
      </mesh>

      {/* Belly (slightly lighter) */}
      <mesh position={[0, 1.0, -0.5]} castShadow>
        <sphereGeometry args={[0.6, 16, 16]} />
        <meshStandardMaterial color="#6D5043" roughness={0.8} />
      </mesh>

      {/* Head */}
      <mesh position={[0, 2.5, -0.3]} castShadow>
        <sphereGeometry args={[0.65, 16, 16]} />
        <meshStandardMaterial color={baseFurColor} roughness={0.8} />
      </mesh>

      {/* Snout */}
      <mesh position={[0, 2.3, -0.85]} castShadow>
        <sphereGeometry args={[0.3, 12, 12]} />
        <meshStandardMaterial color={darkFurColor} roughness={0.8} />
      </mesh>

      {/* Nose */}
      <mesh position={[0, 2.35, -1.1]}>
        <sphereGeometry args={[0.1, 8, 8]} />
        <meshStandardMaterial color={noseColor} roughness={0.3} />
      </mesh>

      {/* Left Eye - glows red when approaching */}
      <mesh position={[-0.25, 2.6, -0.8]}>
        <sphereGeometry args={[0.1, 8, 8]} />
        <meshStandardMaterial
          color={eyeColor}
          emissive={bearState === BearState.APPROACHING ? '#FF0000' : '#000000'}
          emissiveIntensity={bearState === BearState.APPROACHING ? 2 : 0}
        />
      </mesh>

      {/* Right Eye - glows red when approaching */}
      <mesh position={[0.25, 2.6, -0.8]}>
        <sphereGeometry args={[0.1, 8, 8]} />
        <meshStandardMaterial
          color={eyeColor}
          emissive={bearState === BearState.APPROACHING ? '#FF0000' : '#000000'}
          emissiveIntensity={bearState === BearState.APPROACHING ? 2 : 0}
        />
      </mesh>

      {/* Left Ear */}
      <mesh position={[-0.45, 3.0, -0.1]} castShadow>
        <sphereGeometry args={[0.2, 8, 8]} />
        <meshStandardMaterial color={baseFurColor} roughness={0.8} />
      </mesh>

      {/* Right Ear */}
      <mesh position={[0.45, 3.0, -0.1]} castShadow>
        <sphereGeometry args={[0.2, 8, 8]} />
        <meshStandardMaterial color={baseFurColor} roughness={0.8} />
      </mesh>

      {/* Front Left Leg */}
      <mesh position={[-0.5, 0.4, -0.3]} castShadow>
        <capsuleGeometry args={[0.2, 0.6, 8, 12]} />
        <meshStandardMaterial color={darkFurColor} roughness={0.8} />
      </mesh>

      {/* Front Right Leg */}
      <mesh position={[0.5, 0.4, -0.3]} castShadow>
        <capsuleGeometry args={[0.2, 0.6, 8, 12]} />
        <meshStandardMaterial color={darkFurColor} roughness={0.8} />
      </mesh>

      {/* Back Left Leg */}
      <mesh position={[-0.5, 0.4, 0.3]} castShadow>
        <capsuleGeometry args={[0.2, 0.6, 8, 12]} />
        <meshStandardMaterial color={darkFurColor} roughness={0.8} />
      </mesh>

      {/* Back Right Leg */}
      <mesh position={[0.5, 0.4, 0.3]} castShadow>
        <capsuleGeometry args={[0.2, 0.6, 8, 12]} />
        <meshStandardMaterial color={darkFurColor} roughness={0.8} />
      </mesh>

      {/* Tail (small bump) */}
      <mesh position={[0, 1.3, 0.9]} castShadow>
        <sphereGeometry args={[0.15, 8, 8]} />
        <meshStandardMaterial color={baseFurColor} roughness={0.8} />
      </mesh>
    </group>
  );
}
