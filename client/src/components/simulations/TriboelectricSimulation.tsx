import { useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Environment } from '@react-three/drei';
import * as THREE from 'three';

function SpeedBump({ position, isCompressed }: { position: [number, number, number]; isCompressed: boolean }) {
  const bumpRef = useRef<THREE.Mesh>(null);
  const energyRef = useRef<THREE.Mesh>(null);

  useFrame(() => {
    if (bumpRef.current) {
      bumpRef.current.scale.y = isCompressed ? 0.6 : 1;
    }
    if (energyRef.current) {
      (energyRef.current.material as THREE.MeshStandardMaterial).emissiveIntensity = isCompressed ? 2 : 0.2;
      energyRef.current.scale.setScalar(isCompressed ? 1.3 : 1);
    }
  });

  return (
    <group position={position}>
      <mesh ref={bumpRef}>
        <boxGeometry args={[1.5, 0.2, 2]} />
        <meshStandardMaterial color="#334155" metalness={0.5} roughness={0.6} />
      </mesh>
      <mesh position={[0, 0.12, 0]}>
        <boxGeometry args={[1.4, 0.03, 1.9]} />
        <meshStandardMaterial color="#fbbf24" metalness={0.3} roughness={0.4} />
      </mesh>
      <mesh ref={energyRef} position={[0, -0.15, 0]}>
        <boxGeometry args={[1.3, 0.05, 1.8]} />
        <meshStandardMaterial 
          color="#10b981" 
          emissive="#10b981" 
          emissiveIntensity={0.2}
          transparent
          opacity={0.9}
        />
      </mesh>
    </group>
  );
}

function NanoLayer() {
  return (
    <group position={[0, -0.4, 0]}>
      {[-1.5, 0, 1.5].map((z, i) => (
        <mesh key={i} position={[0, 0, z]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[2, 0.8]} />
          <meshStandardMaterial 
            color="#064e3b" 
            metalness={0.8} 
            roughness={0.2}
            transparent
            opacity={0.7}
          />
        </mesh>
      ))}
    </group>
  );
}

function Car({ onBumpHit }: { onBumpHit: () => void }) {
  const carRef = useRef<THREE.Group>(null);
  const wheelRefs = useRef<THREE.Mesh[]>([]);
  const lastBumpHit = useRef(false);

  useFrame(() => {
    if (carRef.current) {
      carRef.current.position.x += 0.03;
      if (carRef.current.position.x > 3) {
        carRef.current.position.x = -3;
        lastBumpHit.current = false;
      }

      const carX = carRef.current.position.x;
      const onBump = Math.abs(carX) < 0.8;
      
      carRef.current.position.y = onBump ? 0.45 : 0.3;
      carRef.current.rotation.z = onBump ? (carX < 0 ? 0.05 : -0.05) : 0;

      if (onBump && !lastBumpHit.current) {
        lastBumpHit.current = true;
        onBumpHit();
      }
      if (!onBump && Math.abs(carX) > 1) {
        lastBumpHit.current = false;
      }

      wheelRefs.current.forEach(wheel => {
        if (wheel) wheel.rotation.x += 0.1;
      });
    }
  });

  return (
    <group ref={carRef} position={[-3, 0.3, 0]}>
      <mesh>
        <boxGeometry args={[1.2, 0.35, 0.6]} />
        <meshStandardMaterial color="#374151" metalness={0.8} roughness={0.2} />
      </mesh>
      <mesh position={[0.1, 0.22, 0]}>
        <boxGeometry args={[0.6, 0.28, 0.55]} />
        <meshStandardMaterial color="#1f2937" metalness={0.9} roughness={0.1} />
      </mesh>
      <mesh position={[0.35, 0.1, 0]}>
        <boxGeometry args={[0.1, 0.15, 0.5]} />
        <meshStandardMaterial color="#ef4444" emissive="#ef4444" emissiveIntensity={0.3} />
      </mesh>
      <mesh position={[-0.45, 0.05, 0]}>
        <boxGeometry args={[0.1, 0.1, 0.4]} />
        <meshStandardMaterial color="#fbbf24" emissive="#fbbf24" emissiveIntensity={0.5} />
      </mesh>
      {[[-0.35, -0.18, 0.32], [-0.35, -0.18, -0.32], [0.35, -0.18, 0.32], [0.35, -0.18, -0.32]].map((pos, i) => (
        <mesh 
          key={i} 
          ref={(el) => { if (el) wheelRefs.current[i] = el; }}
          position={pos as [number, number, number]} 
          rotation={[0, 0, Math.PI / 2]}
        >
          <cylinderGeometry args={[0.12, 0.12, 0.1, 16]} />
          <meshStandardMaterial color="#0f172a" />
        </mesh>
      ))}
    </group>
  );
}

function EnergyParticles({ active }: { active: boolean }) {
  const particlesRef = useRef<THREE.Points>(null);
  const particleCount = 50;

  const positions = new Float32Array(particleCount * 3);
  for (let i = 0; i < particleCount; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 1.5;
    positions[i * 3 + 1] = Math.random() * 2;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 2;
  }

  useFrame(() => {
    if (particlesRef.current) {
      const positionArray = particlesRef.current.geometry.attributes.position.array as Float32Array;
      for (let i = 0; i < particleCount; i++) {
        if (active) {
          positionArray[i * 3 + 1] += 0.02;
          if (positionArray[i * 3 + 1] > 2) {
            positionArray[i * 3 + 1] = 0;
          }
        }
      }
      particlesRef.current.geometry.attributes.position.needsUpdate = true;
      (particlesRef.current.material as THREE.PointsMaterial).opacity = active ? 0.8 : 0.1;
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
      <pointsMaterial size={0.04} color="#10b981" transparent opacity={0.1} />
    </points>
  );
}

export default function TriboelectricSimulation() {
  const [isCompressed, setIsCompressed] = useState(false);
  const [energyOutput, setEnergyOutput] = useState(0);

  const handleBumpHit = () => {
    setIsCompressed(true);
    setEnergyOutput(prev => prev + 0.15);
    setTimeout(() => setIsCompressed(false), 300);
  };

  return (
    <div className="w-full h-[400px] rounded-2xl overflow-hidden glass glow-box relative">
      <Canvas camera={{ position: [4, 3, 4], fov: 50 }}>
        <ambientLight intensity={0.3} />
        <directionalLight position={[5, 5, 5]} intensity={1} />
        <pointLight position={[0, 2, 0]} intensity={0.8} color="#10b981" />

        <mesh position={[0, -0.5, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[8, 5]} />
          <meshStandardMaterial color="#1e293b" metalness={0.3} roughness={0.9} />
        </mesh>

        <SpeedBump position={[0, -0.3, 0]} isCompressed={isCompressed} />
        <NanoLayer />
        <Car onBumpHit={handleBumpHit} />
        <EnergyParticles active={isCompressed} />

        <OrbitControls enableZoom={false} enablePan={false} maxPolarAngle={Math.PI / 2.2} />
        <Environment preset="night" />
      </Canvas>

      <div className="absolute top-4 right-4 px-3 py-1.5 rounded-lg glass">
        <span className="text-xs font-mono text-emerald-400">
          TENG Output: {energyOutput.toFixed(2)} kWh
        </span>
      </div>

      <div className="absolute bottom-4 left-4 px-3 py-1.5 rounded-lg glass">
        <span className="text-xs text-muted-foreground">
          Speed bump compresses nanogenerators
        </span>
      </div>
    </div>
  );
}
