import { useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Environment } from '@react-three/drei';
import * as THREE from 'three';

function Windmill({ rotationSpeed }: { rotationSpeed: number }) {
  const bladesRef = useRef<THREE.Group>(null);
  const hubRef = useRef<THREE.Mesh>(null);

  useFrame(() => {
    if (bladesRef.current) {
      bladesRef.current.rotation.z += rotationSpeed * 0.02;
    }
  });

  return (
    <group position={[0, 0, 0]}>
      <mesh position={[0, -1.5, 0]}>
        <cylinderGeometry args={[0.15, 0.2, 3, 16]} />
        <meshStandardMaterial color="#1e3a5f" metalness={0.8} roughness={0.2} />
      </mesh>

      <mesh ref={hubRef} position={[0, 0.2, 0.2]}>
        <sphereGeometry args={[0.25, 16, 16]} />
        <meshStandardMaterial color="#0ea5e9" metalness={0.9} roughness={0.1} emissive="#0ea5e9" emissiveIntensity={0.3} />
      </mesh>

      <group ref={bladesRef} position={[0, 0.2, 0.3]}>
        {[0, 120, 240].map((angle, i) => (
          <mesh key={i} rotation={[0, 0, (angle * Math.PI) / 180]} position={[0, 0, 0]}>
            <boxGeometry args={[0.15, 1.8, 0.05]} />
            <meshStandardMaterial 
              color="#e2e8f0" 
              metalness={0.5} 
              roughness={0.3}
              side={THREE.DoubleSide}
            />
          </mesh>
        ))}
      </group>

      <mesh position={[0, -2.8, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[1.5, 32]} />
        <meshStandardMaterial color="#0f172a" metalness={0.5} roughness={0.8} />
      </mesh>
    </group>
  );
}

function Car({ position, direction }: { position: [number, number, number]; direction: number }) {
  const carRef = useRef<THREE.Group>(null);

  useFrame(() => {
    if (carRef.current) {
      carRef.current.position.x += direction * 0.03;
      if (carRef.current.position.x > 4) carRef.current.position.x = -4;
      if (carRef.current.position.x < -4) carRef.current.position.x = 4;
    }
  });

  return (
    <group ref={carRef} position={position} rotation={[0, direction > 0 ? 0 : Math.PI, 0]}>
      <mesh position={[0, 0, 0]}>
        <boxGeometry args={[0.8, 0.25, 0.4]} />
        <meshStandardMaterial color="#334155" metalness={0.8} roughness={0.2} />
      </mesh>
      <mesh position={[0, 0.15, 0]}>
        <boxGeometry args={[0.4, 0.2, 0.35]} />
        <meshStandardMaterial color="#1e293b" metalness={0.9} roughness={0.1} />
      </mesh>
      <mesh position={[0.2, -0.1, 0.2]}>
        <cylinderGeometry args={[0.08, 0.08, 0.05, 16]} />
        <meshStandardMaterial color="#0f172a" />
      </mesh>
      <mesh position={[0.2, -0.1, -0.2]}>
        <cylinderGeometry args={[0.08, 0.08, 0.05, 16]} />
        <meshStandardMaterial color="#0f172a" />
      </mesh>
      <mesh position={[-0.2, -0.1, 0.2]}>
        <cylinderGeometry args={[0.08, 0.08, 0.05, 16]} />
        <meshStandardMaterial color="#0f172a" />
      </mesh>
      <mesh position={[-0.2, -0.1, -0.2]}>
        <cylinderGeometry args={[0.08, 0.08, 0.05, 16]} />
        <meshStandardMaterial color="#0f172a" />
      </mesh>
    </group>
  );
}

function WindParticles({ active }: { active: boolean }) {
  const particlesRef = useRef<THREE.Points>(null);
  const particleCount = 100;

  const positions = new Float32Array(particleCount * 3);
  for (let i = 0; i < particleCount; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 8;
    positions[i * 3 + 1] = Math.random() * 3 - 2;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 4;
  }

  useFrame(() => {
    if (particlesRef.current && active) {
      const positionArray = particlesRef.current.geometry.attributes.position.array as Float32Array;
      for (let i = 0; i < particleCount; i++) {
        positionArray[i * 3] += 0.05;
        if (positionArray[i * 3] > 4) positionArray[i * 3] = -4;
      }
      particlesRef.current.geometry.attributes.position.needsUpdate = true;
    }
  });

  return (
    <points ref={particlesRef}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          args={[positions, 3]}
        />
      </bufferGeometry>
      <pointsMaterial size={0.03} color="#0ea5e9" transparent opacity={active ? 0.8 : 0.2} />
    </points>
  );
}

export default function WindmillSimulation() {
  const [isSimulating, setIsSimulating] = useState(true);

  return (
    <div className="w-full h-[400px] rounded-2xl overflow-hidden glass glow-box relative">
      <Canvas camera={{ position: [3, 2, 5], fov: 50 }}>
        <ambientLight intensity={0.3} />
        <directionalLight position={[5, 5, 5]} intensity={1} color="#ffffff" />
        <pointLight position={[0, 2, 0]} intensity={1} color="#0ea5e9" />

        <Windmill rotationSpeed={isSimulating ? 3 : 0} />
        <Car position={[-2, -2.6, 1]} direction={1} />
        <Car position={[2, -2.6, -1]} direction={-1} />
        <WindParticles active={isSimulating} />

        <mesh position={[0, -2.9, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[10, 6]} />
          <meshStandardMaterial color="#1e293b" metalness={0.3} roughness={0.8} />
        </mesh>

        <OrbitControls enableZoom={false} enablePan={false} maxPolarAngle={Math.PI / 2} />
        <Environment preset="night" />
      </Canvas>

      <div className="absolute bottom-4 left-4 flex gap-2">
        <button
          onClick={() => setIsSimulating(!isSimulating)}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
            isSimulating ? 'bg-primary text-primary-foreground' : 'glass text-foreground'
          }`}
          data-testid="button-windmill-toggle"
        >
          {isSimulating ? 'Stop' : 'Start'} Simulation
        </button>
      </div>

      <div className="absolute top-4 right-4 px-3 py-1.5 rounded-lg glass">
        <span className="text-xs font-mono text-primary">
          {isSimulating ? 'Generating: 2.4 kW' : 'Standby'}
        </span>
      </div>
    </div>
  );
}
