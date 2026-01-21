

import { Card } from "../ui/card";
import { Slider } from "../ui/slider";
import { useState, useMemo } from "react";
import { Switch } from "../ui/switch";
import { Label } from "../ui/label";
import { Canvas } from "@react-three/fiber";
import { ACESFilmicToneMapping } from "three";
import { OrbitControls, PerspectiveCamera } from "@react-three/drei";
import { Zap, Gauge, Activity } from "lucide-react";

const VEHICLE_COLORS = ["#3b82f6", "#f59e0b", "#10b981", "#ef4444"];
const ROAD_LENGTH = 40;
const ROAD_WIDTH = 6;


import { useRef } from "react";
import { useFrame } from "@react-three/fiber";

function Vehicle({ progress, color, noiseLevel }: { progress: number; color: string; noiseLevel: number }) {
  // progress: 0 to 1, moves along the road
  const x = -ROAD_LENGTH / 2 + progress * ROAD_LENGTH;
  return (
    <group position={[x, 0.5, 0]}>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[2, 0.7, 1]} />
        <meshStandardMaterial color={color} />
      </mesh>
      <mesh position={[0.7, 0.5, 0]}>
        <boxGeometry args={[0.3, 0.2, 0.3]} />
        <meshStandardMaterial color="#ffe066" emissive="#ffe066" emissiveIntensity={noiseLevel / 120} />
      </mesh>
    </group>
  );
}



function CinematicRoad({ roadLength }: { roadLength: number }) {
  // Simple dark road with yellow edges and white lane lines, similar to PiezoelectricSimulation
  return (
    <group position={[0, -0.1, 0]}>
      {/* Main road surface */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[roadLength, ROAD_WIDTH, 50, 50]} />
        <meshStandardMaterial color="#222b3a" roughness={0.95} metalness={0.05} opacity={0.85} transparent />
      </mesh>
      {/* Lane markings */}
      {Array.from({ length: Math.floor(roadLength / 4) }).map((_, i) => {
        const x = -roadLength / 2 + (i * 4) + 2;
        return (
          <mesh key={i} position={[x, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[2, 0.15]} />
            <meshBasicMaterial color="white" transparent opacity={0.9} />
          </mesh>
        );
      })}
      {/* Road edges */}
      <mesh position={[0, 0.01, -ROAD_WIDTH / 2]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[roadLength, 0.3]} />
        <meshStandardMaterial color="#fbbf24" emissive="#fbbf24" emissiveIntensity={0.2} />
      </mesh>
      <mesh position={[0, 0.01, ROAD_WIDTH / 2]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[roadLength, 0.3]} />
        <meshStandardMaterial color="#fbbf24" emissive="#fbbf24" emissiveIntensity={0.2} />
      </mesh>
      {/* Grass */}
      <mesh position={[0, -0.02, -ROAD_WIDTH / 2 - 2.5]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[roadLength, 5]} />
        <meshStandardMaterial color="#15803d" roughness={1} />
      </mesh>
      <mesh position={[0, -0.02, ROAD_WIDTH / 2 + 2.5]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[roadLength, 5]} />
        <meshStandardMaterial color="#15803d" roughness={1} />
      </mesh>
    </group>
  );
}


import { Car, VEHICLE_TYPES } from "../VehicleModels";
import * as THREE from "three";

function RoadAndVehicle({ noiseLevel, vehicleSpeed, trafficDensity }: { noiseLevel: number; vehicleSpeed: number; trafficDensity: number }) {
  // Multi-car system similar to PiezoelectricSimulation
  const [cars, setCars] = useState<{ id: number, x: number, lane: 0 | 1, speed: number, type: string }[]>([]);
  const carsRef = useRef<typeof cars>(cars);
  const nextCarId = useRef(0);
  const lastSpawnTime = useRef(0);

  useMemo(() => { carsRef.current = cars; }, [cars]);

  useFrame((state, delta) => {
    const now = Date.now();
    const effectiveDelta = delta;
    // Spawn cars based on traffic density (vehicles/min)
    const spawnInterval = 60000 / trafficDensity;
    if (now - lastSpawnTime.current > spawnInterval) {
      const vehicleTypes = Object.values(VEHICLE_TYPES);
      const randomType = vehicleTypes[Math.floor(Math.random() * vehicleTypes.length)];
      const lane = (nextCarId.current % 2) as 0 | 1;
      setCars(prev => [
        ...prev,
        {
          id: nextCarId.current++,
          x: lane === 0 ? -ROAD_LENGTH / 2 : ROAD_LENGTH / 2,
          lane,
          speed: vehicleSpeed / 3.6,
          type: randomType
        }
      ]);
      lastSpawnTime.current = now;
    }
    // Move cars and filter out those that have left the road
    setCars(prev => prev
      .map(car => ({
        ...car,
        x: car.x + (car.lane === 0 ? car.speed : -car.speed) * effectiveDelta
      }))
      .filter(car => car.lane === 0 ? car.x < ROAD_LENGTH / 2 : car.x > -ROAD_LENGTH / 2)
    );
  });

  return (
    <group>
      <CinematicRoad roadLength={ROAD_LENGTH} />
      {cars.map(car => (
        <Car
          key={car.id}
          id={car.id}
          x={car.x}
          lane={car.lane}
          isActive={false}
          speedKmh={vehicleSpeed}
          type={car.type}
          position={[car.x, -0.15, car.lane === 0 ? -1.5 : 1.5]}
        />
      ))}
    </group>
  );
}



/**
 * -----------------------------
 * Noise Electric Generation Simulation
 * -----------------------------
 *
 * Physics Principles:
 * This simulation demonstrates the conversion of mechanical noise/vibration energy from vehicles into electrical energy using piezoelectric or similar transducer materials embedded in the road. When vehicles pass over the road, their weight and speed generate vibrations and noise, which are harvested by the transducers and converted into electrical power. The harvested energy can be used for roadside electronics, lighting, or even to slightly boost vehicle mileage in advanced systems.
 *
 * Key Physics Concepts:
 * - Piezoelectric Effect: Certain materials generate an electric charge in response to applied mechanical stress (vibration/noise).
 * - Energy Harvesting: Capturing ambient energy (here, from noise/vibration) and converting it to usable electrical power.
 * - Power/Energy Calculations: Power generated depends on noise level, vehicle speed, and traffic density. Mileage boost is calculated based on the ratio of harvested energy to the energy required to move a vehicle 1 km.
 *
 * About This Project Component:
 * This component visualizes a smart road segment with animated vehicles, real-time controls for noise, speed, and traffic, and a dashboard showing voltage, power, and realistic mileage boost. The simulation is for educational and demonstration purposes, not for engineering design.
 *
 * Usage:
 * - Adjust the sliders to change noise level, vehicle speed, and traffic density.
 * - Toggle the step-up converter to see the effect of voltage boosting electronics.
 * - Observe how the dashboard metrics respond in real time.
 *
 * Limitations:
 * - The formulas are simplified and use typical values for electric vehicles and piezoelectric output.
 * - Real-world systems would require more complex modeling and engineering.
 */

export default function NoiseElectricSimulation() {
  const [noiseLevel, setNoiseLevel] = useState(70); // dB
  const [vehicleSpeed, setVehicleSpeed] = useState(60); // km/h
  const [trafficDensity, setTrafficDensity] = useState(30); // vehicles/min
  const [stepUpEnabled, setStepUpEnabled] = useState(true); // Step-up converter toggle
  const [numDevices, setNumDevices] = useState(4); // Number of setups/devices per car (realistic: 1-8)


  // Output calculations (example formulas)
  const boostFactor = stepUpEnabled ? 1.8 : 1;
  const voltage = (noiseLevel * 0.08 * boostFactor).toFixed(2);
  // Power in mW (milliwatts)
  const power = (parseFloat(voltage) * trafficDensity * 0.02 * 1000).toFixed(2);
  // Realistic mileage boost calculation
  // Typical EV energy consumption (Wh/km)
  const energyConsumptionPerKm = 150; // Wh/km
  const powerW = parseFloat(power) / 1000; // mW to W
  const timePerKm = vehicleSpeed > 0 ? 1 / vehicleSpeed : 0; // hours to travel 1 km
  const harvestedWhPerKm = powerW * timePerKm; // Wh per km
  // Mileage boost increases with number of devices
  const totalHarvestedWhPerKm = harvestedWhPerKm * numDevices;
  const mileageBoost = (energyConsumptionPerKm > 0 ? (totalHarvestedWhPerKm / energyConsumptionPerKm) : 0).toFixed(6); // km/km, show more decimals

  return (
    <div className="flex flex-col gap-8 md:gap-10 w-full">
      {/* 3D Scene */}
      <div className="w-full h-[70vh] min-h-[500px] rounded-2xl overflow-hidden bg-gradient-to-b from-slate-950 via-blue-950 to-slate-900 relative shadow-2xl">
        <Canvas
          shadows
          gl={{
            antialias: true,
            toneMapping: ACESFilmicToneMapping,
            toneMappingExposure: 1.2
          }}
          style={{ width: '100%', height: '100%' }}
        >
          <color attach="background" args={["#0a0e1a"]} />
          <fog attach="fog" args={["#0a0e1a", 20, 50]} />
          {/* Cinematic lighting setup */}
          <ambientLight intensity={0.3} color="#b0c4de" />
          <directionalLight
            position={[15, 20, 10]}
            intensity={1.5}
            color="#ffd4a3"
            castShadow
            shadow-mapSize={[4096, 4096]}
            shadow-camera-left={-25}
            shadow-camera-right={25}
            shadow-camera-top={25}
            shadow-camera-bottom={-25}
            shadow-bias={-0.0001}
          />
          <directionalLight
            position={[-10, 10, -10]}
            intensity={0.8}
            color="#a3c4ff"
          />
          <pointLight position={[0, 5, 0]} intensity={0.5} color="#22d3ee" distance={15} />
          <hemisphereLight
            groundColor="#0a0e1a"
            color="#1a2332"
            intensity={0.4}
          />
          {/* Optionally add Environment preset if available */}
          {/* <Environment preset="night" /> */}
          <OrbitControls
            autoRotate={true}
            autoRotateSpeed={0.5}
            enableDamping
            dampingFactor={0.05}
            minDistance={8}
            maxDistance={35}
            maxPolarAngle={Math.PI / 2}
          />
          <PerspectiveCamera makeDefault position={[0, 10, 20]} fov={45} />
          <RoadAndVehicle noiseLevel={noiseLevel} vehicleSpeed={vehicleSpeed} trafficDensity={trafficDensity} />
        </Canvas>
      </div>
      {/* Controls & Dashboard */}
      <div className="grid lg:grid-cols-3 gap-6 w-full">
        {/* Controls */}
        <Card className="p-6 bg-gradient-to-br from-slate-900/90 to-slate-800/90 border-slate-700 backdrop-blur-sm min-h-[336px]">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-2 bg-cyan-500/20 rounded-lg">
              <Activity className="w-6 h-6 text-cyan-400" />
            </div>
            <h3 className="font-bold text-lg">Simulation Controls</h3>
          </div>
          <div className="space-y-6">
                        <div className="space-y-2">
                          <div className="flex justify-between items-center">
                            <Label>Number of Devices</Label>
                            <span className="text-sm font-mono">{numDevices}</span>
                          </div>
                          <Slider min={1} max={8} step={1} value={[numDevices]} onValueChange={([val]) => setNumDevices(val)} />
                        </div>
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <Label>Noise Level</Label>
                <span className="text-sm font-mono">{noiseLevel} dB</span>
              </div>
              <Slider min={50} max={120} step={1} value={[noiseLevel]} onValueChange={([val]) => setNoiseLevel(val)} />
            </div>
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <Label>Vehicle Speed</Label>
                <span className="text-sm font-mono">{vehicleSpeed} km/h</span>
              </div>
              <Slider min={10} max={120} step={1} value={[vehicleSpeed]} onValueChange={([val]) => setVehicleSpeed(val)} />
            </div>
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <Label>Traffic Density</Label>
                <span className="text-sm font-mono">{trafficDensity} v/min</span>
              </div>
              <Slider min={5} max={60} step={1} value={[trafficDensity]} onValueChange={([val]) => setTrafficDensity(val)} />
            </div>
            <div className="flex items-center gap-2 mt-2">
              <Switch id="stepup" checked={stepUpEnabled} onCheckedChange={setStepUpEnabled} />
              <Label htmlFor="stepup">Step-Up Converter</Label>
              <span className="text-xs text-muted-foreground">(Boosts voltage output)</span>
            </div>
          </div>
        </Card>
        <div className="lg:col-span-2 h-full">
          <Card className="p-6 bg-gradient-to-br from-slate-900/90 to-slate-800/90 border-slate-700 backdrop-blur-sm shadow-2xl flex flex-col min-w-[320px] h-full min-h-[336px]">
            <div className="flex items-center gap-3 mb-6">
              <div className="p-2 bg-green-500/20 rounded-lg">
                <Gauge className="w-6 h-6 text-green-400" />
              </div>
              <div>
                <h3 className="font-bold text-lg">Energy Harvesting</h3>
                <p className="text-sm text-slate-400">Real-time piezoelectric output</p>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div className="p-4 rounded-xl bg-slate-800/50 border border-slate-700 flex flex-col items-center justify-center text-center hover:bg-slate-800/80 transition-colors">
                <div className="text-slate-400 text-sm mb-1 uppercase tracking-wider font-semibold">Voltage Output</div>
                <div className="text-3xl font-bold text-cyan-400 font-mono">
                  {voltage}
                  <span className="text-lg text-slate-500 ml-1">V</span>
                </div>
              </div>
              <div className="p-4 rounded-xl bg-slate-800/50 border border-slate-700 flex flex-col items-center justify-center text-center hover:bg-slate-800/80 transition-colors">
                <div className="text-slate-400 text-sm mb-1 uppercase tracking-wider font-semibold">Power Generated</div>
                <div className="text-3xl font-bold text-emerald-400 font-mono">
                  {Math.round(parseFloat(power)).toLocaleString()}
                  <span className="text-lg text-slate-500 ml-1">mW</span>
                </div>
              </div>
              <div className="p-4 rounded-xl bg-slate-800/50 border border-slate-700 flex flex-col items-center justify-center text-center hover:bg-slate-800/80 transition-colors">
                <div className="text-slate-400 text-sm mb-1 uppercase tracking-wider font-semibold">Mileage Boost</div>
                <div className="text-3xl font-bold text-amber-400 font-mono">
                  {parseFloat(mileageBoost).toLocaleString(undefined, {minimumFractionDigits:4, maximumFractionDigits:4})}
                  <span className="text-lg text-slate-500 ml-1">km/km</span>
                </div>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
