import React, { useRef, useState, useMemo, useEffect } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Environment, PerspectiveCamera, Float } from '@react-three/drei';
import * as THREE from 'three';
import { Card } from '@/components/ui/card';
import { Slider } from '@/components/ui/slider';
import { Label } from '@/components/ui/label';
import { Gauge, Activity, Zap, RefreshCw, WindIcon } from 'lucide-react';
import { Car, VEHICLE_TYPES } from '@/components/VehicleModels';
import { getAsphaltTexture } from './TextureUtils';

// --- REALISTIC PHYSICS CONSTANTS ---
const AIR_DENSITY = 1.225; // kg/m^3
const DT = 1 / 60; // Fixed time step for consistent physics
const ROAD_LENGTH = 60; // Increased from 40 meters for better layout
const ROAD_WIDTH = 12; // Increased from 10 meters for better layout

interface SimulationParams {
    trafficDensity: number; // vehicles per minute
    vehicleSpeed: number; // km/h
    vehicleDrag: number; // Cd
    turbineDist: number; // meters from road edge
    numTurbines: number; // Total turbines (distributed on both sides)
    simSpeed: number;
}

interface TelemetryData {
    time: number;
    rpm: number;
    power: number;
    windSpeed: number;
    cars: number;
}

interface TurbineState {
    id: number;
    rpm: number;
    torque: number;
    power: number;
    x: number; // position along road
    side: 'left' | 'right';
    rotation: number; // Current rotation in radians
    rotationSpeed: number; // Current rotation speed in rad/s
    currentWindSpeed: number; // Smoothed wind speed for stability
}

interface CarState {
    id: number;
    x: number; // position along road (-ROAD_LENGTH/2 to ROAD_LENGTH/2)
    lane: 0 | 1; // 0 = left lane, 1 = right lane
    speed: number; // m/s
    offset: number; // Random offset for smooth movement
    type: string; // Vehicle type
}

function HAWT({ position, rpm, side, isActive, windStrength }: {
    position: [number, number, number];
    rpm: number;
    side: 'left' | 'right';
    isActive: boolean;
    windStrength: number;
}) {
    const rotorRef = useRef<THREE.Group>(null);
    const pulseRef = useRef(0);
    const lastRpmRef = useRef(rpm);

    useFrame((state, delta) => {
        if (rotorRef.current) {
            // Smooth rotation along Y-axis for VAWT
            rotorRef.current.rotation.y += (rpm * Math.PI / 30) * delta;

            // Pulse effect when active and accelerating
            if (isActive && rpm > lastRpmRef.current) {
                pulseRef.current = Math.min(1, pulseRef.current + delta * 3);
            } else {
                pulseRef.current = Math.max(0, pulseRef.current - delta);
            }

            lastRpmRef.current = rpm;
        }
    });

    return (
        <Float speed={0.5} rotationIntensity={0} floatIntensity={0.1}>
            <group position={position}>
                {/* Pole from VAWT */}
                <mesh position={[0, -1, 0]}>
                    <cylinderGeometry args={[0.08, 0.1, 3]} />
                    <meshStandardMaterial
                        color="#64748b"
                        metalness={0.8}
                        roughness={0.2}
                    />
                </mesh>

                {/* Rotor assembly (VAWT style) */}
                <group ref={rotorRef} position={[0, 0, 0]}>
                    {/* Central Shaft connecting to pole */}
                    <mesh position={[0, 0, 0]}>
                        <cylinderGeometry args={[0.06, 0.06, 2.6]} />
                        <meshStandardMaterial color="#64748b" metalness={0.8} roughness={0.2} />
                    </mesh>

                    {[0, 120, 240].map((angle, i) => (
                        <group key={i} rotation={[0, (angle * Math.PI) / 180, 0]}>
                            {/* Horizontal Struts (Arms) */}
                            <mesh position={[0.3, 0.8, 0]} rotation={[0, 0, Math.PI / 2]}>
                                <cylinderGeometry args={[0.04, 0.04, 0.6]} />
                                <meshStandardMaterial color="#64748b" metalness={0.8} roughness={0.2} />
                            </mesh>
                            <mesh position={[0.3, -0.8, 0]} rotation={[0, 0, Math.PI / 2]}>
                                <cylinderGeometry args={[0.04, 0.04, 0.6]} />
                                <meshStandardMaterial color="#64748b" metalness={0.8} roughness={0.2} />
                            </mesh>

                            {/* Blade (Fin) */}
                            <mesh position={[0.6, 0, 0]}>
                                <boxGeometry args={[0.1, 2.5, 0.6]} />
                                <meshStandardMaterial
                                    color="#e2e8f0"
                                    emissive={isActive ? "#0ea5e9" : "#000000"}
                                    emissiveIntensity={0.5 + pulseRef.current * 0.5}
                                    metalness={0.3}
                                    roughness={0.1}
                                />
                            </mesh>
                        </group>
                    ))}
                </group>

                {/* Glow effect for activity */}
                {isActive && rpm > 10 && (
                    <pointLight
                        position={[0, 0, 0]}
                        intensity={0.5 + pulseRef.current * 0.5}
                        color="#0ea5e9"
                        distance={3}
                        decay={2}
                    />
                )}
            </group>
        </Float>
    );
}


// Enhanced Road with animated details and better dimensions
const Road = React.memo(function Road() {
    const lineRefs = useRef<THREE.Mesh[]>([]);

    useFrame((state) => {
        // Animated road lines
        lineRefs.current.forEach((line, i) => {
            if (line) {
                const pulse = Math.sin(state.clock.elapsedTime * 2 + i) * 0.1 + 0.9;
                (line.material as THREE.MeshBasicMaterial).opacity = 0.8 * pulse;
            }
        });
    });

    const roadTexture = useMemo(() => {
        const tex = getAsphaltTexture().clone();
        tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
        tex.repeat.set(ROAD_LENGTH / 4, ROAD_WIDTH / 4);
        tex.needsUpdate = true;
        return tex;
    }, []);

    return (
        <group position={[0, -0.5, 0]}>
            {/* Main road surface with subtle texture */}
            <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
                <planeGeometry args={[ROAD_LENGTH, ROAD_WIDTH]} />
                <meshStandardMaterial
                    map={roadTexture}
                    roughness={0.9}
                    metalness={0.1}
                />
            </mesh>

            {/* Animated center dashed lines */}
            {Array.from({ length: Math.floor(ROAD_LENGTH / 4) }).map((_, i) => {
                const x = -ROAD_LENGTH / 2 + (i * 4) + 2;
                return (
                    <mesh
                        key={i}
                        ref={el => lineRefs.current[i] = el!}
                        position={[x, 0.01, 0]}
                        rotation={[-Math.PI / 2, 0, 0]}
                    >
                        <planeGeometry args={[2, 0.1]} />
                        <meshBasicMaterial color="white" transparent opacity={0.8} />
                    </mesh>
                );
            })}

            {/* Lane markings with slight glow */}
            <mesh position={[0, 0.01, -ROAD_WIDTH / 3]} rotation={[-Math.PI / 2, 0, 0]}>
                <planeGeometry args={[ROAD_LENGTH, 0.15]} />
                <meshStandardMaterial
                    color="#fbbf24"
                    emissive="#fbbf24"
                    emissiveIntensity={0.1}
                />
            </mesh>
            <mesh position={[0, 0.01, ROAD_WIDTH / 3]} rotation={[-Math.PI / 2, 0, 0]}>
                <planeGeometry args={[ROAD_LENGTH, 0.15]} />
                <meshStandardMaterial
                    color="#fbbf24"
                    emissive="#fbbf24"
                    emissiveIntensity={0.1}
                />
            </mesh>

            {/* Road edges - contained within road length */}
            <mesh position={[0, 0.02, -ROAD_WIDTH / 2]} rotation={[-Math.PI / 2, 0, 0]}>
                <planeGeometry args={[ROAD_LENGTH, 0.3]} />
                <meshStandardMaterial color="#475569" roughness={0.8} />
            </mesh>
            <mesh position={[0, 0.02, ROAD_WIDTH / 2]} rotation={[-Math.PI / 2, 0, 0]}>
                <planeGeometry args={[ROAD_LENGTH, 0.3]} />
                <meshStandardMaterial color="#475569" roughness={0.8} />
            </mesh>

            {/* Roadside grass - same length as road, positioned next to it */}
            <mesh position={[0, -0.01, -ROAD_WIDTH / 2 - 2.5]} rotation={[-Math.PI / 2, 0, 0]}>
                <planeGeometry args={[ROAD_LENGTH, 5]} />
                <meshStandardMaterial color="#15803d" roughness={1} />
            </mesh>
            <mesh position={[0, -0.01, ROAD_WIDTH / 2 + 2.5]} rotation={[-Math.PI / 2, 0, 0]}>
                <planeGeometry args={[ROAD_LENGTH, 5]} />
                <meshStandardMaterial color="#15803d" roughness={1} />
            </mesh>
        </group>
    );
});

// Atmospheric particles for wind visualization (optimized)
function WindParticles({ windStrength = 1 }: { windStrength?: number }) {
    const particlesRef = useRef<THREE.Points>(null);
    const particleCount = 50; // Reduced from 200 for better performance
    const lastUpdateRef = useRef(0);
    const UPDATE_INTERVAL = 33; // ~30fps for particle updates

    const [positions, colors] = useMemo(() => {
        const pos = new Float32Array(particleCount * 3);
        const col = new Float32Array(particleCount * 3);

        for (let i = 0; i < particleCount; i++) {
            const i3 = i * 3;
            // Random positions along the road
            pos[i3] = Math.random() * ROAD_LENGTH - ROAD_LENGTH / 2;
            pos[i3 + 1] = Math.random() * 3 + 2; // Above ground
            pos[i3 + 2] = (Math.random() - 0.5) * 16; // Increased for wider road

            // Blue to cyan gradient colors
            const color = new THREE.Color(
                0x0ea5e9
            ).lerp(new THREE.Color(0x22d3ee), Math.random());

            col[i3] = color.r;
            col[i3 + 1] = color.g;
            col[i3 + 2] = color.b;
        }

        return [pos, col];
    }, []);

    useFrame((state) => {
        if (!particlesRef.current) return;

        const currentTime = state.clock.elapsedTime * 1000;
        if (currentTime - lastUpdateRef.current < UPDATE_INTERVAL) {
            return;
        }
        lastUpdateRef.current = currentTime;

        const positions = (particlesRef.current.geometry.attributes.position as THREE.BufferAttribute).array;

        for (let i = 0; i < particleCount; i++) {
            const i3 = i * 3;

            // Move particles with wind
            positions[i3] += windStrength * 0.02;

            // Add some vertical movement (simplified)
            positions[i3 + 1] += Math.sin(state.clock.elapsedTime * 0.5 + i) * 0.005;

            // Reset if out of bounds
            if (positions[i3] > ROAD_LENGTH / 2 + 5) {
                positions[i3] = -ROAD_LENGTH / 2 - 5;
                positions[i3 + 1] = Math.random() * 3 + 2;
                positions[i3 + 2] = (Math.random() - 0.5) * 16;
            }
        }

        particlesRef.current.geometry.attributes.position.needsUpdate = true;
    });

    return (
        <points ref={particlesRef}>
            <bufferGeometry>
                <bufferAttribute
                    attach="attributes-position"
                    count={particleCount}
                    array={positions}
                    itemSize={3}
                    args={[positions, 3]}
                />
                <bufferAttribute
                    attach="attributes-color"
                    count={particleCount}
                    array={colors}
                    itemSize={3}
                    args={[colors, 3]}
                />
            </bufferGeometry>
            <pointsMaterial
                size={0.1}
                vertexColors={true}
                transparent
                opacity={0.6}
                sizeAttenuation
                blending={THREE.AdditiveBlending}
            />
        </points>
    );
}

// Enhanced Physics Engine with natural wind influence
function PhysicsEngine({ params, onUpdate }: {
    params: SimulationParams;
    onUpdate: (data: TelemetryData) => void;
}) {
    const [cars, setCars] = useState<CarState[]>([]);

    // Initialize turbines state with proper initial values
    const [turbines, setTurbines] = useState<TurbineState[]>(() => {
        const numTurbinesPerSide = Math.ceil(params.numTurbines / 2);
        const spacing = ROAD_LENGTH / (numTurbinesPerSide + 1);
        const initialTurbines: TurbineState[] = [];

        // Left side turbines
        for (let i = 0; i < numTurbinesPerSide; i++) {
            const x = -ROAD_LENGTH / 2 + spacing * (i + 1);
            initialTurbines.push({
                id: i,
                rpm: Math.random() * 10,
                torque: 0,
                power: 0,
                x,
                side: 'left',
                rotation: 0,
                rotationSpeed: 0,
                currentWindSpeed: 0
            });
        }

        // Right side turbines
        const numRightTurbines = params.numTurbines - numTurbinesPerSide;
        for (let i = 0; i < numRightTurbines; i++) {
            const x = -ROAD_LENGTH / 2 + spacing * (i + 1);
            initialTurbines.push({
                id: numTurbinesPerSide + i,
                rpm: Math.random() * 10,
                torque: 0,
                power: 0,
                x,
                side: 'right',
                rotation: 0,
                rotationSpeed: 0,
                currentWindSpeed: 0
            });
        }

        return initialTurbines;
    });

    const lastUpdateTime = useRef(Date.now());
    const simulationTime = useRef(0);
    const lastSpawnTime = useRef(0);
    const nextCarId = useRef(0);
    const globalWindRef = useRef(0.2); // Base wind speed

    // Initialize turbines with natural wind
    useEffect(() => {
        const numTurbinesPerSide = Math.ceil(params.numTurbines / 2);
        const spacing = ROAD_LENGTH / (numTurbinesPerSide + 1);
        const newTurbines: TurbineState[] = [];

        // Left side turbines
        for (let i = 0; i < numTurbinesPerSide; i++) {
            const x = -ROAD_LENGTH / 2 + spacing * (i + 1);
            newTurbines.push({
                id: i,
                rpm: Math.random() * 10, // Start with some rotation from natural wind
                torque: 0,
                power: 0,
                x,
                side: 'left',
                rotation: 0,
                rotationSpeed: 0,
                currentWindSpeed: 0
            });
        }

        // Right side turbines - ensure proper distribution
        const numRightTurbines = params.numTurbines - numTurbinesPerSide;
        for (let i = 0; i < numRightTurbines; i++) {
            const x = -ROAD_LENGTH / 2 + spacing * (i + 1);
            newTurbines.push({
                id: numTurbinesPerSide + i,
                rpm: Math.random() * 10,
                torque: 0,
                power: 0,
                x,
                side: 'right',
                rotation: 0,
                rotationSpeed: 0,
                currentWindSpeed: 0
            });
        }

        setTurbines(newTurbines);
    }, [params.numTurbines]);

    // Natural wind variation
    useEffect(() => {
        const interval = setInterval(() => {
            // Gentle wind variation - Reduced to let cars dominate
            globalWindRef.current = 0.1 + Math.random() * 0.2;
        }, 3000); // Change every 3 seconds

        return () => clearInterval(interval);
    }, []);

    // Spawn cars with smooth timing handled in useFrame now
    // useEffect for cars removed to prevent conflict


    useFrame((state, delta) => {
        const currentTime = Date.now();
        const effectiveDelta = delta * params.simSpeed;
        // Spawn cars logic moved to useFrame for synchronization
        // To respect simSpeed, the interval check should be against simulation time, not real time.
        // Or simply scale the interval check by simSpeed (faster interval for faster simSpeed).
        const spawnInterval = (60000 / params.trafficDensity) / params.simSpeed;

        if (currentTime - lastSpawnTime.current > spawnInterval) {
            const lane = (nextCarId.current % 2) as 0 | 1;
            const vehicleTypes = Object.values(VEHICLE_TYPES);
            const randomType = vehicleTypes[Math.floor(Math.random() * vehicleTypes.length)];
            const offset = Math.random() * 0.5;

            setCars(prev => [...prev, {
                id: nextCarId.current++,
                x: lane === 0 ? -ROAD_LENGTH / 2 : ROAD_LENGTH / 2,
                lane: lane,
                speed: params.vehicleSpeed / 3.6,
                offset,
                type: randomType
            }]);
            lastSpawnTime.current = currentTime;
        }

        // Update car positions with smooth movement
        setCars(prev =>
            prev.map(car => ({
                ...car,
                // Lane 0 moves right (+x), Lane 1 moves left (-x)
                x: car.x + (car.lane === 0 ? car.speed : -car.speed) * effectiveDelta * (0.8 + Math.sin(state.clock.elapsedTime + car.offset) * 0.1)
            })).filter(car => car.lane === 0 ? car.x < ROAD_LENGTH / 2 : car.x > -ROAD_LENGTH / 2)
        );

        // Calculate turbine physics with natural wind influence
        const updatedTurbines = turbines.map((turbine, index) => {
            // Natural wind effect (always present)
            const naturalWind = globalWindRef.current +
                Math.sin(state.clock.elapsedTime * 0.5 + turbine.x * 0.1) * 0.2;

            let carWindEffect = 0;
            let maxCarEffect = 0;

            // Car wind effect (slight increase when car is near)
            cars.forEach(car => {
                const distance = Math.abs(car.x - turbine.x);
                if (distance < 8) { // Reduced influence radius for subtle effect
                    const isAligned = (turbine.side === 'left' && car.lane === 0) ||
                        (turbine.side === 'right' && car.lane === 1);

                    if (isAligned) {
                        const proximityFactor = Math.pow(1 - (distance / 8), 1.5);
                        const vehicleEffect = params.vehicleDrag * (car.speed / 20);

                        // Strong effect: Cars significantly impact wind speed
                        const carEffect = vehicleEffect * proximityFactor * 2.5;
                        carWindEffect += carEffect;
                        maxCarEffect = Math.max(maxCarEffect, carEffect);
                    }
                }
            });

            // Combine natural wind and car effect
            const targetWindSpeed = naturalWind + carWindEffect;

            // Smooth wind speed transition (Attack/Decay)
            // Rise fast when car passes, decay slow to bridge gaps
            const attack = 3.0;
            const decay = 0.5;
            const smoothing = targetWindSpeed > turbine.currentWindSpeed ? attack : decay;

            const smoothedWind = turbine.currentWindSpeed + (targetWindSpeed - turbine.currentWindSpeed) * delta * smoothing;

            // Smooth RPM response
            const maxRpm = 150; // Realistic HAWT RPM
            const targetRpm = Math.min(maxRpm, smoothedWind * 25);

            // Smooth acceleration with inertia
            const responseFactor = 0.8;
            const newRpm = turbine.rpm + (targetRpm - turbine.rpm) * responseFactor * delta * 3;

            // Calculate realistic power output
            const sweptArea = Math.PI * Math.pow(2.4, 2); // Blade length 2.4m
            const windPower = 0.5 * AIR_DENSITY * sweptArea * Math.pow(smoothedWind, 3);
            const efficiency = 0.35; // Betz limit for HAWT
            const power = windPower * efficiency;

            return {
                ...turbine,
                rpm: Math.max(0, newRpm),
                torque: smoothedWind * 0.1,
                power: Math.max(0, power),
                rotationSpeed: (newRpm * Math.PI) / 30,
                rotation: turbine.rotation + turbine.rotationSpeed * delta,
                currentWindSpeed: smoothedWind
            };
        });

        setTurbines(updatedTurbines);

        // Update telemetry
        const now = Date.now();
        if (now - lastUpdateTime.current > 200) {
            lastUpdateTime.current = now;

            const totalPower = updatedTurbines.reduce((sum, t) => sum + t.power, 0);
            const avgRpm = updatedTurbines.reduce((sum, t) => sum + t.rpm, 0) / updatedTurbines.length;
            const avgWind = updatedTurbines.reduce((sum, t) => {
                const windFromPower = Math.cbrt(t.power / (0.5 * AIR_DENSITY * 4.5 * 0.35));
                return sum + windFromPower;
            }, 0) / updatedTurbines.length;

            onUpdate({
                time: now,
                rpm: Math.round(avgRpm),
                power: parseFloat(totalPower.toFixed(2)),
                windSpeed: parseFloat((avgWind * 3.6).toFixed(1)),
                cars: cars.length
            });
        }
    });

    // Check if car is near turbine
    const getCarActiveStatus = (car: CarState) => {
        return turbines.some(turbine => {
            const distance = Math.abs(car.x - turbine.x);
            const isAligned = (turbine.side === 'left' && car.lane === 0) ||
                (turbine.side === 'right' && car.lane === 1);
            return distance < 8 && isAligned;
        });
    };

    // Calculate turbine positions
    const turbinePositions = useMemo(() => {
        const positions: Array<[number, number, number]> = [];
        const numTurbinesPerSide = Math.ceil(params.numTurbines / 2);
        const spacing = ROAD_LENGTH / (numTurbinesPerSide + 1);

        for (let i = 0; i < params.numTurbines; i++) {
            const isLeftSide = i < numTurbinesPerSide;
            const sideIndex = isLeftSide ? i : i - numTurbinesPerSide;
            const x = -ROAD_LENGTH / 2 + spacing * (sideIndex + 1);
            const z = isLeftSide ? -ROAD_WIDTH / 2 - params.turbineDist : ROAD_WIDTH / 2 + params.turbineDist;
            // Lift turbines up so they don't clip through the ground (Tower height 4, center 0 -> extends -2 to 2. Road is at -0.5. lifting to 1.5 puts bottom at -0.5)
            positions.push([x, 2.0, z]);
        }

        return positions;
    }, [params.numTurbines, params.turbineDist]);

    return (
        <>
            <Road />

            {/* Wind particles for atmosphere */}
            <WindParticles windStrength={globalWindRef.current} />

            {/* Render turbines */}
            {turbinePositions.map((position, index) => {
                const turbine = turbines[index];
                if (!turbine) return null;

                const isActive = cars.some(car => {
                    const distance = Math.abs(car.x - position[0]);
                    const isAligned = (index < Math.ceil(params.numTurbines / 2) && car.lane === 0) ||
                        (index >= Math.ceil(params.numTurbines / 2) && car.lane === 1);
                    return distance < 8 && isAligned;
                });

                return (
                    <HAWT
                        key={turbine.id}
                        position={position}
                        rpm={turbine.rpm}
                        side={index < Math.ceil(params.numTurbines / 2) ? 'left' : 'right'}
                        isActive={isActive}
                        windStrength={globalWindRef.current}
                    />
                );
            })}

            {/* Render cars */}
            {cars.map(car => {
                const laneZ = car.lane === 0 ? -ROAD_WIDTH / 4 : ROAD_WIDTH / 4;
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
        </>
    );
}

// --- MAIN COMPONENT ---

export default function PolishedWindmillSimulation({ simSpeed }: { simSpeed?: number }) {
    const [params, setParams] = useState<SimulationParams>({
        trafficDensity: 45,
        vehicleSpeed: 30,
        vehicleDrag: 0.8,
        turbineDist: 2,
        numTurbines: 6,
        simSpeed: 1
    });

    const [telemetry, setTelemetry] = useState<TelemetryData[]>([]);
    const [totalEnergy, setTotalEnergy] = useState(0);
    const [stats, setStats] = useState({
        currentPower: 0,
        currentRpm: 0,
        currentWind: 0,
        activeCars: 0
    });

    // Sync external simSpeed prop
    useEffect(() => {
        if (simSpeed !== undefined) {
            setParams(p => ({ ...p, simSpeed }));
        }
    }, [simSpeed]);

    // Handle physics updates
    const handlePhysicsUpdate = useRef((data: TelemetryData) => {
        setTelemetry(prev => {
            const newData = [...prev, data];
            if (newData.length > 60) newData.shift();
            return newData;
        });

        setTotalEnergy(prev => prev + (data.power * 0.2 / 3600));

        setStats({
            currentPower: data.power,
            currentRpm: data.rpm,
            currentWind: data.windSpeed,
            activeCars: data.cars
        });
    }).current;

    const turbinesPerSide = Math.ceil(params.numTurbines / 2);

    return (
        <div className="flex flex-col gap-6 w-full min-h-[600px]">
            {/* 3D Visualization */}
            <div className="w-full h-[60vh] min-h-[400px] rounded-2xl overflow-hidden bg-gradient-to-b from-slate-900 to-blue-950 relative">
                <Canvas
                    shadows
                    camera={{ position: [0, 20, 35], fov: 50 }}
                    gl={{
                        antialias: true,
                        alpha: false,
                        powerPreference: "high-performance"
                    }}
                    style={{ width: '100%', height: '100%' }}
                >
                    <color attach="background" args={['#0f172a']} />

                    {/* Enhanced lighting */}
                    <ambientLight intensity={0.8} color="#e2e8f0" />
                    <directionalLight
                        position={[20, 30, 20]}
                        intensity={1.2}
                        castShadow
                        shadow-mapSize={[2048, 2048]}
                        shadow-camera-left={-30}
                        shadow-camera-right={30}
                        shadow-camera-top={30}
                        shadow-camera-bottom={-30}
                        color="#ffffff"
                    />
                    <pointLight position={[0, 15, 0]} intensity={0.3} color="#22d3ee" />
                    <hemisphereLight
                        groundColor="#0f172a"
                        color="#1e293b"
                        intensity={0.5}
                    />

                    <Environment preset="sunset" />

                    <OrbitControls
                        autoRotate={true}
                        autoRotateSpeed={0.5}
                        enablePan={true}
                        enableZoom={true}
                        enableRotate={true}
                        maxPolarAngle={Math.PI / 2}
                        minDistance={10}
                        maxDistance={50}
                        target={[0, 5, 0]}
                        enableDamping
                        dampingFactor={0.05}
                    />

                    <PhysicsEngine params={params} onUpdate={handlePhysicsUpdate} />
                </Canvas>
            </div>

            {/* Controls & Dashboard */}
            <div className="grid lg:grid-cols-3 gap-6">
                {/* Control Panel */}
                <Card className="p-6 bg-gradient-to-br from-slate-900/90 to-slate-800/90 border-slate-700 backdrop-blur-sm shadow-2xl">
                    <div className="flex items-center gap-3 mb-6">
                        <div className="p-2 bg-cyan-500/20 rounded-lg">
                            <Activity className="w-6 h-6 text-cyan-400" />
                        </div>
                        <div>
                            <h3 className="font-bold text-lg">Simulation Controls</h3>
                            <p className="text-sm text-slate-400">Adjust parameters in real-time</p>
                        </div>
                    </div>

                    <div className="space-y-6">
                        <div className="space-y-3">
                            <div className="flex justify-between items-center">
                                <Label className="text-sm font-medium">Wind Turbines</Label>
                                <span className="text-sm bg-slate-800 px-2 py-1 rounded">{params.numTurbines} total</span>
                            </div>
                            <Slider
                                value={[params.numTurbines]}
                                min={2}
                                max={12}
                                step={2}
                                onValueChange={([v]) => setParams(p => ({ ...p, numTurbines: v }))}
                                className="w-full"
                            />
                            <div className="text-xs text-slate-400 flex justify-between">
                                <span>Low Density</span>
                                <span>{turbinesPerSide} per side</span>
                                <span>High Density</span>
                            </div>
                        </div>

                        <div className="space-y-3">
                            <div className="flex justify-between items-center">
                                <Label className="text-sm font-medium">Traffic Flow</Label>
                                <span className="text-sm bg-slate-800 px-2 py-1 rounded">{params.trafficDensity} cars/min</span>
                            </div>
                            <Slider
                                value={[params.trafficDensity]}
                                min={5}
                                max={60}
                                step={5}
                                onValueChange={([v]) => setParams(p => ({ ...p, trafficDensity: v }))}
                                className="w-full"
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
                                className="w-full"
                            />
                        </div>

                        <div className="space-y-3">
                            <div className="flex justify-between items-center">
                                <Label className="text-sm font-medium">Aerodynamic Drag</Label>
                                <span className="text-sm bg-slate-800 px-2 py-1 rounded">Cd: {params.vehicleDrag}</span>
                            </div>
                            <Slider
                                value={[params.vehicleDrag]}
                                min={0.2}
                                max={1.5}
                                step={0.1}
                                onValueChange={([v]) => setParams(p => ({ ...p, vehicleDrag: v }))}
                                className="w-full"
                            />
                        </div>


                    </div>
                </Card>

                {/* Energy Performance Stats */}
                <Card className="lg:col-span-2 p-6 bg-gradient-to-br from-slate-900/90 to-slate-800/90 border-slate-700 backdrop-blur-sm shadow-2xl">
                    <div className="flex items-center gap-3 mb-6">
                        <div className="p-2 bg-cyan-500/20 rounded-lg">
                            <Gauge className="w-6 h-6 text-cyan-400" />
                        </div>
                        <div>
                            <h3 className="font-bold text-lg">Energy Performance</h3>
                            <p className="text-sm text-slate-400">Real-time monitoring of wind turbine system</p>
                        </div>
                    </div>

                    {/* Stats Summary - No Graph */}
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                        <div className="bg-slate-800/50 p-4 rounded-lg">
                            <div className="flex items-center gap-2 text-slate-400 mb-2">
                                <Zap className="w-4 h-4" />
                                <span>Total Energy</span>
                            </div>
                            <div className="text-2xl font-bold text-green-400">{totalEnergy.toFixed(2)} Wh</div>
                        </div>
                        <div className="bg-slate-800/50 p-4 rounded-lg">
                            <div className="flex items-center gap-2 text-slate-400 mb-2">
                                <Activity className="w-4 h-4" />
                                <span>Current Power</span>
                            </div>
                            <div className="text-2xl font-bold text-yellow-400">{stats.currentPower.toFixed(1)} W</div>
                        </div>

                        <div className="bg-slate-800/50 p-4 rounded-lg">
                            <div className="flex items-center gap-2 text-slate-400 mb-2">
                                <WindIcon className="w-4 h-4" />
                                <span>Wind Speed</span>
                            </div>
                            <div className="text-2xl font-bold text-cyan-400">{stats.currentWind} km/h</div>
                        </div>
                        <div className="bg-slate-800/50 p-4 rounded-lg">
                            <div className="flex items-center gap-2 text-slate-400 mb-2">
                                <RefreshCw className="w-4 h-4" />
                                <span>Turbine RPM</span>
                            </div>
                            <div className="text-2xl font-bold text-blue-400">{stats.currentRpm} RPM</div>
                        </div>
                    </div>

                    {/* Additional Stats Row */}
                    <div className="mt-4 bg-slate-800/30 p-4 rounded-lg">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2 text-slate-400">
                                <Activity className="w-4 h-4" />
                                <span>Active Vehicles</span>
                            </div>
                            <div className="text-xl font-bold text-emerald-400">{stats.activeCars}</div>
                        </div>
                    </div>
                </Card>
            </div>
        </div>
    );
}