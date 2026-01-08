import { useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Environment } from '@react-three/drei';
import * as THREE from 'three';

function CopperCoil({ position, isActive }: { position: [number, number, number]; isActive: boolean }) {
  const coilRef = useRef<THREE.Group>(null);
  const glowRef = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    if (coilRef.current && isActive) {
      coilRef.current.rotation.y += 0.02;
    }
    if (glowRef.current) {
      const intensity = isActive ? 0.5 + Math.sin(state.clock.elapsedTime * 4) * 0.3 : 0.1;
      (glowRef.current.material as THREE.MeshStandardMaterial).emissiveIntensity = intensity;
    }
  });

  return (
    <group position={position}>
      <group ref={coilRef}>
        {[0, 0.08, 0.16, 0.24, 0.32].map((y, i) => (
          <mesh key={i} position={[0, y - 0.16, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.4 - i * 0.02, 0.03, 8, 32]} />
            <meshStandardMaterial 
              color="#b45309" 
              metalness={0.9} 
              roughness={0.2}
            />
          </mesh>
        ))}
      </group>
      <mesh ref={glowRef} position={[0, 0, 0]}>
        <cylinderGeometry args={[0.5, 0.5, 0.4, 32]} />
        <meshStandardMaterial 
          color="#7c3aed" 
          emissive="#7c3aed" 
          emissiveIntensity={0.1}
          transparent
          opacity={0.3}
        />
      </mesh>
    </group>
  );
}

function RoadCoil({ position }: { position: [number, number, number] }) {
  const pulseRef = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    if (pulseRef.current) {
      const scale = 1 + Math.sin(state.clock.elapsedTime * 2) * 0.1;
      pulseRef.current.scale.set(scale, 1, scale);
      (pulseRef.current.material as THREE.MeshStandardMaterial).emissiveIntensity = 
        0.3 + Math.sin(state.clock.elapsedTime * 3) * 0.2;
    }
  });

  return (
    <group position={position}>
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.3, 0.5, 32]} />
        <meshStandardMaterial color="#7c3aed" metalness={0.7} roughness={0.3} />
      </mesh>
      <mesh ref={pulseRef} position={[0, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.2, 0.6, 32]} />
        <meshStandardMaterial 
          color="#a855f7" 
          emissive="#a855f7" 
          emissiveIntensity={0.3}
          transparent
          opacity={0.5}
        />
      </mesh>
    </group>
  );
}

function ElectricCar({ onChargingZone }: { onChargingZone: (charging: boolean) => void }) {
  const carRef = useRef<THREE.Group>(null);
  const coilRef = useRef<THREE.Mesh>(null);

  useFrame(() => {
    if (carRef.current) {
      carRef.current.position.x += 0.025;
      if (carRef.current.position.x > 4) {
        carRef.current.position.x = -4;
      }

      const inZone = Math.abs(carRef.current.position.x) < 1;
      onChargingZone(inZone);

      if (coilRef.current) {
        (coilRef.current.material as THREE.MeshStandardMaterial).emissiveIntensity = inZone ? 0.8 : 0.1;
      }
    }
  });

  return (
    <group ref={carRef} position={[-4, 0.25, 0]}>
      <mesh>
        <boxGeometry args={[1.4, 0.35, 0.7]} />
        <meshStandardMaterial color="#1e40af" metalness={0.8} roughness={0.2} />
      </mesh>
      <mesh position={[0, 0.22, 0]}>
        <boxGeometry args={[0.7, 0.28, 0.65]} />
        <meshStandardMaterial color="#1e3a8a" metalness={0.9} roughness={0.1} />
      </mesh>
      <mesh ref={coilRef} position={[0, -0.15, 0]} rotation={[0, 0, 0]}>
        <cylinderGeometry args={[0.25, 0.25, 0.05, 16]} />
        <meshStandardMaterial 
          color="#7c3aed" 
          emissive="#7c3aed" 
          emissiveIntensity={0.1}
        />
      </mesh>
      {[[-0.4, -0.18, 0.35], [-0.4, -0.18, -0.35], [0.4, -0.18, 0.35], [0.4, -0.18, -0.35]].map((pos, i) => (
        <mesh key={i} position={pos as [number, number, number]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.12, 0.12, 0.1, 16]} />
          <meshStandardMaterial color="#0f172a" />
        </mesh>
      ))}
    </group>
  );
}

function EnergyTransfer({ active }: { active: boolean }) {
  const beamsRef = useRef<THREE.Group>(null);

  useFrame((state) => {
    if (beamsRef.current) {
      beamsRef.current.rotation.y = state.clock.elapsedTime * 2;
      beamsRef.current.visible = active;
    }
  });

  return (
    <group ref={beamsRef} position={[0, 0.15, 0]}>
      {[0, 60, 120, 180, 240, 300].map((angle, i) => (
        <mesh key={i} position={[0, 0.1, 0]} rotation={[0, (angle * Math.PI) / 180, 0]}>
          <boxGeometry args={[0.02, 0.3, 0.5]} />
          <meshStandardMaterial 
            color="#a855f7" 
            emissive="#a855f7" 
            emissiveIntensity={1}
            transparent
            opacity={0.6}
          />
        </mesh>
      ))}
    </group>
  );
}

export default function WirelessChargingSimulation() {
  const [isCharging, setIsCharging] = useState(false);
  const [chargeLevel, setChargeLevel] = useState(45);

  const handleChargingZone = (charging: boolean) => {
    setIsCharging(charging);
    if (charging) {
      setChargeLevel(prev => Math.min(100, prev + 0.1));
    }
  };

  return (
    <div className="w-full h-[400px] rounded-2xl overflow-hidden glass glow-box relative">
      <Canvas camera={{ position: [3, 2.5, 4], fov: 50 }}>
        <ambientLight intensity={0.3} />
        <directionalLight position={[5, 5, 5]} intensity={1} />
        <pointLight position={[0, 2, 0]} intensity={0.8} color="#7c3aed" />

        <mesh position={[0, -0.1, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[10, 5]} />
          <meshStandardMaterial color="#1e293b" metalness={0.3} roughness={0.9} />
        </mesh>

        <RoadCoil position={[0, 0, 0]} />
        <CopperCoil position={[0, -0.3, 0]} isActive={isCharging} />
        <ElectricCar onChargingZone={handleChargingZone} />
        <EnergyTransfer active={isCharging} />

        <OrbitControls enableZoom={false} enablePan={false} maxPolarAngle={Math.PI / 2.2} />
        <Environment preset="night" />
      </Canvas>

      <div className="absolute top-4 right-4 px-3 py-1.5 rounded-lg glass">
        <div className="flex items-center gap-2">
          <span className="text-xs font-mono text-purple-400">
            Battery: {chargeLevel.toFixed(0)}%
          </span>
          <div className="w-16 h-2 bg-slate-700 rounded-full overflow-hidden">
            <div 
              className="h-full bg-gradient-to-r from-purple-500 to-violet-400 transition-all"
              style={{ width: `${chargeLevel}%` }}
            />
          </div>
        </div>
      </div>

      <div className="absolute bottom-4 left-4 px-3 py-1.5 rounded-lg glass">
        <span className={`text-xs font-medium ${isCharging ? 'text-purple-400' : 'text-muted-foreground'}`}>
          {isCharging ? '⚡ Wireless Charging Active' : 'Waiting for vehicle...'}
        </span>
      </div>
    </div>
  );
}
