import { useRef, useState, useMemo, useEffect, memo } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, PerspectiveCamera, Environment } from '@react-three/drei';
import * as THREE from 'three';
import { Card } from '@/components/ui/card';
import { Slider } from '@/components/ui/slider';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Activity, Gauge, Zap } from 'lucide-react';
import { Car, VEHICLE_TYPES } from '@/components/VehicleModels';

// --- CINEMATIC CONSTANTS ---
const ROAD_LENGTH = 40;
const ROAD_WIDTH = 6;
const SENSOR_DEPTH = 0.5;

// --- MATERIAL PROPERTIES ---
interface MaterialProperties {
    name: string;
    d33: number;
    g33: number;
    stiffness: number;
    dielectric: number;
    color: THREE.Color;
    emissiveColor: THREE.Color;
    particleColor: THREE.Color;
}

const MATERIALS: Record<string, MaterialProperties> = {
    PZT: {
        name: 'PZT (Lead Zirconate Titanate)',
        d33: 350e-12,
        g33: 25e-3,
        stiffness: 60e9,
        dielectric: 1500,
        color: new THREE.Color('#3b82f6'),
        emissiveColor: new THREE.Color('#60a5fa'),
        particleColor: new THREE.Color('#22d3ee')
    },
    Quartz: {
        name: 'Quartz',
        d33: 2.3e-12,
        g33: 50e-3,
        stiffness: 72e9,
        dielectric: 4.5,
        color: new THREE.Color('#f472b6'),
        emissiveColor: new THREE.Color('#fbcfe8'),
        particleColor: new THREE.Color('#ec4899')
    }
};

interface SimulationParams {
    material: keyof typeof MATERIALS;
    vehicleSpeed: number;
    trafficDensity: number;
    sensorDensity: number; // Sensors per 10 meters
    simSpeed: number;
}

interface TelemetryData {
    time: number;
    voltage: number;
    power: number;
    energy: number;
}

// --- CHARGE PARTICLES ---
function ChargeParticles({
    position,
    stress,
    material
}: {
    position: [number, number, number];
    stress: number;
    material: MaterialProperties;
}) {
    const particlesRef = useRef<THREE.Group>(null);
    const particleCount = 20;

    useFrame((state) => {
        if (!particlesRef.current || stress < 0.01) return;

        particlesRef.current.children.forEach((child, i) => {
            const mesh = child as THREE.Mesh;
            const mat = mesh.material as THREE.MeshBasicMaterial;

            // Smooth particle drift along polarization axis
            const drift = Math.sin(state.clock.elapsedTime * 2 + i) * stress * 0.1;
            const isPositive = i % 2 === 0;
            mesh.position.y = (isPositive ? 1 : -1) * drift;

            // Pulsing opacity with exponential easing
            const pulse = Math.pow(Math.sin(state.clock.elapsedTime * 3 + i), 2);
            mat.opacity = stress * pulse * 0.8;
        });
    });

    return (
        <group ref={particlesRef} position={position}>
            {Array.from({ length: particleCount }).map((_, i) => {
                const isPositive = i % 2 === 0;
                const angle = (i / particleCount) * Math.PI * 2;
                const radius = 0.1;

                return (
                    <mesh
                        key={i}
                        position={[
                            Math.cos(angle) * radius,
                            0,
                            Math.sin(angle) * radius
                        ]}
                    >
                        <sphereGeometry args={[0.01, 8, 8]} />
                        <meshBasicMaterial
                            color={isPositive ? '#22d3ee' : '#f43f5e'}
                            transparent
                            opacity={0}
                        />
                    </mesh>
                );
            })}
        </group>
    );
}

// --- ENERGY FLOW PARTICLES ---
function EnergyFlowPath({
    start,
    end,
    active
}: {
    start: [number, number, number];
    end: [number, number, number];
    active: boolean;
}) {
    const pathRef = useRef<THREE.Group>(null);
    const particleCountRef = useRef(10);

    useFrame((state, delta) => {
        if (!pathRef.current || !active) return;

        pathRef.current.children.forEach((child, i) => {
            const mesh = child as THREE.Mesh;
            const progress = (state.clock.elapsedTime * 0.5 + i * 0.1) % 1;

            // Curved spline path
            const curve = new THREE.CubicBezierCurve3(
                new THREE.Vector3(...start),
                new THREE.Vector3(start[0], start[1] + 2, start[2]),
                new THREE.Vector3(end[0], end[1] + 2, end[2]),
                new THREE.Vector3(...end)
            );

            const point = curve.getPoint(progress);
            mesh.position.copy(point);

            // Color shift from blue to green
            const mat = mesh.material as THREE.MeshBasicMaterial;
            mat.color.lerpColors(
                new THREE.Color('#3b82f6'),
                new THREE.Color('#22c55e'),
                progress
            );

            // Motion blur effect through opacity
            mat.opacity = Math.sin(progress * Math.PI) * 0.8;
        });
    });

    return (
        <group ref={pathRef}>
            {active && Array.from({ length: particleCountRef.current }).map((_, i) => (
                <mesh key={i}>
                    <sphereGeometry args={[0.05, 8, 8]} />
                    <meshBasicMaterial transparent opacity={0} />
                </mesh>
            ))}
        </group>
    );
}

// --- PIEZOELECTRIC SENSOR STRIP ---
const PiezoSensor = memo(function PiezoSensor({
    position,
    stress,
    material,
    showParticles
}: {
    position: [number, number, number];
    stress: number;
    material: MaterialProperties;
    showParticles: boolean;
}) {
    const meshRef = useRef<THREE.Mesh>(null);
    const glowRef = useRef<THREE.Mesh>(null);
    const deformationRef = useRef(0);

    useFrame((state, delta) => {
        if (!meshRef.current || !glowRef.current) return;

        // Smooth sinusoidal deformation
        const targetDeformation = stress * 0.15;
        deformationRef.current += (targetDeformation - deformationRef.current) * delta * 8;

        const scaleY = 1 - deformationRef.current;
        meshRef.current.scale.setY(scaleY);

        // Soft emissive bloom
        const mat = glowRef.current.material as THREE.MeshStandardMaterial;
        const targetIntensity = stress * 3;
        const currentIntensity = mat.emissiveIntensity;
        mat.emissiveIntensity += (targetIntensity - currentIntensity) * delta * 5;

        // Gentle opacity pulse
        mat.opacity = 0.05 + Math.sin(state.clock.elapsedTime * 2) * 0.05 + stress * 0.4;
    });

    return (
        <group position={position}>
            {/* Crystal structure - always visible, glows bright when compressed */}
            <mesh ref={meshRef} renderOrder={1}>
                <boxGeometry args={[1.0, 0.12, 1.0]} />
                <meshStandardMaterial
                    color={stress > 0.1 ? material.emissiveColor : material.color}
                    transparent
                    opacity={0.15}
                    metalness={0.4}
                    roughness={0.15}
                    envMapIntensity={0.8}
                    emissive={stress > 0.05 ? material.emissiveColor : material.color}
                    emissiveIntensity={stress > 0.05 ? stress * 6 : 0.3}
                    side={THREE.DoubleSide}
                    depthWrite={false}
                />
            </mesh>

            {/* Emissive core - bright glow when compressed */}
            <mesh ref={glowRef} position={[0, 0.06, 0]} renderOrder={2}>
                <boxGeometry args={[0.75, 0.08, 0.75]} />
                <meshStandardMaterial
                    color={material.emissiveColor}
                    emissive={material.emissiveColor}
                    emissiveIntensity={2.0 + stress * 8} // Base glow 2.0, up to 10 when compressed
                    transparent
                    opacity={0.9 + stress * 0.1}
                    side={THREE.DoubleSide}
                    depthWrite={false}
                />
            </mesh>

            {/* Charge particles */}
            {showParticles && stress > 0.05 && (
                <ChargeParticles
                    position={[0, 0.2, 0]}
                    stress={stress}
                    material={material}
                />
            )}

            {/* Electric field lines */}
            {stress > 0.1 && (
                <group>
                    {[-0.2, 0, 0.2].map((x, i) => (
                        <mesh key={i} position={[x, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
                            <cylinderGeometry args={[0.01, 0.01, 0.3, 8]} />
                            <meshBasicMaterial
                                color={material.particleColor}
                                transparent
                                opacity={stress * Math.sin(Date.now() * 0.002 + i) * 0.5}
                            />
                        </mesh>
                    ))}
                </group>
            )}
        </group>
    );
});

// --- ENHANCED ROAD ---
const CinematicRoad = memo(function CinematicRoad({ roadLength }: { roadLength: number }) {
    const roadRef = useRef<THREE.Mesh>(null);

    // Create asphalt texture (procedural)
    const roadTexture = useMemo(() => {
        const canvas = document.createElement('canvas');
        canvas.width = 512;
        canvas.height = 512;
        const ctx = canvas.getContext('2d')!;

        // Base asphalt color
        ctx.fillStyle = '#334155';
        ctx.fillRect(0, 0, 512, 512);

        // Add noise for roughness
        for (let i = 0; i < 5000; i++) {
            const x = Math.random() * 512;
            const y = Math.random() * 512;
            const brightness = Math.random() * 50;
            ctx.fillStyle = `rgba(${brightness}, ${brightness}, ${brightness}, 0.3)`;
            ctx.fillRect(x, y, 2, 2);
        }

        const texture = new THREE.CanvasTexture(canvas);
        texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
        texture.repeat.set(roadLength / 4, ROAD_WIDTH / 4);

        return texture;
    }, [roadLength]);

    return (
        <group position={[0, -SENSOR_DEPTH, 0]}>
            {/* Main road surface with micro-detail */}
            <mesh ref={roadRef} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
                <planeGeometry args={[roadLength, ROAD_WIDTH, 50, 50]} />
                <meshStandardMaterial
                    map={roadTexture}
                    roughness={0.95}
                    metalness={0.05}
                    envMapIntensity={0.2}
                    transparent
                    opacity={0.7}
                    depthWrite={false}
                />
            </mesh>

            {/* Lane markings */}
            {Array.from({ length: Math.floor(roadLength / 4) }).map((_, i) => {
                const x = -roadLength / 2 + (i * 4) + 2;
                return (
                    <mesh
                        key={i}
                        position={[x, 0.01, 0]}
                        rotation={[-Math.PI / 2, 0, 0]}
                    >
                        <planeGeometry args={[2, 0.15]} />
                        <meshBasicMaterial
                            color="white"
                            transparent
                            opacity={0.9}
                        />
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
});

// --- PHYSICS ENGINE WITH MULTIPLE CARS ---
function PhysicsEngine({
    params,
    onUpdate
}: {
    params: SimulationParams;
    onUpdate: (voltage: number, power: number, energy: number) => void;
}) {
    const sensorsRef = useRef<{ pos: THREE.Vector3, stress: number }[]>([]);
    // Use state for cars to ensure smooth rendering like TriboelectricSimulation
    const [cars, setCars] = useState<{ id: number, x: number, lane: 0 | 1, speed: number, type: string }[]>([]);
    const carsRef = useRef<{ id: number, x: number, lane: 0 | 1, speed: number, type: string }[]>([]);
    const nextCarId = useRef(0);
    const lastSpawnTime = useRef(0);
    const energyRef = useRef(0);
    const lastUpdateRef = useRef(0);

    // Sync ref for physics calculations
    useEffect(() => {
        carsRef.current = cars;
    }, [cars]);

    // Initialize sensors based on density parameter - two rows for each lane
    useEffect(() => {
        sensorsRef.current = [];
        // Evenly divide the road: Equal spacing between sensors and edges
        const totalSensors = Math.max(2, Math.round((ROAD_LENGTH / 10) * params.sensorDensity));
        const gap = ROAD_LENGTH / (totalSensors + 1);

        for (let i = 0; i < totalSensors; i++) {
            const xPos = -ROAD_LENGTH / 2 + gap * (i + 1);

            // Left lane sensors (lane 0)
            sensorsRef.current.push({
                pos: new THREE.Vector3(xPos, -SENSOR_DEPTH - 0.3, -1.5),
                stress: 0
            });
            // Right lane sensors (lane 1)
            sensorsRef.current.push({
                pos: new THREE.Vector3(xPos, -SENSOR_DEPTH - 0.3, 1.5),
                stress: 0
            });
        }
    }, [params.sensorDensity]);

    useFrame((state, delta) => {
        const material = MATERIALS[params.material];
        const currentTime = Date.now();

        // Spawn cars based on traffic density
        const effectiveDelta = delta * params.simSpeed;

        // Spawn cars based on traffic density
        const spawnInterval = (60000 / params.trafficDensity) / params.simSpeed; // Adjust for sim speed
        if (currentTime - lastSpawnTime.current > spawnInterval) {
            const vehicleTypes = Object.values(VEHICLE_TYPES);
            const randomType = vehicleTypes[Math.floor(Math.random() * vehicleTypes.length)];

            const lane = (nextCarId.current % 2) as 0 | 1;
            setCars(prev => [...prev, {
                id: nextCarId.current++,
                x: lane === 0 ? -ROAD_LENGTH / 2 : ROAD_LENGTH / 2,
                lane: lane,
                speed: params.vehicleSpeed / 3.6,
                type: randomType
            }]);
            lastSpawnTime.current = currentTime;
        }

        // Move cars and filter
        setCars(prev => prev.map(car => ({
            ...car,
            x: car.x + (car.lane === 0 ? car.speed : -car.speed) * effectiveDelta
        })).filter(car => car.lane === 0 ? car.x < ROAD_LENGTH / 2 : car.x > -ROAD_LENGTH / 2));

        // Use ref for physics updates to avoid dependency cycles, but render uses state
        // Calculating interactions based on LATEST positions (from state update roughly)
        // For physics, we can use the carsRef which is synced via useEffect, or just use the local calculation
        // Since we just updated state, we can't observe it immediately in this frame.
        // But for visual smoothness, state update is key. 
        // For physics, we can iterate the previous known state or wait. 
        // Let's use the local derived positions for physics to be accurate to the frame.

        // Calculate sensor stress from all cars (using current positions)
        let totalVoltage = 0;
        let totalPower = 0;

        // Reset all sensor stress
        sensorsRef.current.forEach(sensor => sensor.stress = 0);

        // Check each car's effect on sensors
        // We use carsRef.current which holds the rendered cars from last commit
        // Or better, we can approximate physics using the positions we just calculated?
        // Actually, carsRef.current is updated in useEffect([cars]). 
        // So it lags by one render. This is acceptable for 60fps simulation physics.

        carsRef.current.forEach(car => {
            const carLaneZ = car.lane === 0 ? -1.5 : 1.5; // Match car lane position

            sensorsRef.current.forEach(sensor => {
                const distanceX = Math.abs(sensor.pos.x - car.x);
                const distanceZ = Math.abs(sensor.pos.z - carLaneZ);

                // Only affect sensors in the same lane
                if (distanceX < 2 && distanceZ < 0.5) {
                    // Smooth Gaussian-like falloff
                    const influence = Math.exp(-Math.pow(distanceX / 1, 2));
                    sensor.stress = Math.max(sensor.stress, influence); // Take max if multiple cars

                    // Physics calculations
                    const force = 1500 * 9.8 / 4; // Car weight distributed
                    const stressPa = force * influence / 0.01;
                    const voltage = material.g33 * stressPa * 0.01;
                    const current = 0.01 * material.d33 * stressPa * car.speed * 1e6;

                    totalVoltage += voltage;
                    totalPower += voltage * current / 1000;
                }
            });
        });

        // Smooth decay for sensors not under stress
        sensorsRef.current.forEach(sensor => {
            if (sensor.stress < 0.1) {
                sensor.stress *= 0.95;
            }
        });

        energyRef.current += totalPower * delta / 3600;

        // Throttle telemetry updates to avoid excessive React renders upstream
        if (currentTime - lastUpdateRef.current > 100) {
            onUpdate(totalVoltage, totalPower, energyRef.current);
            lastUpdateRef.current = currentTime;
        }
    });

    return (
        <group>
            {/* Transparent cutaway/substrate layer */}
            <mesh position={[0, -SENSOR_DEPTH - 0.15, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                <planeGeometry args={[ROAD_LENGTH, ROAD_WIDTH]} />
                <meshStandardMaterial
                    color="#2d3748"
                    transparent
                    opacity={0.4}
                    side={THREE.DoubleSide}
                    depthWrite={false}
                />
            </mesh>

            {/* Sensor grid */}
            {sensorsRef.current.map((sensor, i) => (
                <PiezoSensor
                    key={i}
                    position={[sensor.pos.x, sensor.pos.y, sensor.pos.z]}
                    stress={sensor.stress}
                    material={MATERIALS[params.material]}
                    showParticles={false}
                />
            ))}

            {/* Render all cars using State */}
            {cars.map(car => {
                const laneZ = car.lane === 0 ? -1.5 : 1.5;
                return (
                    <Car
                        key={car.id}
                        id={car.id}
                        x={car.x}
                        lane={car.lane}
                        isActive={false}
                        speedKmh={params.vehicleSpeed}
                        type={car.type}
                        position={[car.x, -0.5, laneZ]}
                    />
                );
            })}

            <CinematicRoad roadLength={ROAD_LENGTH} />
        </group>
    );
}

// --- MAIN COMPONENT ---
export default function PiezoelectricSimulation({ simSpeed }: { simSpeed?: number }) {
    const [params, setParams] = useState<SimulationParams>({
        material: 'PZT',
        vehicleSpeed: 30,
        trafficDensity: 45,
        sensorDensity: 3,
        simSpeed: 1
    });

    const [telemetry, setTelemetry] = useState<TelemetryData[]>([]);
    const [stats, setStats] = useState({
        voltage: 0,
        power: 0,
        energy: 0
    });

    // Sync external simSpeed prop
    useEffect(() => {
        if (simSpeed !== undefined) {
            setParams(p => ({ ...p, simSpeed }));
        }
    }, [simSpeed]);

    const handleUpdate = useRef((voltage: number, power: number, energy: number) => {
        setStats({ voltage, power, energy });

        setTelemetry(prev => {
            const newData = [...prev, {
                time: Date.now(),
                voltage: parseFloat(voltage.toFixed(2)),
                power: parseFloat(power.toFixed(2)),
                energy: parseFloat(energy.toFixed(4))
            }];
            if (newData.length > 60) newData.shift();
            return newData;
        });
    }).current;

    return (
        <div className="flex flex-col gap-6 w-full min-h-[600px]">
            {/* 3D Cinematic Viewport */}
            <div className="w-full h-[70vh] min-h-[500px] rounded-2xl overflow-hidden bg-gradient-to-b from-slate-950 via-blue-950 to-slate-900 relative shadow-2xl">
                <Canvas
                    shadows
                    gl={{
                        antialias: true,
                        toneMapping: THREE.ACESFilmicToneMapping,
                        toneMappingExposure: 1.2
                    }}
                    style={{ width: '100%', height: '100%' }}
                >
                    <color attach="background" args={['#0a0e1a']} />
                    <fog attach="fog" args={['#0a0e1a', 20, 50]} />

                    {/* Cinematic lighting setup */}
                    <ambientLight intensity={0.3} color="#b0c4de" />

                    {/* Warm key light */}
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

                    {/* Cool rim light */}
                    <directionalLight
                        position={[-10, 10, -10]}
                        intensity={0.8}
                        color="#a3c4ff"
                    />

                    {/* Accent lights */}
                    <pointLight position={[0, 5, 0]} intensity={0.5} color="#22d3ee" distance={15} />
                    <hemisphereLight
                        groundColor="#0a0e1a"
                        color="#1a2332"
                        intensity={0.4}
                    />

                    <Environment preset="night" />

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

                    <PhysicsEngine params={params} onUpdate={handleUpdate} />
                </Canvas>
            </div>



            {/* Controls & Dashboard */}
            <div className="grid lg:grid-cols-3 gap-6">
                {/* Controls */}
                <Card className="p-6 bg-gradient-to-br from-slate-900/90 to-slate-800/90 border-slate-700 backdrop-blur-sm">
                    <div className="flex items-center gap-3 mb-6">
                        <div className="p-2 bg-cyan-500/20 rounded-lg">
                            <Activity className="w-6 h-6 text-cyan-400" />
                        </div>
                        <h3 className="font-bold text-lg">Simulation Controls</h3>
                    </div>

                    <div className="space-y-6">
                        <div className="space-y-2">
                            <Label>Material</Label>
                            <Select
                                value={params.material}
                                onValueChange={(v) => setParams(p => ({ ...p, material: v as 'PZT' | 'Quartz' }))}
                            >
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="PZT">PZT (High Power)</SelectItem>
                                    <SelectItem value="Quartz">Quartz (Durable)</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="space-y-2">
                            <div className="flex justify-between">
                                <Label>Vehicle Speed</Label>
                                <span className="text-sm font-mono">{params.vehicleSpeed} km/h</span>
                            </div>
                            <Slider
                                value={[params.vehicleSpeed]}
                                min={20}
                                max={120}
                                step={10}
                                onValueChange={([v]) => setParams(p => ({ ...p, vehicleSpeed: v }))}
                            />
                        </div>

                        <div className="space-y-2">
                            <div className="flex justify-between">
                                <Label>Traffic Density</Label>
                                <span className="text-sm font-mono">{params.trafficDensity} v/min</span>
                            </div>
                            <Slider
                                value={[params.trafficDensity]}
                                min={5}
                                max={60}
                                step={5}
                                onValueChange={([v]) => setParams(p => ({ ...p, trafficDensity: v }))}
                            />
                        </div>

                        <div className="space-y-2">
                            <div className="flex justify-between">
                                <Label>Sensor Density</Label>
                                <span className="text-sm font-mono">{params.sensorDensity}/10m</span>
                            </div>
                            <Slider
                                value={[params.sensorDensity]}
                                min={1}
                                max={8}
                                step={1}
                                onValueChange={([v]) => setParams(p => ({ ...p, sensorDensity: v }))}
                            />
                        </div>


                    </div>
                </Card>

                {/* Energy Performance Stats */}
                <Card className="lg:col-span-2 p-6 bg-gradient-to-br from-slate-900/90 to-slate-800/90 border-slate-700 backdrop-blur-sm shadow-2xl">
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
                                {stats.voltage.toFixed(2)}
                                <span className="text-lg text-slate-500 ml-1">V</span>
                            </div>
                        </div>

                        <div className="p-4 rounded-xl bg-slate-800/50 border border-slate-700 flex flex-col items-center justify-center text-center hover:bg-slate-800/80 transition-colors">
                            <div className="text-slate-400 text-sm mb-1 uppercase tracking-wider font-semibold">Power Generated</div>
                            <div className="text-3xl font-bold text-emerald-400 font-mono">
                                {stats.power.toFixed(2)}
                                <span className="text-lg text-slate-500 ml-1">mW</span>
                            </div>
                        </div>

                        <div className="p-4 rounded-xl bg-slate-800/50 border border-slate-700 flex flex-col items-center justify-center text-center hover:bg-slate-800/80 transition-colors">
                            <div className="text-slate-400 text-sm mb-1 uppercase tracking-wider font-semibold">Total Energy</div>
                            <div className="text-3xl font-bold text-amber-400 font-mono">
                                {stats.energy.toFixed(2)}
                                <span className="text-lg text-slate-500 ml-1">mWh</span>
                            </div>
                        </div>
                    </div>
                </Card>
            </div >
        </div >
    );
}