import { useRef, useState, useMemo, useEffect, memo } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Environment } from '@react-three/drei';
import * as THREE from 'three';
import { Card } from '@/components/ui/card';
import { Slider } from '@/components/ui/slider';
import { Label } from '@/components/ui/label';
import { Zap, Activity, Car as CarIcon, Radio } from 'lucide-react';
import { Car, VEHICLE_TYPES } from '@/components/VehicleModels';

// --- PHYSICAL CONSTANTS ---
const ROAD_LENGTH = 60;
const ROAD_WIDTH = 10;
const BUMP_WIDTH = 2.5; // Width of speed bump
const BUMP_HEIGHT = 0.15; // Height of raised bump
const TENG_LAYER_THICKNESS = 0.02; // Each TENG layer thickness

// Triboelectric material properties
const MATERIALS = {
    PDMS_PTFE: {
        name: 'PDMS/PTFE',
        surfaceChargeDensity: 45, // μC/m² max
        electronAffinity: 3.2, // eV difference
        relativePermittivity: 2.1,
        youngModulus: 2.5e6, // Pa (soft elastomer)
        description: 'Polydimethylsiloxane / Polytetrafluoroethylene'
    },
    NYLON_PTFE: {
        name: 'Nylon/PTFE',
        surfaceChargeDensity: 55,
        electronAffinity: 3.8,
        relativePermittivity: 2.3,
        youngModulus: 3.0e6,
        description: 'Nylon / Polytetrafluoroethylene'
    },
    PET_PDMS: {
        name: 'PET/PDMS',
        surfaceChargeDensity: 38,
        electronAffinity: 2.8,
        relativePermittivity: 2.0,
        youngModulus: 2.0e6,
        description: 'Polyethylene Terephthalate / PDMS'
    }
};

const EPSILON_0 = 8.854e-12; // Vacuum permittivity F/m

interface SimulationParams {
    material: keyof typeof MATERIALS;
    vehicleSpeed: number; // km/h
    trafficDensity: number; // vehicles per minute
    surfacePattern: number; // Nanostructure density (1-10)
}

interface TelemetryData {
    time: number;
    voltage: number;
    current: number;
    power: number;
    energy: number;
    carsOnRoad: number;
    isBumpActive: boolean;
}

interface CarState {
    id: number;
    x: number;
    lane: 0 | 1;
    speed: number;
    type: string;
}

interface BumpState {
    compression: number; // 0-1, how compressed
    velocity: number; // m/s, compression velocity
    chargeTop: number; // Surface charge density on top layer
    chargeBottom: number; // Surface charge density on bottom layer
    separation: number; // Current gap between layers (m)
}

// --- TENG SPEED BUMP COMPONENT ---
// --- TENG SPEED BUMP COMPONENT ---
const TENGBump = memo(function TENGBump({ compression, chargeTop, chargeBottom, separation }: BumpState) {
    const bumpRef = useRef<THREE.Group>(null);
    const topLayerRef = useRef<THREE.Mesh>(null);
    const bottomLayerRef = useRef<THREE.Mesh>(null);
    const stripeRefs = useRef<(THREE.Mesh | null)[]>([]);
    const frameCount = useRef(0);

    // Calculate curve radius for speed bump shape
    // R = (W^2 + 4H^2) / 8H
    const radius = useMemo(() => {
        return (Math.pow(BUMP_WIDTH, 2) + Math.pow(BUMP_HEIGHT, 2) * 4) / (8 * BUMP_HEIGHT);
    }, []);

    const { thetaStart, thetaLength } = useMemo(() => {
        const length = 2 * Math.asin(BUMP_WIDTH / (2 * radius));
        const start = Math.PI - length / 2;
        return { thetaStart: start, thetaLength: length };
    }, [radius]);

    // Offset to align top of cylinder with y=0 (relative to group)
    const yOffset = -radius;

    useFrame(() => {
        frameCount.current++;
        if (bumpRef.current && topLayerRef.current && bottomLayerRef.current) {
            // Animate compression (internal layers)
            const currentCompression = compression * BUMP_HEIGHT;
            bumpRef.current.position.y = -currentCompression * 0.5 - 0.05; // Slightly deeper

            // Visualize charge with emissive glow
            const chargeIntensity = Math.abs(chargeTop) / 45;
            (topLayerRef.current.material as THREE.MeshStandardMaterial).emissiveIntensity = chargeIntensity * 0.8;
            (bottomLayerRef.current.material as THREE.MeshStandardMaterial).emissiveIntensity = chargeIntensity * 0.8;

            // Update stripe materials less frequently
            if (frameCount.current % 2 === 0) {
                stripeRefs.current.forEach((stripe, i) => {
                    if (stripe) {
                        const isYellow = i % 2 === 0;
                        const material = stripe.material as THREE.MeshStandardMaterial;
                        if (isYellow) {
                            const newColor = compression > 0.05 ? 0x22d3ee : 0xfbbf24;
                            if (material.emissive.getHex() !== newColor) {
                                material.emissive.setHex(newColor);
                            }
                            material.emissiveIntensity = 0.6 + compression * 3.5;
                        }
                    }
                });
            }
        }
    });

    return (
        <group position={[0, -0.35, 0]}>
            {/* Main Bump Body (Rounded) */}
            <group position={[0, 0, 0]}>
                {/* Stripes as Cylindrical Segments */}
                {Array.from({ length: 12 }).map((_, i) => {
                    const stripeWidth = (ROAD_WIDTH * 0.9) / 12;
                    const z = -ROAD_WIDTH * 0.45 + i * stripeWidth + stripeWidth / 2;
                    const isYellow = i % 2 === 0;

                    return (
                        <mesh
                            key={i}
                            ref={(el) => (stripeRefs.current[i] = el)}
                            position={[0, yOffset, z]}
                            rotation={[Math.PI / 2, 0, 0]}
                            receiveShadow
                            castShadow
                        >
                            <cylinderGeometry args={[radius, radius, stripeWidth * 0.98, 64, 1, true, thetaStart, thetaLength]} />
                            <meshStandardMaterial
                                color={isYellow ? "#fbbf24" : "#1a1a1a"}
                                roughness={0.7}
                                metalness={0.2}
                                emissive={isYellow ? "#fbbf24" : "#000000"}
                                emissiveIntensity={isYellow ? 0.6 : 0}
                            />
                        </mesh>
                    );
                })}
            </group>

            {/* TENG Layer System (Internal) */}
            <group ref={bumpRef} position={[0, -0.05, 0]}>
                {/* Simplified internal layers hidden inside bump volume */}
                <mesh ref={topLayerRef} position={[0, separation / 2, 0]}>
                    <boxGeometry args={[BUMP_WIDTH * 0.6, 0.01, ROAD_WIDTH * 0.6]} />
                    <meshStandardMaterial color="#3b82f6" emissive="#60a5fa" transparent opacity={0.5} />
                </mesh>
                <mesh ref={bottomLayerRef} position={[0, -separation / 2, 0]}>
                    <boxGeometry args={[BUMP_WIDTH * 0.6, 0.01, ROAD_WIDTH * 0.6]} />
                    <meshStandardMaterial color="#ef4444" emissive="#f87171" transparent opacity={0.5} />
                </mesh>
            </group>

            {/* Electric field visualization */}
            {chargeTop > 0 && (
                <group position={[0, BUMP_HEIGHT / 2, 0]}>
                    {Array.from({ length: 12 }).map((_, i) => {
                        const angle = (i / 12) * Math.PI * 2;
                        const r = 1.0;
                        return (
                            <mesh key={i} position={[Math.cos(angle) * r, 0.5, Math.sin(angle) * r]}>
                                <sphereGeometry args={[0.05, 8, 8]} />
                                <meshBasicMaterial color="#fbbf24" transparent opacity={chargeTop / 100} />
                            </mesh>
                        )
                    })}
                </group>
            )}

            {/* Road studs */}
            {[-4, -3, -2].map((offset) => (
                <group key={offset} position={[offset, 0, 0]}>
                    <mesh position={[0, -0.13, -4.5]} receiveShadow>
                        <boxGeometry args={[0.2, 0.05, 0.2]} />
                        <meshStandardMaterial color="white" emissive="white" emissiveIntensity={0.5} />
                    </mesh>
                    <mesh position={[0, -0.13, 4.5]} receiveShadow>
                        <boxGeometry args={[0.2, 0.05, 0.2]} />
                        <meshStandardMaterial color="#ef4444" emissive="#ef4444" emissiveIntensity={0.5} />
                    </mesh>
                </group>
            ))}
        </group>
    );
});

// --- ROAD COMPONENT ---
const Road = memo(function Road() {
    return (
        <group position={[0, -0.5, 0]}>
            <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
                <planeGeometry args={[ROAD_LENGTH, ROAD_WIDTH]} />
                <meshStandardMaterial color="#334155" roughness={0.9} metalness={0.1} />
            </mesh>

            {Array.from({ length: Math.floor(ROAD_LENGTH / 4) }).map((_, i) => {
                const x = -ROAD_LENGTH / 2 + (i * 4) + 2;
                return (
                    <mesh key={i} position={[x, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                        <planeGeometry args={[2, 0.15]} />
                        <meshBasicMaterial color="white" transparent opacity={0.9} />
                    </mesh>
                );
            })}

            <mesh position={[0, 0.01, -ROAD_WIDTH / 2]} rotation={[-Math.PI / 2, 0, 0]}>
                <planeGeometry args={[ROAD_LENGTH, 0.3]} />
                <meshStandardMaterial color="#fbbf24" emissive="#fbbf24" emissiveIntensity={0.2} />
            </mesh>
            <mesh position={[0, 0.01, ROAD_WIDTH / 2]} rotation={[-Math.PI / 2, 0, 0]}>
                <planeGeometry args={[ROAD_LENGTH, 0.3]} />
                <meshStandardMaterial color="#fbbf24" emissive="#fbbf24" emissiveIntensity={0.2} />
            </mesh>

            <mesh position={[0, -0.02, -ROAD_WIDTH / 2 - 2.5]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
                <planeGeometry args={[ROAD_LENGTH, 5]} />
                <meshStandardMaterial color="#15803d" roughness={1} />
            </mesh>
            <mesh position={[0, -0.02, ROAD_WIDTH / 2 + 2.5]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
                <planeGeometry args={[ROAD_LENGTH, 5]} />
                <meshStandardMaterial color="#15803d" roughness={1} />
            </mesh>
        </group>
    );
});

// --- PHYSICS ENGINE ---
function PhysicsEngine({ params, onUpdate }: {
    params: SimulationParams;
    onUpdate: (data: TelemetryData) => void;
}) {
    const [cars, setCars] = useState<CarState[]>([]);
    const [bumpState, setBumpState] = useState<BumpState>({
        compression: 0,
        velocity: 0,
        chargeTop: 0,
        chargeBottom: 0,
        separation: 0.01 // 1cm initial gap
    });

    const carsRef = useRef<CarState[]>([]);
    const nextCarId = useRef(0);
    const lastSpawnTime = useRef(Date.now());
    const totalEnergy = useRef(0);
    const lastUpdateTime = useRef(Date.now());
    const bumpRef = useRef<BumpState>(bumpState);

    const material = MATERIALS[params.material];
    const patternFactor = params.surfacePattern / 10; // 0.1 to 1.0

    useEffect(() => {
        carsRef.current = cars;
    }, [cars]);

    useEffect(() => {
        bumpRef.current = bumpState;
    }, [bumpState]);

    useFrame((state, delta) => {
        const currentTime = Date.now();
        const spawnInterval = 60000 / params.trafficDensity;

        // Spawn cars
        if (currentTime - lastSpawnTime.current > spawnInterval) {
            const lane = (nextCarId.current % 2) as 0 | 1;
            const vehicleTypes = Object.values(VEHICLE_TYPES);
            const randomType = vehicleTypes[Math.floor(Math.random() * vehicleTypes.length)];

            setCars(prev => [...prev, {
                id: nextCarId.current++,
                x: lane === 0 ? -ROAD_LENGTH / 2 : ROAD_LENGTH / 2,
                lane: lane,
                speed: params.vehicleSpeed / 3.6,
                type: randomType
            }]);
            lastSpawnTime.current = currentTime;
        }

        // Move cars
        setCars(prev => prev.map(car => ({
            ...car,
            x: car.x + (car.lane === 0 ? car.speed : -car.speed) * delta
        })).filter(car => car.lane === 0 ? car.x < ROAD_LENGTH / 2 : car.x > -ROAD_LENGTH / 2));

        // TENG Physics Simulation
        const currentBump = { ...bumpRef.current };
        let isCarOnBump = false;
        let compressionForce = 0;

        carsRef.current.forEach(car => {
            const distanceToBump = Math.abs(car.x);
            // Check if car is on the bump (works for both lanes)
            if (distanceToBump < BUMP_WIDTH / 2) {
                isCarOnBump = true;
                const vehicleMass = 1500; // kg
                const weight = vehicleMass * 9.8;
                const contactFactor = Math.max(0, 1 - (distanceToBump / (BUMP_WIDTH / 2)));
                compressionForce += weight * contactFactor;
            }
        });

        if (isCarOnBump && compressionForce > 0) {
            // Contact phase - compression increases
            const targetCompression = Math.min(1, compressionForce / (material.youngModulus * 0.01));
            currentBump.compression = THREE.MathUtils.lerp(currentBump.compression, targetCompression, delta * 10);
            currentBump.velocity = (targetCompression - currentBump.compression) / delta;

            // Contact electrification - charge builds up
            const contactArea = BUMP_WIDTH * ROAD_WIDTH * 0.8 * patternFactor;
            const maxCharge = material.surfaceChargeDensity * contactArea * currentBump.compression;

            currentBump.chargeTop = THREE.MathUtils.lerp(currentBump.chargeTop, maxCharge, delta * 5);
            currentBump.chargeBottom = -currentBump.chargeTop;

            // Separation decreases under compression
            currentBump.separation = 0.01 * (1 - currentBump.compression * 0.8);

        } else {
            // Separation phase - layers separate
            currentBump.compression = THREE.MathUtils.lerp(currentBump.compression, 0, delta * 8);
            currentBump.velocity = -currentBump.compression / delta;

            // Separation increases as bump relaxes
            currentBump.separation = THREE.MathUtils.lerp(currentBump.separation, 0.01, delta * 8);

            // Charge decreases as layers separate (but slowly to model residual charge)
            currentBump.chargeTop = THREE.MathUtils.lerp(currentBump.chargeTop, 0, delta * 2);
            currentBump.chargeBottom = -currentBump.chargeTop;
        }

        // Calculate voltage using parallel-plate capacitor model
        const epsilon = EPSILON_0 * material.relativePermittivity;
        const area = BUMP_WIDTH * ROAD_WIDTH * 0.8;
        const capacitance = epsilon * area / Math.max(currentBump.separation, 0.001);
        const voltage = Math.abs(currentBump.chargeTop * 1e-6) / Math.max(capacitance, 1e-12);

        // Calculate current from dQ/dt (time-varying charge)
        const chargeDelta = currentBump.chargeTop - bumpRef.current.chargeTop;
        const current = Math.abs(chargeDelta * 1e-6 * area / Math.max(delta, 0.001));

        // Calculate power
        const power = voltage * current;

        // Accumulate energy
        totalEnergy.current += power * delta;

        setBumpState(currentBump);

        // Update telemetry
        if (currentTime - lastUpdateTime.current > 100) {
            onUpdate({
                time: currentTime,
                voltage: Math.min(voltage, 1000),
                current: Math.min(current * 1e6, 500),
                power: Math.min(power, 100),
                energy: totalEnergy.current,
                carsOnRoad: carsRef.current.length,
                isBumpActive: isCarOnBump && compressionForce > 0
            });
            lastUpdateTime.current = currentTime;
        }
    });



    return (
        <>
            <Road />
            <TENGBump {...bumpState} />
            {cars.map(car => {
                const laneZ = car.lane === 0 ? -1.5 : 1.5;

                // Calculate vertical position (go over bump)
                const dist = Math.abs(car.x);
                let yOffset = 0;
                if (dist < BUMP_WIDTH / 2) {
                    // Cosine curve for smooth transition
                    const norm = dist / (BUMP_WIDTH / 2); // 0 (center) to 1 (edge)
                    // Height = Max * 0.5 * (1 + cos(pi * norm))
                    // At center (norm=0): (1+1)*0.5 = 1 => Max height
                    // At edge (norm=1): (1-1)*0.5 = 0 => 0 height
                    yOffset = BUMP_HEIGHT * 0.5 * (1 + Math.cos(Math.PI * norm));
                }

                return (
                    <Car
                        key={car.id}
                        id={car.id}
                        x={car.x}
                        lane={car.lane}
                        isActive={false}
                        speedKmh={params.vehicleSpeed}
                        type={car.type}
                        position={[car.x, -0.5 + yOffset, laneZ]}
                    />
                );
            })}
        </>
    );
}

// --- MAIN COMPONENT ---
export default function TriboelectricSimulation() {
    const [params, setParams] = useState<SimulationParams>({
        material: 'PDMS_PTFE',
        vehicleSpeed: 30,
        trafficDensity: 45,
        surfacePattern: 7
    });

    const [telemetry, setTelemetry] = useState<TelemetryData[]>([]);
    const [stats, setStats] = useState({
        carsOnRoad: 0,
        isBumpActive: false
    });

    const handlePhysicsUpdate = useRef((data: TelemetryData) => {
        setTelemetry(prev => {
            const newData = [...prev, data];
            if (newData.length > 60) newData.shift();
            return newData;
        });

        setStats({
            carsOnRoad: data.carsOnRoad,
            isBumpActive: data.isBumpActive
        });
    }).current;

    const material = MATERIALS[params.material];

    return (
        <div className="flex flex-col gap-6 w-full min-h-[600px]">
            <div className="w-full h-[60vh] min-h-[400px] rounded-2xl overflow-hidden bg-gradient-to-b from-slate-900 to-blue-950 relative">
                <Canvas
                    shadows
                    camera={{ position: [0, 15, 25], fov: 50 }}
                    gl={{
                        antialias: true,
                        alpha: false,
                        powerPreference: 'high-performance'
                    }}
                    dpr={[1, 2]}
                    performance={{ min: 0.5 }}
                    frameloop="always"
                    style={{ width: '100%', height: '100%' }}
                >
                    <color attach="background" args={['#0f172a']} />
                    <ambientLight intensity={0.6} />
                    <directionalLight
                        position={[10, 20, 10]}
                        intensity={1.0}
                        castShadow
                        shadow-mapSize={[1024, 1024]}
                    />
                    <pointLight position={[0, 10, 0]} intensity={0.5} color="#22d3ee" />
                    <Environment preset="sunset" />
                    <OrbitControls
                        autoRotate={true}
                        autoRotateSpeed={0.5}
                        enablePan={true}
                        minDistance={10}
                        maxDistance={50}
                        maxPolarAngle={Math.PI / 2}
                        target={[0, 0, 0]}
                    />
                    <PhysicsEngine params={params} onUpdate={handlePhysicsUpdate} />
                </Canvas>
            </div>

            <div className="grid lg:grid-cols-3 gap-6">
                <Card className="p-6 bg-gradient-to-br from-slate-900/90 to-slate-800/90 border-slate-700">
                    <div className="flex items-center gap-3 mb-6">
                        <div className="p-2 bg-cyan-500/20 rounded-lg">
                            <Activity className="w-6 h-6 text-cyan-400" />
                        </div>
                        <div>
                            <h3 className="font-bold text-lg">TENG Controls</h3>
                            <p className="text-sm text-slate-400">Triboelectric parameters</p>
                        </div>
                    </div>

                    <div className="space-y-6">
                        <div className="space-y-3">
                            <div className="flex justify-between items-center">
                                <Label className="text-sm font-medium">Material Pair</Label>
                                <span className="text-sm bg-slate-800 px-2 py-1 rounded">{material.name}</span>
                            </div>
                            <select
                                value={params.material}
                                onChange={(e) => setParams(p => ({ ...p, material: e.target.value as keyof typeof MATERIALS }))}
                                className="w-full bg-slate-800 border-slate-700 rounded px-3 py-2 text-sm"
                            >
                                {Object.entries(MATERIALS).map(([key, mat]) => (
                                    <option key={key} value={key}>{mat.description}</option>
                                ))}
                            </select>
                        </div>

                        <div className="space-y-3">
                            <div className="flex justify-between items-center">
                                <Label className="text-sm font-medium">Vehicle Speed</Label>
                                <span className="text-sm bg-slate-800 px-2 py-1 rounded">{params.vehicleSpeed} km/h</span>
                            </div>
                            <Slider
                                value={[params.vehicleSpeed]}
                                min={20}
                                max={120}
                                step={10}
                                onValueChange={([v]) => setParams(p => ({ ...p, vehicleSpeed: v }))}
                            />
                        </div>

                        <div className="space-y-3">
                            <div className="flex justify-between items-center">
                                <Label className="text-sm font-medium">Traffic Density</Label>
                                <span className="text-sm bg-slate-800 px-2 py-1 rounded">{params.trafficDensity} cars/min</span>
                            </div>
                            <Slider
                                value={[params.trafficDensity]}
                                min={5}
                                max={60}
                                step={5}
                                onValueChange={([v]) => setParams(p => ({ ...p, trafficDensity: v }))}
                            />
                        </div>

                        <div className="space-y-3">
                            <div className="flex justify-between items-center">
                                <Label className="text-sm font-medium">Surface Nanostructure</Label>
                                <span className="text-sm bg-slate-800 px-2 py-1 rounded">Level {params.surfacePattern}</span>
                            </div>
                            <Slider
                                value={[params.surfacePattern]}
                                min={1}
                                max={10}
                                step={1}
                                onValueChange={([v]) => setParams(p => ({ ...p, surfacePattern: v }))}
                            />
                            <div className="text-xs text-slate-400">
                                Higher nanostructure density increases contact area
                            </div>
                        </div>
                    </div>
                </Card>

                <Card className="lg:col-span-2 p-6 bg-gradient-to-br from-slate-900/90 to-slate-800/90 border-slate-700">
                    <div className="flex items-center gap-3 mb-6">
                        <div className="p-2 bg-cyan-500/20 rounded-lg">
                            <Activity className="w-6 h-6 text-cyan-400" />
                        </div>
                        <div>
                            <h3 className="font-bold text-lg">Simulation Status</h3>
                            <p className="text-sm text-slate-400">Real-time activity</p>
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="bg-slate-800/50 p-6 rounded-lg">
                            <div className="flex items-center gap-3 mb-3">
                                <div className="p-2 bg-blue-500/20 rounded-lg">
                                    <CarIcon className="w-5 h-5 text-blue-400" />
                                </div>
                                <span className="text-sm text-slate-400">Cars on Road</span>
                            </div>
                            <div className="text-4xl font-bold text-blue-400">{stats.carsOnRoad}</div>
                        </div>

                        <div className="bg-slate-800/50 p-6 rounded-lg">
                            <div className="flex items-center gap-3 mb-3">
                                <div className="p-2 bg-green-500/20 rounded-lg">
                                    <Radio className={`w-5 h-5 ${stats.isBumpActive ? 'text-green-400' : 'text-slate-600'}`} />
                                </div>
                                <span className="text-sm text-slate-400">TENG Bump Status</span>
                            </div>
                            <div className={`text-4xl font-bold ${stats.isBumpActive ? 'text-green-400' : 'text-slate-600'}`}>
                                {stats.isBumpActive ? 'ACTIVE' : 'IDLE'}
                            </div>
                        </div>
                    </div>
                </Card>

            </div>
        </div>
    );
}
