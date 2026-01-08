import { useRef, useState, useEffect } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Environment } from '@react-three/drei';
import * as THREE from 'three';

function StreetLight({ position, isOn, intensity }: { position: [number, number, number]; isOn: boolean; intensity: number }) {
  const lightRef = useRef<THREE.PointLight>(null);
  const bulbRef = useRef<THREE.Mesh>(null);
  const coneRef = useRef<THREE.Mesh>(null);

  useFrame(() => {
    if (lightRef.current) {
      lightRef.current.intensity = isOn ? intensity * 2 : 0;
    }
    if (bulbRef.current) {
      (bulbRef.current.material as THREE.MeshStandardMaterial).emissiveIntensity = isOn ? intensity : 0;
    }
    if (coneRef.current) {
      (coneRef.current.material as THREE.MeshStandardMaterial).opacity = isOn ? intensity * 0.3 : 0;
    }
  });

  return (
    <group position={position}>
      <mesh position={[0, -1.5, 0]}>
        <cylinderGeometry args={[0.08, 0.1, 3, 8]} />
        <meshStandardMaterial color="#374151" metalness={0.8} roughness={0.3} />
      </mesh>
      
      <mesh position={[0, 0.1, 0]}>
        <boxGeometry args={[0.4, 0.15, 0.25]} />
        <meshStandardMaterial color="#1f2937" metalness={0.7} roughness={0.4} />
      </mesh>

      <mesh ref={bulbRef} position={[0, -0.05, 0]}>
        <sphereGeometry args={[0.1, 16, 16]} />
        <meshStandardMaterial 
          color="#fbbf24" 
          emissive="#fbbf24" 
          emissiveIntensity={0}
        />
      </mesh>

      <pointLight ref={lightRef} position={[0, -0.1, 0]} color="#fbbf24" intensity={0} distance={4} />

      <mesh ref={coneRef} position={[0, -1.2, 0]} rotation={[Math.PI, 0, 0]}>
        <coneGeometry args={[1.2, 2.2, 16, 1, true]} />
        <meshStandardMaterial 
          color="#fbbf24" 
          transparent
          opacity={0}
          side={THREE.DoubleSide}
        />
      </mesh>

      <mesh position={[0.15, 0.05, 0]}>
        <boxGeometry args={[0.08, 0.08, 0.06]} />
        <meshStandardMaterial color="#3b82f6" metalness={0.5} roughness={0.5} />
      </mesh>
    </group>
  );
}

function LightSensor({ position, ambientLight }: { position: [number, number, number]; ambientLight: number }) {
  const sensorRef = useRef<THREE.Mesh>(null);

  useFrame(() => {
    if (sensorRef.current) {
      (sensorRef.current.material as THREE.MeshStandardMaterial).emissiveIntensity = 
        ambientLight < 0.5 ? 0.8 : 0.2;
    }
  });

  return (
    <mesh ref={sensorRef} position={position}>
      <boxGeometry args={[0.1, 0.1, 0.1]} />
      <meshStandardMaterial 
        color="#22c55e" 
        emissive="#22c55e" 
        emissiveIntensity={0.2}
      />
    </mesh>
  );
}

function Sun({ timeOfDay }: { timeOfDay: number }) {
  const sunRef = useRef<THREE.Mesh>(null);
  const moonRef = useRef<THREE.Mesh>(null);

  const sunY = Math.sin(timeOfDay * Math.PI) * 3;
  const sunX = Math.cos(timeOfDay * Math.PI) * 4;
  const isDay = timeOfDay > 0.1 && timeOfDay < 0.9;

  return (
    <>
      <mesh ref={sunRef} position={[sunX, sunY + 1, -3]} visible={isDay}>
        <sphereGeometry args={[0.4, 16, 16]} />
        <meshStandardMaterial 
          color="#fbbf24" 
          emissive="#fbbf24" 
          emissiveIntensity={2}
        />
      </mesh>
      <mesh ref={moonRef} position={[-sunX, -sunY + 1, -3]} visible={!isDay}>
        <sphereGeometry args={[0.3, 16, 16]} />
        <meshStandardMaterial 
          color="#e2e8f0" 
          emissive="#94a3b8" 
          emissiveIntensity={0.5}
        />
      </mesh>
    </>
  );
}

function Road() {
  return (
    <group>
      <mesh position={[0, -3, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[12, 6]} />
        <meshStandardMaterial color="#1e293b" metalness={0.2} roughness={0.9} />
      </mesh>
      <mesh position={[0, -2.99, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.15, 5]} />
        <meshStandardMaterial color="#fbbf24" />
      </mesh>
      <mesh position={[0, -2.98, 1.8]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[10, 0.1]} />
        <meshStandardMaterial color="#475569" />
      </mesh>
      <mesh position={[0, -2.98, -1.8]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[10, 0.1]} />
        <meshStandardMaterial color="#475569" />
      </mesh>
    </group>
  );
}

export default function StreetLightSimulation() {
  const [timeOfDay, setTimeOfDay] = useState(0.2);
  const [isAuto, setIsAuto] = useState(true);

  useEffect(() => {
    if (!isAuto) return;
    const interval = setInterval(() => {
      setTimeOfDay(prev => (prev + 0.005) % 1);
    }, 50);
    return () => clearInterval(interval);
  }, [isAuto]);

  const ambientLight = Math.max(0, Math.sin(timeOfDay * Math.PI));
  const lightsOn = ambientLight < 0.4;
  const lightIntensity = lightsOn ? 1 - ambientLight : 0;

  const getTimeString = () => {
    const hours = Math.floor(timeOfDay * 24);
    const minutes = Math.floor((timeOfDay * 24 - hours) * 60);
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
  };

  return (
    <div className="w-full h-[400px] rounded-2xl overflow-hidden glass glow-box relative">
      <Canvas camera={{ position: [0, 2, 6], fov: 50 }}>
        <ambientLight intensity={ambientLight * 0.5 + 0.1} />
        <directionalLight 
          position={[Math.cos(timeOfDay * Math.PI) * 5, Math.sin(timeOfDay * Math.PI) * 5, 2]} 
          intensity={ambientLight * 0.8} 
          color="#fef3c7"
        />

        <Sun timeOfDay={timeOfDay} />
        <Road />

        {[-3, 0, 3].map((x, i) => (
          <group key={i}>
            <StreetLight position={[x, 0, 2]} isOn={lightsOn} intensity={lightIntensity} />
            <LightSensor position={[x + 0.2, 0.1, 2]} ambientLight={ambientLight} />
          </group>
        ))}

        <OrbitControls enableZoom={false} enablePan={false} maxPolarAngle={Math.PI / 2} />
        <Environment preset="night" />

        <mesh position={[0, 0, -4]}>
          <planeGeometry args={[20, 8]} />
          <meshStandardMaterial 
            color={ambientLight > 0.5 ? '#60a5fa' : '#0f172a'} 
            emissive={ambientLight > 0.5 ? '#3b82f6' : '#1e3a5f'}
            emissiveIntensity={0.2}
          />
        </mesh>
      </Canvas>

      <div className="absolute top-4 right-4 px-3 py-1.5 rounded-lg glass">
        <div className="flex items-center gap-3">
          <span className="text-xs font-mono text-amber-400">
            {getTimeString()}
          </span>
          <span className={`text-xs ${lightsOn ? 'text-amber-400' : 'text-muted-foreground'}`}>
            {lightsOn ? '💡 Lights ON' : '☀️ Lights OFF'}
          </span>
        </div>
      </div>

      <div className="absolute bottom-4 left-4 flex gap-2">
        <button
          onClick={() => setIsAuto(!isAuto)}
          className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
            isAuto ? 'bg-amber-500 text-black' : 'glass text-foreground'
          }`}
          data-testid="button-streetlight-auto"
        >
          {isAuto ? 'Auto ●' : 'Auto ○'}
        </button>
        <input
          type="range"
          min="0"
          max="1"
          step="0.01"
          value={timeOfDay}
          onChange={(e) => { setIsAuto(false); setTimeOfDay(parseFloat(e.target.value)); }}
          className="w-24 accent-amber-500"
          data-testid="slider-time"
        />
      </div>

      <div className="absolute bottom-4 right-4 px-3 py-1.5 rounded-lg glass">
        <span className="text-xs text-muted-foreground">
          Ambient: {(ambientLight * 100).toFixed(0)}%
        </span>
      </div>
    </div>
  );
}
