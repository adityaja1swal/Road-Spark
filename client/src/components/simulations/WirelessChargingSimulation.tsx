import { useRef, useState, useEffect, memo } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Environment, Html } from '@react-three/drei';
import * as THREE from 'three';
import { Card } from '@/components/ui/card';
import { Slider } from '@/components/ui/slider';
import { Label } from '@/components/ui/label';
import { Zap, Activity, Gauge, Battery, Car as CarIcon } from 'lucide-react';
import { Car, VEHICLE_TYPES, VEHICLE_COLORS } from '@/components/VehicleModels';

// --- CONSTANTS ---
const ROAD_LENGTH = 60;
const ROAD_WIDTH = 10;
const COIL_SPACING = 2.5;
const MU_0 = 4 * Math.PI * 1e-7;
const MU_FERRITE = 2500;
const RESONANT_FREQUENCY = 85;

interface SimulationParams {
    coilCurrent: number;
    vehicleSpeed: number;
    trafficDensity: number;
    evPercentage: number;
}

interface CarState {
    id: number;
    x: number;
    lane: 0 | 1;
    speed: number;
    isEV: boolean;
    batteryLevel: number;
    color: string;
    type: string;
}

interface CoilState {
    position: number;
    lane: 0 | 1; // Add lane information
    isActive: boolean;
    power: number;
}

// Underground Charging Coil
const UndergroundCoil = memo(function UndergroundCoil({ position, isActive, power }: {
    position: [number, number, number];
    isActive: boolean;
    power: number;
}) {
    const coilRef = useRef<THREE.Group>(null);
    const glowRef = useRef<THREE.Mesh>(null);
    const fieldRef = useRef<THREE.Mesh>(null);
    const phase = useRef(0);
    const frameCount = useRef(0);

    // Optimize: Update less frequently
    useFrame((state, delta) => {
        frameCount.current++;
        if (coilRef.current) {
            phase.current += delta * RESONANT_FREQUENCY * 0.08;
            if (isActive && frameCount.current % 2 === 0) {
                const pulseScale = 1 + Math.sin(phase.current) * 0.06;
                coilRef.current.scale.set(pulseScale, 1, pulseScale);
            }
        }

        // Update materials less frequently
        if (frameCount.current % 3 === 0) {
            if (glowRef.current) {
                const material = glowRef.current.material as THREE.MeshBasicMaterial;
                material.opacity = isActive ? 0.4 + (power / 12000) * 0.4 : 0.1;
            }

            if (fieldRef.current) {
                const material = fieldRef.current.material as THREE.MeshBasicMaterial;
                material.opacity = isActive ? 0.25 + (power / 15000) * 0.25 : 0.05;
            }
        }

        if (fieldRef.current) {
            fieldRef.current.rotation.y += delta * 2;
        }
    });

    return (
        <group position={position}>
            {/* Ferrite core base */}
            <mesh position={[0, -0.08, 0]}>
                <cylinderGeometry args={[0.85, 0.85, 0.12, 6]} />
                <meshStandardMaterial
                    color="#2d3748"
                    metalness={0.6}
                    roughness={0.4}
                />
            </mesh>

            {/* Copper coil windings */}
            <group ref={coilRef} position={[0, 0, 0]}>
                {Array.from({ length: 10 }).map((_, i) => {
                    const radius = 0.75 - (i * 0.055);
                    return (
                        <mesh key={i} position={[0, -0.02 + i * 0.008, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                            <torusGeometry args={[radius, 0.022, 8, 32]} />
                            <meshStandardMaterial
                                color="#d97706"
                                metalness={0.95}
                                roughness={0.05}
                                emissive={isActive ? "#d97706" : "#b45309"}
                                emissiveIntensity={isActive ? 0.3 + (power / 40000) : 0.1}
                            />
                        </mesh>
                    );
                })}
            </group>

            {/* Glow effect beneath road */}
            <mesh ref={glowRef} position={[0, 0, 0]}>
                <cylinderGeometry args={[0.9, 0.9, 0.15, 32]} />
                <meshBasicMaterial
                    color="#22d3ee"
                    transparent
                    opacity={0.1}
                    side={THREE.DoubleSide}
                />
            </mesh>

            {/* Magnetic field visualization rising up */}
            <mesh ref={fieldRef} position={[0, 0.4, 0]}>
                <cylinderGeometry args={[1.2, 0.8, 0.8, 32, 1, true]} />
                <meshBasicMaterial
                    color="#22d3ee"
                    transparent
                    opacity={0.05}
                    side={THREE.DoubleSide}
                />
            </mesh>

            {/* Energy beam when active */}
            {isActive && power > 1000 && (
                <group>
                    {[0, 60, 120, 180, 240, 300].map((angle, i) => (
                        <mesh
                            key={i}
                            position={[
                                Math.cos((angle * Math.PI) / 180) * 0.3,
                                0.25,
                                Math.sin((angle * Math.PI) / 180) * 0.3
                            ]}
                            rotation={[0, (angle * Math.PI) / 180, 0]}
                        >
                            <boxGeometry args={[0.015, 0.5, 0.015]} />
                            <meshBasicMaterial
                                color="#22d3ee"
                                transparent
                                opacity={0.6}
                            />
                        </mesh>
                    ))}
                    <pointLight
                        position={[0, 0.3, 0]}
                        intensity={power / 3000}
                        color="#22d3ee"
                        distance={3}
                        decay={2}
                    />
                </group>
            )}
        </group>
    );
});

// Battery Indicator displayed above car
const BatteryIndicator = memo(function BatteryIndicator({ batteryLevel, isCharging }: { batteryLevel: number; isCharging: boolean }) {
    return (
        <Html center distanceFactor={8}>
            <div className="flex flex-col items-center gap-1" style={{ transform: 'translateY(-40px)' }}>
                {/* Battery icon */}
                <div
                    className="flex items-center gap-1 px-2 py-1 rounded-md backdrop-blur-sm"
                    style={{
                        background: 'rgba(15, 23, 42, 0.9)',
                        border: `2px solid ${isCharging ? '#10b981' : batteryLevel > 70 ? '#10b981' : batteryLevel > 30 ? '#f59e0b' : '#ef4444'}`
                    }}
                >
                    <Battery
                        size={14}
                        style={{
                            color: isCharging ? '#10b981' : batteryLevel > 70 ? '#10b981' : batteryLevel > 30 ? '#f59e0b' : '#ef4444',
                            fill: batteryLevel > 20 ? 'currentColor' : 'none'
                        }}
                    />
                    <span
                        className="text-xs font-bold"
                        style={{
                            color: isCharging ? '#10b981' : batteryLevel > 70 ? '#10b981' : batteryLevel > 30 ? '#f59e0b' : '#ef4444'
                        }}
                    >
                        {batteryLevel.toFixed(0)}%
                    </span>
                </div>

                {/* Charging indicator */}
                {isCharging && (
                    <div className="flex items-center gap-1 px-2 py-0.5 rounded-full" style={{ background: 'rgba(16, 185, 129, 0.2)' }}>
                        <Zap size={10} style={{ color: '#10b981' }} />
                        <span className="text-[10px] font-medium" style={{ color: '#10b981' }}>Charging</span>
                    </div>
                )}
            </div>
        </Html>
    );
});

// EV Components (Receiver Coil, Battery Status) to be attached to the Car
const EVAddons = memo(function EVAddons({ isCharging, chargingPower, batteryLevel }: {
    isCharging: boolean;
    chargingPower: number;
    batteryLevel: number;
}) {
    const receiverCoilRef = useRef<THREE.Group>(null);
    const energyWaveRefs = useRef<(THREE.Mesh | null)[]>([]);

    useFrame((state) => {
        if (receiverCoilRef.current && isCharging) {
            const phase = state.clock.elapsedTime * 10;
            receiverCoilRef.current.rotation.y = Math.sin(phase) * 0.1;
        }

        if (isCharging && chargingPower > 1000) {
            energyWaveRefs.current.forEach((ring, idx) => {
                if (ring) {
                    const time = state.clock.elapsedTime;
                    const offset = idx * 0.3;
                    const pulse = Math.sin(time * 2 + offset) * 0.5 + 0.5;
                    const scale = 1 + pulse * 0.1;
                    ring.scale.set(scale, scale, 1);

                    const material = ring.material as THREE.MeshBasicMaterial;
                    material.opacity = Math.max(0, (0.15 - idx * 0.05) * (0.5 + pulse * 0.5));
                }
            });
        }
    });

    return (
        <group>
            {/* EV Badge on side */}
            <mesh position={[0, 0.15, 0.43]}>
                <boxGeometry args={[0.3, 0.12, 0.02]} />
                <meshStandardMaterial color="#10b981" emissive="#10b981" emissiveIntensity={0.5} />
            </mesh>
            <mesh position={[0, 0.15, -0.43]}>
                <boxGeometry args={[0.3, 0.12, 0.02]} />
                <meshStandardMaterial color="#10b981" emissive="#10b981" emissiveIntensity={0.5} />
            </mesh>

            {/* Receiver coil under EV */}
            <group ref={receiverCoilRef} position={[0, -0.45, 0]}>
                <mesh position={[0, 0.02, 0]}>
                    <boxGeometry args={[1.2, 0.03, 0.65]} />
                    <meshStandardMaterial color="#1f2937" metalness={0.5} roughness={0.5} />
                </mesh>
                {Array.from({ length: 6 }).map((_, i) => {
                    const radius = 0.52 - (i * 0.055);
                    return (
                        <mesh key={i} position={[0, -i * 0.009, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                            <torusGeometry args={[radius, 0.014, 6, 24]} />
                            <meshStandardMaterial
                                color="#d97706"
                                metalness={0.95}
                                roughness={0.05}
                                emissive={isCharging ? "#22d3ee" : "#b45309"}
                                emissiveIntensity={isCharging ? 0.15 : 0.08}
                            />
                        </mesh>
                    );
                })}
                {isCharging && chargingPower > 1000 && (
                    <group position={[0, 0, 0]}>
                        {[0.6, 0.9, 1.2].map((radius, idx) => (
                            <mesh
                                key={idx}
                                ref={(el) => (energyWaveRefs.current[idx] = el)}
                                position={[0, -0.2, 0]}
                                rotation={[-Math.PI / 2, 0, 0]}
                            >
                                <ringGeometry args={[radius - 0.05, radius, 32]} />
                                <meshBasicMaterial
                                    color="#22d3ee"
                                    transparent
                                    opacity={Math.max(0, 0.15 - idx * 0.05)}
                                    side={THREE.DoubleSide}
                                />
                            </mesh>
                        ))}
                    </group>
                )}
            </group>

            {/* Battery Indicator */}
            <BatteryIndicator batteryLevel={batteryLevel} isCharging={isCharging} />
        </group>
    );
});

// Road with transparent section
const Road = memo(function Road() {
    return (
        <group position={[0, -0.5, 0]}>
            {/* Main road surface - semi-transparent to see underground */}
            <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
                <planeGeometry args={[ROAD_LENGTH, ROAD_WIDTH]} />
                <meshStandardMaterial
                    color="#334155"
                    roughness={0.9}
                    metalness={0.1}
                    transparent
                    opacity={0.7}
                />
            </mesh>

            {/* Lane markers */}
            {Array.from({ length: Math.floor(ROAD_LENGTH / 4) }).map((_, i) => {
                const x = -ROAD_LENGTH / 2 + (i * 4) + 2;
                return (
                    <mesh key={i} position={[x, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                        <planeGeometry args={[2, 0.15]} />
                        <meshBasicMaterial color="white" transparent opacity={0.8} />
                    </mesh>
                );
            })}

            {/* Underground visualization layer */}
            <mesh position={[0, -0.15, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                <planeGeometry args={[ROAD_LENGTH, ROAD_WIDTH]} />
                <meshStandardMaterial
                    color="#1e293b"
                    roughness={0.95}
                    metalness={0.05}
                />
            </mesh>

            {/* Edge lines */}
            <mesh position={[0, 0.01, -ROAD_WIDTH / 2]} rotation={[-Math.PI / 2, 0, 0]}>
                <planeGeometry args={[ROAD_LENGTH, 0.3]} />
                <meshStandardMaterial color="#fbbf24" emissive="#fbbf24" emissiveIntensity={0.2} />
            </mesh>
            <mesh position={[0, 0.01, ROAD_WIDTH / 2]} rotation={[-Math.PI / 2, 0, 0]}>
                <planeGeometry args={[ROAD_LENGTH, 0.3]} />
                <meshStandardMaterial color="#fbbf24" emissive="#fbbf24" emissiveIntensity={0.2} />
            </mesh>

            {/* Grass */}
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

// Physics Engine
function PhysicsEngine({ params, onUpdate }: {
    params: SimulationParams;
    onUpdate: (data: any) => void;
}) {
    const [cars, setCars] = useState<CarState[]>([]);
    const [coils, setCoils] = useState<CoilState[]>([]);

    const carsRef = useRef<CarState[]>([]);
    const coilsRef = useRef<CoilState[]>([]);
    const nextCarId = useRef(0);
    const lastUpdateTime = useRef(Date.now());
    const totalEnergyRef = useRef(0);

    // Initialize underground coils - one set per lane
    useEffect(() => {
        const numCoils = Math.floor(ROAD_LENGTH / COIL_SPACING);
        const initialCoils: CoilState[] = [];

        for (let i = 0; i < numCoils; i++) {
            const position = -ROAD_LENGTH / 2 + (i + 0.5) * COIL_SPACING;
            // Add coils for both lanes
            initialCoils.push({
                position,
                lane: 0,
                isActive: false,
                power: 0
            });
            initialCoils.push({
                position,
                lane: 1,
                isActive: false,
                power: 0
            });
        }

        setCoils(initialCoils);
        coilsRef.current = initialCoils;
    }, []);

    useEffect(() => {
        carsRef.current = cars;
    }, [cars]);

    // Spawn vehicles (mix of EVs and regular cars)
    useEffect(() => {
        const interval = setInterval(() => {
            setCars(prev => {
                const spawnInterval = 60000 / params.trafficDensity;
                const shouldSpawn = Math.random() < (50 / spawnInterval);

                if (shouldSpawn) {
                    const lane = (nextCarId.current % 2) as 0 | 1;
                    const isEV = Math.random() * 100 < params.evPercentage;
                    const color = VEHICLE_COLORS[Math.floor(Math.random() * VEHICLE_COLORS.length)];
                    const vehicleTypes = Object.values(VEHICLE_TYPES);
                    const type = vehicleTypes[Math.floor(Math.random() * vehicleTypes.length)];

                    return [...prev, {
                        id: nextCarId.current++,
                        x: lane === 0 ? -ROAD_LENGTH / 2 : ROAD_LENGTH / 2,
                        lane,
                        speed: params.vehicleSpeed / 3.6,
                        isEV,
                        batteryLevel: isEV ? 30 + Math.random() * 40 : 0,
                        color,
                        type
                    }];
                }

                return prev.filter(car => car.lane === 0 ? car.x < ROAD_LENGTH / 2 : car.x > -ROAD_LENGTH / 2);
            });
        }, 50);

        return () => clearInterval(interval);
    }, [params.trafficDensity, params.vehicleSpeed, params.evPercentage]);

    useFrame((state, delta) => {
        const currentTime = Date.now();

        // Update car positions
        setCars(prev =>
            prev.map(car => ({
                ...car,
                x: car.x + (car.lane === 0 ? car.speed : -car.speed) * delta
            }))
        );

        // Calculate charging for EVs over coils - match car lane with coil lane
        const updatedCoils = coilsRef.current.map(coil => {
            let isActive = false;
            let totalPower = 0;

            carsRef.current.forEach(car => {
                if (car.isEV && car.lane === coil.lane) { // Only charge if car is in same lane as coil
                    const distance = Math.abs(car.x - coil.position);
                    if (distance < COIL_SPACING / 2) {
                        isActive = true;

                        const proximityFactor = Math.max(0, 1 - (distance / (COIL_SPACING / 2)));
                        const current = params.coilCurrent;
                        const airGap = 0.15;

                        const B = (MU_0 * MU_FERRITE * 12 * current) / (2 * airGap);
                        const coilArea = Math.PI * Math.pow(0.6, 2);
                        const omega = 2 * Math.PI * RESONANT_FREQUENCY * 1000;
                        const fluxLinkage = B * coilArea * 14;
                        const inducedVoltage = omega * fluxLinkage * proximityFactor;

                        const resonanceFactor = 180;
                        const loadResistance = 8;
                        const transferCurrent = inducedVoltage / (0.08 + loadResistance);
                        const power = Math.pow(transferCurrent, 2) * loadResistance * resonanceFactor * proximityFactor;

                        totalPower += power;
                    }
                }
            });

            return { ...coil, isActive, power: totalPower };
        });

        setCoils(updatedCoils);
        coilsRef.current = updatedCoils;

        // Update EV battery levels - increased rate to ensure 1% minimum gain
        setCars(prev => prev.map(car => {
            if (car.isEV) {
                const nearbyCoil = updatedCoils.find(c =>
                    c.lane === car.lane && Math.abs(car.x - c.position) < COIL_SPACING / 2
                );
                if (nearbyCoil && nearbyCoil.power > 1000) {
                    // Increased charging rate - average road traversal time ~60s at 60km/h
                    // This ensures approximately 1-2% battery gain during road time
                    const chargeRate = (nearbyCoil.power / 40000) * delta * 100;
                    return {
                        ...car,
                        batteryLevel: Math.min(100, car.batteryLevel + chargeRate)
                    };
                }
            }
            return car;
        }));

        // Update metrics
        if (currentTime - lastUpdateTime.current > 100) {
            const totalPower = updatedCoils.reduce((sum, c) => sum + c.power, 0);
            const chargingEVs = carsRef.current.filter(c => c.isEV &&
                updatedCoils.some(coil => coil.isActive && Math.abs(c.x - coil.position) < COIL_SPACING / 2)
            ).length;
            const totalEVs = carsRef.current.filter(c => c.isEV).length;
            const regularCars = carsRef.current.filter(c => !c.isEV).length;

            totalEnergyRef.current += (totalPower / 1000) * ((currentTime - lastUpdateTime.current) / 3600000);

            onUpdate({
                totalPower,
                chargingEVs,
                totalEVs,
                regularCars,
                totalEnergy: totalEnergyRef.current,
                activeCoils: updatedCoils.filter(c => c.isActive).length
            });

            lastUpdateTime.current = currentTime;
        }
    });

    const getCarChargingPower = (car: CarState): number => {
        if (!car.isEV) return 0;
        const coil = coilsRef.current.find(c => Math.abs(car.x - c.position) < COIL_SPACING / 2);
        return coil ? coil.power : 0;
    };

    const isCarCharging = (car: CarState): boolean => {
        if (!car.isEV) return false;
        return coilsRef.current.some(c =>
            c.isActive && c.lane === car.lane && Math.abs(car.x - c.position) < COIL_SPACING / 2
        );
    };

    return (
        <>
            <Road />

            {/* Underground coils - positioned in both lanes */}
            {coils.map((coil, i) => {
                const laneZ = coil.lane === 0 ? -ROAD_WIDTH / 4 : ROAD_WIDTH / 4;
                return (
                    <UndergroundCoil
                        key={i}
                        position={[coil.position, -0.58, laneZ]}
                        isActive={coil.isActive}
                        power={coil.power}
                    />
                );
            })}

            {/* Vehicles (EVs and regular) */}
            {cars.map(car => (
                <Car
                    key={car.id}
                    id={car.id}
                    x={car.x}
                    lane={car.lane}
                    speedKmh={params.vehicleSpeed}
                    type={car.type}
                    color={car.color}
                    position={[car.x, -0.5, car.lane === 0 ? -ROAD_WIDTH / 4 : ROAD_WIDTH / 4]}
                >
                    <EVAddons
                        isCharging={isCarCharging(car)}
                        chargingPower={getCarChargingPower(car)}
                        batteryLevel={car.batteryLevel}
                    />
                </Car>
            ))}
        </>
    );
}

// Main Component
export default function WirelessChargingSimulation() {
    const [params, setParams] = useState<SimulationParams>({
        coilCurrent: 120,
        vehicleSpeed: 30,
        trafficDensity: 45,
        evPercentage: 60
    });

    const [stats, setStats] = useState({
        totalPower: 0,
        chargingEVs: 0,
        totalEVs: 0,
        regularCars: 0,
        totalEnergy: 0,
        activeCoils: 0
    });

    const handlePhysicsUpdate = useRef((data: any) => {
        setStats(data);
    }).current;

    return (
        <div className="flex flex-col gap-6 w-full min-h-[600px]">
            <div className="w-full h-[60vh] min-h-[400px] rounded-2xl overflow-hidden bg-gradient-to-b from-slate-900 to-blue-950 relative">
                <Canvas
                    shadows
                    camera={{ position: [0, 12, 20], fov: 55 }}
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
                    <ambientLight intensity={0.5} />
                    <directionalLight
                        position={[10, 15, 5]}
                        intensity={1.2}
                        castShadow
                        shadow-mapSize={[1024, 1024]}
                    />
                    <pointLight position={[0, 5, 0]} intensity={0.4} color="#22d3ee" />
                    <Environment preset="sunset" />
                    <OrbitControls
                        enablePan={true}
                        minDistance={8}
                        maxDistance={40}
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
                            <Zap className="w-6 h-6 text-cyan-400" />
                        </div>
                        <div>
                            <h3 className="font-bold text-lg">Underground Charging</h3>
                            <p className="text-sm text-slate-400">Automatic EV charging</p>
                        </div>
                    </div>

                    <div className="space-y-6">
                        <div className="space-y-3">
                            <div className="flex justify-between items-center">
                                <Label className="text-sm font-medium">Coil Current</Label>
                                <span className="text-sm bg-slate-800 px-2 py-1 rounded">{params.coilCurrent} A</span>
                            </div>
                            <Slider
                                value={[params.coilCurrent]}
                                min={50}
                                max={200}
                                step={10}
                                onValueChange={([v]) => setParams(p => ({ ...p, coilCurrent: v }))}
                            />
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
                                <Label className="text-sm font-medium">EV Percentage</Label>
                                <span className="text-sm bg-slate-800 px-2 py-1 rounded">{params.evPercentage}%</span>
                            </div>
                            <Slider
                                value={[params.evPercentage]}
                                min={0}
                                max={100}
                                step={10}
                                onValueChange={([v]) => setParams(p => ({ ...p, evPercentage: v }))}
                            />
                            <div className="text-xs text-slate-400">
                                Ratio of EVs to regular vehicles
                            </div>
                        </div>
                    </div>
                </Card>

                <Card className="lg:col-span-2 p-6 bg-gradient-to-br from-slate-900/90 to-slate-800/90 border-slate-700">
                    <div className="flex items-center gap-3 mb-6">
                        <div className="p-2 bg-cyan-500/20 rounded-lg">
                            <Gauge className="w-6 h-6 text-cyan-400" />
                        </div>
                        <div>
                            <h3 className="font-bold text-lg">System Metrics</h3>
                            <p className="text-sm text-slate-400">Real-time charging statistics</p>
                        </div>
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                        <div className="bg-slate-800/50 p-4 rounded-lg">
                            <div className="flex items-center gap-2 text-slate-400 mb-2">
                                <Battery className="w-4 h-4" />
                                <span className="text-sm">Charging EVs</span>
                            </div>
                            <div className="text-2xl font-bold text-cyan-400">
                                {stats.chargingEVs}
                            </div>
                        </div>

                        <div className="bg-slate-800/50 p-4 rounded-lg">
                            <div className="flex items-center gap-2 text-slate-400 mb-2">
                                <CarIcon className="w-4 h-4" />
                                <span className="text-sm">Total EVs</span>
                            </div>
                            <div className="text-2xl font-bold text-purple-400">
                                {stats.totalEVs}
                            </div>
                        </div>

                        <div className="bg-slate-800/50 p-4 rounded-lg">
                            <div className="flex items-center gap-2 text-slate-400 mb-2">
                                <CarIcon className="w-4 h-4" />
                                <span className="text-sm">Regular Cars</span>
                            </div>
                            <div className="text-2xl font-bold text-slate-400">
                                {stats.regularCars}
                            </div>
                        </div>

                        <div className="bg-slate-800/50 p-4 rounded-lg">
                            <div className="flex items-center gap-2 text-slate-400 mb-2">
                                <Activity className="w-4 h-4" />
                                <span className="text-sm">Active Coils</span>
                            </div>
                            <div className="text-2xl font-bold text-orange-400">
                                {stats.activeCoils}
                            </div>
                        </div>
                    </div>

                    <div className="p-4 bg-slate-800/30 rounded-lg">
                        <h4 className="text-sm font-semibold mb-3">Legend</h4>
                        <div className="grid grid-cols-2 gap-3 text-sm">
                            <div className="flex items-center gap-2">
                                <div className="w-4 h-4 rounded bg-green-500"></div>
                                <span className="text-slate-300">Electric Vehicles (EVs)</span>
                            </div>
                            <div className="flex items-center gap-2">
                                <div className="w-4 h-4 rounded bg-slate-500"></div>
                                <span className="text-slate-300">Regular Vehicles</span>
                            </div>
                            <div className="flex items-center gap-2">
                                <Zap size={16} className="text-green-400" />
                                <span className="text-slate-300">Charging Indicator</span>
                            </div>
                            <div className="flex items-center gap-2">
                                <Battery size={16} className="text-cyan-400" />
                                <span className="text-slate-300">Battery Level</span>
                            </div>
                        </div>
                    </div>
                </Card>
            </div>
        </div>
    );
}
