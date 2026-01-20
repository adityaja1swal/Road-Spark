import { useRef, useState, useEffect, memo, useMemo } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Environment, Html } from '@react-three/drei';
import * as THREE from 'three';
import { Card } from '@/components/ui/card';
import { Slider } from '@/components/ui/slider';
import { Label } from '@/components/ui/label';
import { Zap, Activity, Gauge, Battery, Car as CarIcon } from 'lucide-react';
import { Car, VEHICLE_TYPES, VEHICLE_COLORS } from '@/components/VehicleModels';
import { getAsphaltTexture } from './TextureUtils';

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
    coilDensity: number; // 1-10 scale
    simSpeed: number;
}

interface CarState {
    id: number;
    x: number;
    lane: 0 | 1;
    speed: number;
    isEV: boolean;
    batteryLevel: number;
    maxBattery: number;
    color: string;
    type: string;
}

interface CoilState {
    position: number;
    lane: 0 | 1;
    isActive: boolean;
    power: number;
}

// Underground Charging Coil - Faded and subtle
const UndergroundCoil = memo(function UndergroundCoil({ position, isActive, power }: {
    position: [number, number, number];
    isActive: boolean;
    power: number;
}) {
    return (
        <group position={position}>
            {/* Ferrite core base - made more subtle */}
            <mesh position={[0, -0.08, 0]} renderOrder={1}>
                <cylinderGeometry args={[0.85, 0.85, 0.12, 6]} />
                <meshStandardMaterial
                    color="#1f2937"
                    metalness={0.4}
                    roughness={0.7}
                    transparent
                    opacity={0.6}
                    side={THREE.DoubleSide}
                    depthWrite={false}
                />
            </mesh>

            {/* Faded copper coil windings - visible from all angles */}
            <group position={[0, 0, 0]}>
                {Array.from({ length: 8 }).map((_, i) => {
                    const radius = 0.75 - (i * 0.055);
                    const isGlowing = isActive;

                    return (
                        <mesh key={i} position={[0, -0.02 + i * 0.008, 0]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={2}>
                            <torusGeometry args={[radius, 0.022, 8, 32]} />
                            <meshStandardMaterial
                                color={isGlowing ? "#06b6d4" : "#b45309"} // Cyan when active, Copper when idle
                                emissive={isGlowing ? "#22d3ee" : "#000000"}
                                emissiveIntensity={isGlowing ? 2.0 : 0}
                                transparent
                                opacity={isGlowing ? 0.9 : 0.5}
                                side={THREE.DoubleSide}
                                depthWrite={false}
                                roughness={0.3}
                                metalness={0.8}
                            />
                        </mesh>
                    );
                })}
            </group>
        </group>
    );
});

// Battery Indicator displayed above car - stable positioning
const BatteryIndicator = memo(function BatteryIndicator({ batteryLevel, isCharging }: { batteryLevel: number; isCharging: boolean }) {
    return (
        <Html
            position={[0, 1.5, 0]}
            center
            distanceFactor={6}
            occlude={false}
            prepend
            style={{
                pointerEvents: 'none',
                userSelect: 'none',
                transform: 'translate3d(0,0,0)',
                willChange: 'auto'
            }}
        >
            <div className="flex flex-col items-center gap-1">
                {/* Battery icon */}
                <div
                    className="flex items-center gap-1 px-2 py-1 rounded-md backdrop-blur-sm"
                    style={{
                        background: 'rgba(15, 23, 42, 0.9)',
                        border: `2px solid ${isCharging ? '#10b981' : batteryLevel >= 60 ? '#10b981' : batteryLevel > 50 ? '#f59e0b' : '#ef4444'}`
                    }}
                >
                    <Battery
                        size={14}
                        style={{
                            color: isCharging ? '#10b981' : batteryLevel >= 60 ? '#10b981' : batteryLevel > 50 ? '#f59e0b' : '#ef4444',
                            fill: batteryLevel > 20 ? 'currentColor' : 'none'
                        }}
                    />
                    <span
                        className="text-xs font-bold"
                        style={{
                            color: isCharging ? '#10b981' : batteryLevel >= 60 ? '#10b981' : batteryLevel > 50 ? '#f59e0b' : '#ef4444'
                        }}
                    >
                        {batteryLevel.toFixed(0)}%
                    </span>
                </div>
            </div>
        </Html>
    );
});

// Charging Particle Effect for vehicles - particles revolve around cars
const ChargingParticles = memo(function ChargingParticles({ intensity = 1 }: { intensity?: number }) {
    const particlesRef = useRef<THREE.Points>(null);
    const particleCount = 200;

    const positions = useRef(new Float32Array(particleCount * 3));
    const colors = useRef(new Float32Array(particleCount * 3));
    const sizes = useRef(new Float32Array(particleCount));

    // Store initial orbital parameters for each particle
    const orbitalData = useRef(new Float32Array(particleCount * 4)); // radius, angle, height, angularSpeed

    // Initialize particles in orbital paths
    useEffect(() => {
        for (let i = 0; i < particleCount; i++) {
            const i3 = i * 3;
            const i4 = i * 4;

            const radius = 0.6 + Math.random() * 1.0; // Orbital radius
            const angle = Math.random() * Math.PI * 2; // Starting angle
            const height = -0.3 + Math.random() * 1.0; // Height variation
            const angularSpeed = 0.5 + Math.random() * 1.5; // Rotation speed (different for each particle)

            // Store orbital parameters
            orbitalData.current[i4] = radius;
            orbitalData.current[i4 + 1] = angle;
            orbitalData.current[i4 + 2] = height;
            orbitalData.current[i4 + 3] = angularSpeed;

            // Initial positions
            positions.current[i3] = Math.cos(angle) * radius;
            positions.current[i3 + 1] = height;
            positions.current[i3 + 2] = Math.sin(angle) * radius;

            // Electric blue to cyan colors
            const isBlue = Math.random() > 0.5;
            colors.current[i3] = isBlue ? 0.1 : 0.2;      // R
            colors.current[i3 + 1] = isBlue ? 0.6 : 0.8;  // G
            colors.current[i3 + 2] = 0.9;                 // B

            sizes.current[i] = 0.04 + Math.random() * 0.06;
        }
    }, []);

    useFrame((state, delta) => {
        if (particlesRef.current) {
            const positionAttribute = particlesRef.current.geometry.attributes.position;
            const positionsArray = positionAttribute.array as Float32Array;
            const time = state.clock.elapsedTime;

            for (let i = 0; i < particleCount; i++) {
                const i3 = i * 3;
                const i4 = i * 4;

                // Get orbital parameters
                let radius = orbitalData.current[i4];
                let angle = orbitalData.current[i4 + 1];
                let height = orbitalData.current[i4 + 2];
                const angularSpeed = orbitalData.current[i4 + 3];

                // Update angle for orbital motion
                angle += delta * angularSpeed;
                orbitalData.current[i4 + 1] = angle;

                // Add slight radius pulsing for organic feel
                const radiusPulse = Math.sin(time * 2 + i * 0.5) * 0.1;
                const effectiveRadius = radius + radiusPulse;

                // Calculate new position in orbit
                positionsArray[i3] = Math.cos(angle) * effectiveRadius;
                positionsArray[i3 + 2] = Math.sin(angle) * effectiveRadius;

                // Add gentle vertical oscillation
                const verticalWave = Math.sin(time * 1.5 + i * 0.3) * 0.15;
                positionsArray[i3 + 1] = height + verticalWave;
            }

            positionAttribute.needsUpdate = true;

            // Pulsing size based on intensity
            const sizeAttribute = particlesRef.current.geometry.attributes.size;
            if (sizeAttribute) {
                const sizesArray = sizeAttribute.array as Float32Array;
                const pulse = Math.sin(time * 3) * 0.5 + 0.5;
                for (let i = 0; i < particleCount; i++) {
                    sizesArray[i] = sizes.current[i] * (0.8 + pulse * 0.4 * intensity);
                }
                sizeAttribute.needsUpdate = true;
            }
        }
    });

    return (
        <points ref={particlesRef}>
            <bufferGeometry>
                <primitive
                    attach="attributes-position"
                    object={new THREE.BufferAttribute(positions.current, 3)}
                />
                <primitive
                    attach="attributes-color"
                    object={new THREE.BufferAttribute(colors.current, 3)}
                />
                <primitive
                    attach="attributes-size"
                    object={new THREE.BufferAttribute(sizes.current, 1)}
                />
            </bufferGeometry>
            <pointsMaterial
                size={0.08}
                vertexColors
                transparent
                opacity={0.7}
                sizeAttenuation
                blending={THREE.AdditiveBlending}
            />
        </points>
    );
});

// Simplified EV Components without animations
const EVAddons = memo(function EVAddons({ isCharging, chargingPower, batteryLevel }: {
    isCharging: boolean;
    chargingPower: number;
    batteryLevel: number;
}) {
    const chargingIntensity = Math.min(chargingPower / 5000, 1.5);

    return (
        <group>
            {/* EV Badge */}
            <mesh position={[0.4, 0.15, 0.43]}>
                <boxGeometry args={[0.25, 0.1, 0.01]} />
                <meshStandardMaterial color="#10b981" emissive="#10b981" emissiveIntensity={0.3} />
            </mesh>
            <mesh position={[-0.4, 0.15, -0.43]}>
                <boxGeometry args={[0.25, 0.1, 0.01]} />
                <meshStandardMaterial color="#10b981" emissive="#10b981" emissiveIntensity={0.3} />
            </mesh>

            {/* Charging particles - always visible for EVs, intensity varies with charging */}
            <ChargingParticles intensity={isCharging ? chargingIntensity : 0.3} />

            {/* Receiver coil under EV */}
            <group position={[0, -0.45, 0]}>
                <mesh position={[0, 0.02, 0]}>
                    <boxGeometry args={[1.2, 0.02, 0.65]} />
                    <meshStandardMaterial
                        color="#374151"
                        metalness={0.3}
                        roughness={0.7}
                        transparent
                        opacity={0.6}
                    />
                </mesh>

                {Array.from({ length: 4 }).map((_, i) => {
                    const radius = 0.52 - (i * 0.055);
                    return (
                        <mesh key={i} position={[0, -i * 0.008, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                            <torusGeometry args={[radius, 0.012, 6, 24]} />
                            <meshStandardMaterial
                                color="#b45309"
                                metalness={0.7}
                                roughness={0.3}
                                emissive="#b45309"
                                emissiveIntensity={0.05}
                                transparent
                                opacity={0.5}
                            />
                        </mesh>
                    );
                })}
            </group>

            {/* Battery Indicator */}
            <BatteryIndicator batteryLevel={batteryLevel} isCharging={isCharging} />
        </group>
    );
});

// Road with transparent section
const Road = memo(function Road() {
    const roadTexture = useMemo(() => {
        const tex = getAsphaltTexture().clone();
        tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
        tex.repeat.set(ROAD_LENGTH / 4, ROAD_WIDTH / 4);
        tex.needsUpdate = true;
        return tex;
    }, []);

    return (
        <group position={[0, -0.5, 0]}>
            {/* Main road surface - more transparent to better see underground */}
            <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
                <planeGeometry args={[ROAD_LENGTH, ROAD_WIDTH]} />
                <meshStandardMaterial
                    map={roadTexture}
                    roughness={0.9}
                    metalness={0.1}
                    transparent
                    opacity={0.8}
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

            {/* Underground visualization layer - show coils better */}
            <mesh position={[0, -0.2, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                <planeGeometry args={[ROAD_LENGTH, ROAD_WIDTH]} />
                <meshStandardMaterial
                    color="#0f172a"
                    roughness={0.95}
                    metalness={0.05}
                    transparent
                    opacity={0.7}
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
        // Calculate spacing based on density (1-10)
        // Density 1 = 15m spacing (sparse)
        // Density 5 = 3m spacing (medium)
        // Density 10 = 1.5m spacing (dense)
        const spacing = 15 / Math.max(params.coilDensity, 1);

        // Define COIL_SPACING for physics usage in other hooks via ref or updating logic
        // We'll attach it to the coil state or just simpler: recalculate coils completely

        const numCoils = Math.floor(ROAD_LENGTH / spacing);
        const initialCoils: CoilState[] = [];

        for (let i = 0; i < numCoils; i++) {
            const position = -ROAD_LENGTH / 2 + (i + 0.5) * spacing;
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
    }, [params.coilDensity]);


    useEffect(() => {
        carsRef.current = cars;
    }, [cars]);

    // Spawn vehicles (mix of EVs and regular cars)
    // Spawn cars with smooth timing handled in useFrame now
    // useEffect for cars removed to prevent conflict

    useFrame((state, delta) => {
        const currentTime = Date.now();
        const effectiveDelta = delta * params.simSpeed;
        const spawnInterval = (60000 / params.trafficDensity) / params.simSpeed;

        // Spawn logic moved to useFrame
        const lastSpawn = (state.clock as any)._lastSpawn || 0;
        if (state.clock.elapsedTime - lastSpawn > (spawnInterval / 1000)) { // spawnInterval is in ms
            (state.clock as any)._lastSpawn = state.clock.elapsedTime;

            setCars(prev => {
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
                    batteryLevel: isEV ? 50 + Math.random() * 10 : 0, // Start at 50-60%
                    maxBattery: isEV ? 60 + Math.random() * 5 : 0, // Fixed max per car: 60-65%
                    color,
                    type
                }];
            });
        }

        // Update car positions
        setCars(prev =>
            prev.map(car => ({
                ...car,
                x: car.x + (car.lane === 0 ? car.speed : -car.speed) * effectiveDelta
            })).filter(car => car.lane === 0 ? car.x < ROAD_LENGTH / 2 : car.x > -ROAD_LENGTH / 2)
        );

        // Calculate charging for EVs over coils - match car lane with coil lane
        const updatedCoils = coilsRef.current.map(coil => {
            let isActive = false;
            let totalPower = 0;
            const currentSpacing = 15 / Math.max(params.coilDensity, 1); // Get current spacing

            carsRef.current.forEach(car => {
                if (car.isEV && car.lane === coil.lane) {
                    const distance = Math.abs(car.x - coil.position);
                    if (distance < currentSpacing / 2) {
                        isActive = true;

                        const proximityFactor = Math.max(0, 1 - (distance / (currentSpacing / 2)));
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

        // Update EV battery levels
        setCars(prev => prev.map(car => {
            if (car.isEV) {
                const currentSpacing = 15 / Math.max(params.coilDensity, 1);
                const nearbyCoil = updatedCoils.find(c =>
                    c.lane === car.lane && Math.abs(car.x - c.position) < currentSpacing / 2
                );
                if (nearbyCoil && nearbyCoil.power > 500) {
                    const chargeRate = (nearbyCoil.power / 150000) * delta * 100; // Changes over 2-3 seconds
                    return {
                        ...car,
                        batteryLevel: Math.min(car.maxBattery, car.batteryLevel + chargeRate)
                    };
                }
            }
            return car;
        }));

        // Update metrics
        if (currentTime - lastUpdateTime.current > 100) {
            const currentSpacing = 15 / Math.max(params.coilDensity, 1);
            const totalPower = updatedCoils.reduce((sum, c) => sum + c.power, 0);
            const chargingEVs = carsRef.current.filter(c => c.isEV &&
                updatedCoils.some(coil => coil.isActive && Math.abs(c.x - coil.position) < currentSpacing / 2)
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
        const currentSpacing = 15 / Math.max(params.coilDensity, 1);
        const coil = coilsRef.current.find(c => Math.abs(car.x - c.position) < currentSpacing / 2);
        return coil ? coil.power : 0;
    };

    const isCarCharging = (car: CarState): boolean => {
        if (!car.isEV) return false;
        const currentSpacing = 15 / Math.max(params.coilDensity, 1);
        return coilsRef.current.some(c =>
            c.isActive && c.lane === car.lane && Math.abs(car.x - c.position) < currentSpacing / 2
        );
    };

    return (
        <>
            <Road />

            {/* Underground coils - positioned in both lanes, visible from all angles */}
            {coils.map((coil, i) => {
                const laneZ = coil.lane === 0 ? -ROAD_WIDTH / 4 : ROAD_WIDTH / 4;
                return (
                    <UndergroundCoil
                        key={i}
                        position={[coil.position, -0.52, laneZ]}
                        isActive={coil.isActive}
                        power={coil.power}
                    />
                );
            })}

            {/* Vehicles (EVs and regular) - render on top */}
            {cars.map(car => (
                <group key={car.id} renderOrder={10}>
                    <Car
                        id={car.id}
                        x={car.x}
                        lane={car.lane}
                        speedKmh={params.vehicleSpeed}
                        type={car.type}
                        color={car.color}
                        position={[car.x, -0.5, car.lane === 0 ? -ROAD_WIDTH / 4 : ROAD_WIDTH / 4]}
                    >
                        {car.isEV && (
                            <EVAddons
                                isCharging={isCarCharging(car)}
                                chargingPower={getCarChargingPower(car)}
                                batteryLevel={car.batteryLevel}
                            />
                        )}
                    </Car>
                </group>
            ))}
        </>
    );
}

// Main Component
export default function WirelessChargingSimulation({ simSpeed }: { simSpeed?: number }) {
    const [params, setParams] = useState<SimulationParams>({
        coilCurrent: 120,
        vehicleSpeed: 30,
        trafficDensity: 45,
        evPercentage: 60,
        coilDensity: 5, // Default medium density
        simSpeed: 1
    });

    const [stats, setStats] = useState({
        totalPower: 0,
        chargingEVs: 0,
        totalEVs: 0,
        regularCars: 0,
        totalEnergy: 0,
        activeCoils: 0
    });

    // Sync external simSpeed prop
    useEffect(() => {
        if (simSpeed !== undefined) {
            setParams(p => ({ ...p, simSpeed }));
        }
    }, [simSpeed]);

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
                        autoRotate={true}
                        autoRotateSpeed={0.5}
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
                                <Label className="text-sm font-medium">Coil Density</Label>
                                <span className="text-sm bg-slate-800 px-2 py-1 rounded">{params.coilDensity}/10</span>
                            </div>
                            <Slider
                                value={[params.coilDensity]}
                                min={1}
                                max={10}
                                step={1}
                                onValueChange={([v]) => setParams(p => ({ ...p, coilDensity: v }))}
                            />
                            <div className="text-xs text-slate-400">
                                Number of charging coils per segment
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

                    <div className="p-4 bg-emerald-500/10 border border-emerald-500/20 rounded-lg mb-6">
                        <div className="flex gap-3">
                            <div className="p-2 bg-emerald-500/20 rounded-full h-fit">
                                <Battery className="w-4 h-4 text-emerald-400" />
                            </div>
                            <div className="space-y-1">
                                <h4 className="text-sm font-semibold text-emerald-400">Battery Life Extension</h4>
                                <p className="text-sm text-slate-300 leading-relaxed">
                                    Continuous wireless charging significantly reduces charge-cycle depth, extending EV battery lifespan by reducing wear. This improvement minimizes charging downtime and enhances overall driving range and vehicle performance.
                                </p>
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
            </div >
        </div >
    );
}