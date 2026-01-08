import { useRef, useState, useMemo } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Environment } from '@react-three/drei';
import * as THREE from 'three';

function PiezoSensor({ position, isActive }: { position: [number, number, number]; isActive: boolean }) {
  const meshRef = useRef<THREE.Mesh>(null);
  const glowRef = useRef<THREE.Mesh>(null);

  useFrame(() => {
    if (glowRef.current) {
      glowRef.current.scale.setScalar(isActive ? 1.5 : 1);
      (glowRef.current.material as THREE.MeshStandardMaterial).emissiveIntensity = isActive ? 0.8 : 0.1;
    }
    if (meshRef.current) {
      meshRef.current.position.y = isActive ? -0.02 : 0;
    }
  });

  return (
    <group position={position}>
      <mesh ref={meshRef}>
        <boxGeometry args={[0.4, 0.08, 0.4]} />
        <meshStandardMaterial 
          color={isActive ? '#0ea5e9' : '#334155'} 
          metalness={0.7} 
          roughness={0.3}
        />
      </mesh>
      <mesh ref={glowRef} position={[0, 0.05, 0]}>
        <boxGeometry args={[0.35, 0.02, 0.35]} />
        <meshStandardMaterial 
          color="#0ea5e9" 
          emissive="#0ea5e9" 
          emissiveIntensity={0.1}
          transparent
          opacity={0.8}
        />
      </mesh>
    </group>
  );
}

function Road() {
  return (
    <group>
      <mesh position={[0, -0.1, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[8, 4]} />
        <meshStandardMaterial color="#1e293b" metalness={0.3} roughness={0.9} />
      </mesh>
      <mesh position={[0, -0.09, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.1, 3]} />
        <meshStandardMaterial color="#fbbf24" />
      </mesh>
    </group>
  );
}

function MovingCar({ onSensorTrigger }: { onSensorTrigger: (index: number) => void }) {
  const carRef = useRef<THREE.Group>(null);
  const lastSensor = useRef(-1);

  useFrame(() => {
    if (carRef.current) {
      carRef.current.position.x += 0.04;
      if (carRef.current.position.x > 4) {
        carRef.current.position.x = -4;
        lastSensor.current = -1;
      }

      const sensorPositions = [-2.5, -1.5, -0.5, 0.5, 1.5, 2.5];
      const carX = carRef.current.position.x;
      
      sensorPositions.forEach((sensorX, index) => {
        if (Math.abs(carX - sensorX) < 0.3 && lastSensor.current !== index) {
          lastSensor.current = index;
          onSensorTrigger(index);
        }
      });
    }
  });

  return (
    <group ref={carRef} position={[-4, 0.2, 0.8]}>
      <mesh>
        <boxGeometry args={[1, 0.3, 0.5]} />
        <meshStandardMaterial color="#475569" metalness={0.8} roughness={0.2} />
      </mesh>
      <mesh position={[0.1, 0.2, 0]}>
        <boxGeometry args={[0.5, 0.25, 0.45]} />
        <meshStandardMaterial color="#334155" metalness={0.9} roughness={0.1} />
      </mesh>
      {[[-0.3, -0.15, 0.25], [-0.3, -0.15, -0.25], [0.3, -0.15, 0.25], [0.3, -0.15, -0.25]].map((pos, i) => (
        <mesh key={i} position={pos as [number, number, number]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.1, 0.1, 0.08, 16]} />
          <meshStandardMaterial color="#0f172a" />
        </mesh>
      ))}
    </group>
  );
}

function EnergyBeam({ sensorIndex, active }: { sensorIndex: number; active: boolean }) {
  const beamRef = useRef<THREE.Mesh>(null);
  const sensorPositions = [-2.5, -1.5, -0.5, 0.5, 1.5, 2.5];

  useFrame(() => {
    if (beamRef.current) {
      beamRef.current.scale.y = active ? 2 : 0;
      (beamRef.current.material as THREE.MeshStandardMaterial).opacity = active ? 0.6 : 0;
    }
  });

  return (
    <mesh ref={beamRef} position={[sensorPositions[sensorIndex], 0.5, 0]}>
      <cylinderGeometry args={[0.05, 0.15, 1, 8]} />
      <meshStandardMaterial color="#0ea5e9" transparent opacity={0} emissive="#0ea5e9" emissiveIntensity={2} />
    </mesh>
  );
}

export default function PiezoelectricSimulation() {
  const [activeSensors, setActiveSensors] = useState<boolean[]>([false, false, false, false, false, false]);
  const [totalEnergy, setTotalEnergy] = useState(0);

  const handleSensorTrigger = (index: number) => {
    setActiveSensors(prev => {
      const newState = [...prev];
      newState[index] = true;
      return newState;
    });
    setTotalEnergy(prev => prev + 0.05);

    setTimeout(() => {
      setActiveSensors(prev => {
        const newState = [...prev];
        newState[index] = false;
        return newState;
      });
    }, 200);
  };

  const sensorPositions: [number, number, number][] = useMemo(() => 
    [[-2.5, 0, 0], [-1.5, 0, 0], [-0.5, 0, 0], [0.5, 0, 0], [1.5, 0, 0], [2.5, 0, 0]], 
  []);

  return (
    <div className="w-full h-[400px] rounded-2xl overflow-hidden glass glow-box relative">
      <Canvas camera={{ position: [0, 4, 6], fov: 50 }}>
        <ambientLight intensity={0.3} />
        <directionalLight position={[5, 5, 5]} intensity={1} />
        <pointLight position={[0, 3, 0]} intensity={0.5} color="#0ea5e9" />

        <Road />
        
        {sensorPositions.map((pos, i) => (
          <PiezoSensor key={i} position={pos} isActive={activeSensors[i]} />
        ))}

        {activeSensors.map((active, i) => (
          <EnergyBeam key={i} sensorIndex={i} active={active} />
        ))}

        <MovingCar onSensorTrigger={handleSensorTrigger} />

        <OrbitControls enableZoom={false} enablePan={false} maxPolarAngle={Math.PI / 2.5} />
        <Environment preset="night" />
      </Canvas>

      <div className="absolute top-4 right-4 px-3 py-1.5 rounded-lg glass">
        <span className="text-xs font-mono text-cyan-400">
          Energy: {totalEnergy.toFixed(2)} kWh
        </span>
      </div>

      <div className="absolute bottom-4 left-4 px-3 py-1.5 rounded-lg glass">
        <span className="text-xs text-muted-foreground">
          Sensors pulse as vehicle passes
        </span>
      </div>
    </div>
  );
}
