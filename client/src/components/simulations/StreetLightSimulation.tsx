import { useRef, useState, useMemo, useEffect } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, PerspectiveCamera, Stars, Environment } from '@react-three/drei';
import * as THREE from 'three';
import { Card } from '@/components/ui/card';
import { Slider } from '@/components/ui/slider';
import { Label } from '@/components/ui/label';
import { Sun, Moon, Lightbulb, Play, Gauge, Settings2 } from 'lucide-react';

// --- CINEMATIC CONSTANTS ---
const ROAD_LENGTH = 40;
const ROAD_WIDTH = 6;

import { Car, VEHICLE_TYPES } from '@/components/VehicleModels';

// --- ROAD COMPONENT ---
function CinematicRoad({ roadLength }: { roadLength: number }) {
    const roadTexture = useMemo(() => {
        const canvas = document.createElement('canvas');
        canvas.width = 512;
        canvas.height = 512;
        const ctx = canvas.getContext('2d')!;
        ctx.fillStyle = '#334155';
        ctx.fillRect(0, 0, 512, 512);
        for (let i = 0; i < 5000; i++) {
            const x = Math.random() * 512;
            const y = Math.random() * 512;
            const b = Math.random() * 50;
            ctx.fillStyle = `rgba(${b}, ${b}, ${b}, 0.3)`;
            ctx.fillRect(x, y, 2, 2);
        }
        const texture = new THREE.CanvasTexture(canvas);
        texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
        texture.repeat.set(roadLength / 4, ROAD_WIDTH / 4);
        return texture;
    }, [roadLength]);

    return (
        <group position={[0, -0.5, 0]}>
            <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
                <planeGeometry args={[roadLength, ROAD_WIDTH, 50, 50]} />
                <meshStandardMaterial map={roadTexture} roughness={0.95} metalness={0.05} />
            </mesh>
            {Array.from({ length: Math.floor(roadLength / 4) }).map((_, i) => (
                <mesh key={i} position={[-roadLength / 2 + (i * 4) + 2, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                    <planeGeometry args={[2, 0.15]} />
                    <meshBasicMaterial color="white" opacity={0.9} transparent />
                </mesh>
            ))}
            <mesh position={[0, 0.01, -ROAD_WIDTH / 2]} rotation={[-Math.PI / 2, 0, 0]}>
                <planeGeometry args={[roadLength, 0.3]} />
                <meshStandardMaterial color="#cbd5e1" />
            </mesh>
            <mesh position={[0, 0.01, ROAD_WIDTH / 2]} rotation={[-Math.PI / 2, 0, 0]}>
                <planeGeometry args={[roadLength, 0.3]} />
                <meshStandardMaterial color="#cbd5e1" />
            </mesh>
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

// --- STREET LIGHT COMPONENT ---
function StreetLight({ position, isOn }: { position: [number, number, number]; isOn: boolean }) {
    const lightTarget = useRef(new THREE.Object3D());
    const spotLightRef = useRef<THREE.SpotLight>(null);
    const pointLightRef = useRef<THREE.PointLight>(null);
    const glowGroupRef = useRef<THREE.Group>(null);
    const spriteRef = useRef<THREE.Sprite>(null);

    // Random seed for independent flickering
    const seed = useMemo(() => Math.random() * 100, []);

    // Generate soft glow texture for "blur" effect
    const glowTexture = useMemo(() => {
        const canvas = document.createElement('canvas');
        canvas.width = 128;
        canvas.height = 128;
        const ctx = canvas.getContext('2d')!;
        const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
        gradient.addColorStop(0, 'rgba(255, 253, 240, 1)'); // Warm White
        gradient.addColorStop(0.4, 'rgba(255, 250, 220, 0.4)');
        gradient.addColorStop(0.7, 'rgba(255, 255, 255, 0.05)');
        gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, 128, 128);
        return new THREE.CanvasTexture(canvas);
    }, []);

    // Generate beam texture for soft vertical fade
    const beamTexture = useMemo(() => {
        const canvas = document.createElement('canvas');
        canvas.width = 32;
        canvas.height = 256;
        const ctx = canvas.getContext('2d')!;
        const gradient = ctx.createLinearGradient(0, 0, 0, 256);
        gradient.addColorStop(0, 'rgba(255, 255, 255, 0)'); // Top tip (faded slightly to avoid sharp point)
        gradient.addColorStop(0.1, 'rgba(255, 255, 255, 0.8)'); // Bright near source
        gradient.addColorStop(0.8, 'rgba(255, 255, 255, 0.1)'); // Fading down
        gradient.addColorStop(1, 'rgba(255, 255, 255, 0)'); // Bottom transparent
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, 32, 256);
        const tex = new THREE.CanvasTexture(canvas);
        tex.minFilter = THREE.LinearFilter;
        tex.magFilter = THREE.LinearFilter;
        return tex;
    }, []);

    // Throttle animation updates to ~20fps for better performance
    const lastUpdateTimeRef = useRef(0);
    const UPDATE_INTERVAL = 50; // milliseconds (~20fps)

    useFrame(({ scene, clock }) => {
        // Ensure target is added to scene so light can point to it
        if (lightTarget.current.parent !== scene) {
            scene.add(lightTarget.current);
            lightTarget.current.position.set(position[0] + 1, 0, position[2]);
        }

        if (isOn) {
            const currentTime = clock.elapsedTime * 1000;

            // Only update animations at throttled rate
            if (currentTime - lastUpdateTimeRef.current < UPDATE_INTERVAL) {
                return;
            }
            lastUpdateTimeRef.current = currentTime;

            const t = clock.elapsedTime;

            // 1. SIMPLIFIED DYNAMIC INTENSITY FLICKER (reduced calculations)
            const flicker = Math.sin(t * 2 + seed) * 0.05 + Math.sin(t * 7 + seed) * 0.02;

            const baseIntensity = 60;
            const dynamicIntensity = baseIntensity + flicker * 12;

            if (spotLightRef.current) spotLightRef.current.intensity = dynamicIntensity;
            if (pointLightRef.current) pointLightRef.current.intensity = (dynamicIntensity / 60) * 8;

            // 2. ANIMATE GLOW SPRITE (The "Blur") - simplified
            if (spriteRef.current) {
                const spritePulse = 1.0 + Math.sin(t * 3 + seed) * 0.08;
                spriteRef.current.scale.setScalar(4 * spritePulse);
                spriteRef.current.material.opacity = 0.6 + flicker * 0.8;
            }

            // 3. ANIMATE VOLUMETRIC BEAM (Breathing) - simplified and batched
            if (glowGroupRef.current) {
                const breathing = Math.sin(t * 1.5 + seed) * 0.2 + 1;
                const baseOpacities = [0.03, 0.02, 0.01];

                glowGroupRef.current.children.forEach((mesh: any, i) => {
                    if (mesh.material) {
                        mesh.material.opacity = (baseOpacities[i] || 0.01) * breathing;
                    }
                });
            }
        }
    });

    // Cleanup target on unmount
    useEffect(() => {
        return () => {
            lightTarget.current.removeFromParent();
        };
    }, []);

    return (
        <group position={position}>
            {/* Pole */}
            <mesh position={[0, 3, 0]}>
                <cylinderGeometry args={[0.08, 0.12, 6]} />
                <meshStandardMaterial color="#1e293b" metalness={0.6} roughness={0.2} />
            </mesh>
            {/* Arm */}
            <mesh position={[0.5, 5.8, 0]} rotation={[0, 0, -Math.PI / 6]}>
                <cylinderGeometry args={[0.06, 0.06, 1.5]} />
                <meshStandardMaterial color="#1e293b" metalness={0.6} roughness={0.2} />
            </mesh>
            {/* Light Fixture */}
            <mesh position={[1, 6.2, 0]} rotation={[0, 0, Math.PI / 6]}>
                <boxGeometry args={[0.6, 0.15, 0.3]} />
                <meshStandardMaterial color="#334155" />
            </mesh>
            {/* Bulb (Emissive) */}
            <mesh position={[1, 6.1, 0]} rotation={[0, 0, Math.PI / 6]}>
                <boxGeometry args={[0.4, 0.02, 0.2]} />
                <meshStandardMaterial
                    color={isOn ? "#fef3c7" : "#cbd5e1"}
                    emissive={isOn ? "#fef3c7" : "#000000"}
                    emissiveIntensity={isOn ? 4 : 0}
                    toneMapped={false}
                />
            </mesh>

            {isOn && (
                <>
                    {/* Primary Downward SpotLight */}
                    <spotLight
                        ref={spotLightRef}
                        position={[1, 6, 0]}
                        target={lightTarget.current}
                        angle={1.0}
                        penumbra={1}
                        intensity={60}
                        distance={45}
                        decay={1.5}
                        color="#fef3c7"
                        castShadow
                        shadow-bias={-0.0001}
                    />

                    {/* Bulb PointLight */}
                    <pointLight
                        ref={pointLightRef}
                        position={[1, 6.1, 0]}
                        intensity={8}
                        distance={25}
                        decay={2}
                        color="#fef3c7"
                    />

                    {/* THE "BLUR" - Glow Sprite */}
                    <sprite ref={spriteRef} position={[1, 6, 0]}>
                        <spriteMaterial
                            map={glowTexture}
                            transparent
                            opacity={0.6}
                            color="#fef3c7"
                            blending={THREE.AdditiveBlending}
                            depthWrite={false}
                        />
                    </sprite>

                    {/* Volumetric Beam - Multiple Layers for Softness */}
                    <group
                        ref={glowGroupRef}
                        position={[1, 2.75, 0]}
                    >
                        {/* Core Beam */}
                        <mesh>
                            <coneGeometry args={[3.2, 6.5, 64, 1, true]} />
                            <meshBasicMaterial
                                map={beamTexture}
                                color="#fef3c7"
                                transparent
                                side={THREE.DoubleSide}
                                depthWrite={false}
                                blending={THREE.AdditiveBlending}
                            />
                        </mesh>
                        {/* Soft Outer Beam 1 */}
                        <mesh>
                            <coneGeometry args={[4.5, 6.5, 64, 1, true]} />
                            <meshBasicMaterial
                                map={beamTexture}
                                color="#fef3c7"
                                transparent
                                side={THREE.DoubleSide}
                                depthWrite={false}
                                blending={THREE.AdditiveBlending}
                            />
                        </mesh>
                        {/* Very Wide Faint Halo */}
                        <mesh>
                            <coneGeometry args={[6.0, 6.5, 64, 1, true]} />
                            <meshBasicMaterial
                                map={beamTexture}
                                color="#fef3c7"
                                transparent
                                side={THREE.DoubleSide}
                                depthWrite={false}
                                blending={THREE.AdditiveBlending}
                            />
                        </mesh>
                    </group>
                </>
            )}
        </group>
    );
}

// --- SCENE & LOGIC ---
function SimulationScene({
    timeOfDay,
    trafficDensity,
    vehicleSpeed,
    simSpeed
}: {
    timeOfDay: number;
    trafficDensity: number;
    vehicleSpeed: number;
    simSpeed: number;
}) {
    const carsRef = useRef<{ id: number, x: number, lane: 0 | 1, speed: number, type: string }[]>([]);
    const nextCarId = useRef(0);
    const lastSpawnTime = useRef(0);
    const [cars, setCars] = useState<any[]>([]);

    const isNight = timeOfDay > 18 || timeOfDay < 6;
    const sunPosition = useMemo(() => {
        const phi = (timeOfDay / 24) * Math.PI * 2 - Math.PI / 2;
        const radius = 50;
        return [
            Math.cos(phi) * radius,
            Math.sin(phi) * radius,
            -20
        ] as [number, number, number];
    }, [timeOfDay]);

    const skyColor = useMemo(() => {
        if (timeOfDay > 6 && timeOfDay < 18) return '#38bdf8'; // Day blue
        if (timeOfDay > 5 && timeOfDay <= 6) return '#fdba74'; // Sunrise
        if (timeOfDay >= 18 && timeOfDay < 19) return '#f97316'; // Sunset
        return '#0f172a'; // Night
    }, [timeOfDay]);

    useFrame((state, delta) => {
        // Adjust delta by simulation speed
        const effectiveDelta = delta * simSpeed;

        // Traffic Logic
        const spawnInterval = (60 / trafficDensity) / simSpeed;
        if (state.clock.elapsedTime - lastSpawnTime.current > spawnInterval) {
            const lane = (nextCarId.current % 2) as 0 | 1;
            const vehicleTypes = Object.values(VEHICLE_TYPES);
            const randomType = vehicleTypes[Math.floor(Math.random() * vehicleTypes.length)];

            // Base speed randomized around the vehicleSpeed setting
            const baseSpeed = vehicleSpeed / 3.6; // km/h to m/s
            const actualSpeed = baseSpeed + (Math.random() * 5 - 2.5);

            carsRef.current.push({
                id: nextCarId.current++,
                x: lane === 0 ? -ROAD_LENGTH / 2 : ROAD_LENGTH / 2,
                lane: lane,
                speed: actualSpeed,
                type: randomType
            });
            lastSpawnTime.current = state.clock.elapsedTime;
        }

        carsRef.current = carsRef.current.filter(car => {
            car.x += (car.lane === 0 ? car.speed : -car.speed) * effectiveDelta;
            return car.lane === 0 ? car.x < ROAD_LENGTH / 2 : car.x > -ROAD_LENGTH / 2;
        });

        // Force update to render cars
        setCars([...carsRef.current]);
    });

    return (
        <group>
            {/* Environment */}
            <color attach="background" args={[skyColor]} />
            <fog attach="fog" args={[skyColor, 10, 60]} />

            <ambientLight intensity={isNight ? 0.3 : 1.0} color={isNight ? "#475569" : "#e2e8f0"} />
            <directionalLight
                position={sunPosition}
                intensity={isNight ? 0 : 1.5}
                color={timeOfDay > 5 && timeOfDay < 7 ? "#fdba74" : "#ffffff"}
                castShadow
                shadow-mapSize={[2048, 2048]}
            />

            {/* HDR Environment for realistic lighting and reflections */}
            <Environment preset={isNight ? "night" : "sunset"} />

            {isNight && <Stars radius={100} depth={50} count={5000} factor={4} saturation={0} fade speed={1} />}

            {/* Road */}
            <CinematicRoad roadLength={ROAD_LENGTH} />

            {/* Street Lights */}
            {[-10, 0, 10].map((x, i) => (
                <group key={i}>
                    {/* Left Side */}
                    <StreetLight position={[x, -0.5, -ROAD_WIDTH / 2 - 1]} isOn={isNight} />
                    {/* Right Side */}
                    <StreetLight position={[x, -0.5, ROAD_WIDTH / 2 + 1]} isOn={isNight} />
                </group>
            ))}

            {/* Cars */}
            {cars.map(car => {
                const laneZ = car.lane === 0 ? -1.5 : 1.5;
                return (
                    <Car
                        key={car.id}
                        id={car.id}
                        x={car.x}
                        lane={car.lane}
                        isActive={isNight} // Headlights on at night
                        speedKmh={car.speed * 3.6}
                        type={car.type}
                        position={[car.x, -0.5, laneZ]}
                    />
                );
            })}
        </group>
    );
}

export default function StreetLightSimulation() {
    const [timeOfDay, setTimeOfDay] = useState(12); // Start at noon
    const [trafficDensity, setTrafficDensity] = useState(45);
    const [vehicleSpeed, setVehicleSpeed] = useState(30); // km/h
    const [simSpeed, setSimSpeed] = useState(1); // 1x, 2x, 3x
    const [autoTime, setAutoTime] = useState(false);

    useEffect(() => {
        if (!autoTime) return;
        const interval = setInterval(() => {
            setTimeOfDay(prev => (prev + 0.1 * simSpeed) % 24);
        }, 100);
        return () => clearInterval(interval);
    }, [autoTime, simSpeed]);

    const isNight = timeOfDay > 18 || timeOfDay < 6;

    return (
        <div className="flex flex-col gap-6 w-full min-h-[600px]">
            <div className="w-full h-[70vh] min-h-[500px] rounded-2xl overflow-hidden bg-slate-900 relative shadow-2xl">
                <Canvas shadows gl={{ antialias: true, toneMappingExposure: 1.1 }}>
                    <PerspectiveCamera makeDefault position={[0, 8, 20]} fov={50} />
                    <OrbitControls autoRotate={true} autoRotateSpeed={0.5} maxPolarAngle={Math.PI / 2.1} minDistance={10} maxDistance={40} />
                    <SimulationScene
                        timeOfDay={timeOfDay}
                        trafficDensity={trafficDensity}
                        vehicleSpeed={vehicleSpeed}
                        simSpeed={simSpeed}
                    />
                </Canvas>

                {/* Status Overlay */}
                <div className="absolute top-4 right-4 px-6 py-4 bg-black/60 rounded-xl backdrop-blur-lg border border-white/10">
                    <div className="flex items-center gap-4">
                        <div className={`p-2 rounded-full ${isNight ? 'bg-indigo-500/20' : 'bg-orange-500/20'}`}>
                            {isNight ? <Moon className="w-6 h-6 text-indigo-400" /> : <Sun className="w-6 h-6 text-orange-400" />}
                        </div>
                        <div>
                            <div className="text-xs text-muted-foreground uppercase tracking-wider">Time</div>
                            <div className="text-xl font-bold text-white">
                                {Math.floor(timeOfDay).toString().padStart(2, '0')}:
                                {Math.floor((timeOfDay % 1) * 60).toString().padStart(2, '0')}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Speed Multiplier Overlay */}
                <div className="absolute top-4 left-4 flex gap-2">
                    {[1, 2, 3].map((speed) => (
                        <button
                            key={speed}
                            onClick={() => setSimSpeed(speed)}
                            className={`px-3 py-1.5 rounded-lg text-sm font-bold backdrop-blur-md transition-all ${simSpeed === speed
                                ? 'bg-white text-black shadow-lg'
                                : 'bg-black/40 text-white/70 hover:bg-black/60 hover:text-white'
                                }`}
                        >
                            {speed}x
                        </button>
                    ))}
                </div>
            </div>

            <Card className="p-6 bg-gradient-to-br from-slate-900/90 to-slate-800/90 border-slate-700 backdrop-blur-sm">
                <div className="flex items-center gap-3 mb-6">
                    <div className="p-2 bg-indigo-500/20 rounded-lg">
                        <Settings2 className="w-6 h-6 text-indigo-400" />
                    </div>
                    <h3 className="font-bold text-lg text-white">Simulation Controls</h3>
                </div>

                <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
                    {/* Time Control */}
                    <div className="space-y-4">
                        <div className="flex justify-between items-center">
                            <Label className="text-slate-200">Time of Day</Label>
                            <span className="text-sm font-mono text-slate-400">{timeOfDay.toFixed(1)}h</span>
                        </div>
                        <Slider
                            value={[timeOfDay]}
                            min={0}
                            max={24}
                            step={0.1}
                            onValueChange={([v]) => {
                                setTimeOfDay(v);
                                setAutoTime(false);
                            }}
                            className="w-full"
                        />
                        <button
                            onClick={() => setAutoTime(!autoTime)}
                            className={`w-full py-2 px-4 rounded-lg font-medium text-sm flex items-center justify-center gap-2 transition-colors ${autoTime
                                ? 'bg-indigo-600 text-white hover:bg-indigo-500'
                                : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
                                }`}
                        >
                            {autoTime ? <Play className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4" />}
                            {autoTime ? 'Pause Cycle' : 'Start Cycle'}
                        </button>
                    </div>

                    {/* Traffic Density */}
                    <div className="space-y-4">
                        <div className="flex justify-between items-center">
                            <Label className="text-slate-200">Traffic Density</Label>
                            <span className="text-sm font-mono text-slate-400">{trafficDensity} v/m</span>
                        </div>
                        <Slider
                            value={[trafficDensity]}
                            min={5}
                            max={60}
                            step={5}
                            onValueChange={([v]) => setTrafficDensity(v)}
                        />
                        <div className="text-xs text-slate-500 mt-2">
                            Vehicles per minute
                        </div>
                    </div>

                    {/* Vehicle Speed */}
                    <div className="space-y-4">
                        <div className="flex justify-between items-center">
                            <Label className="text-slate-200">Vehicle Speed</Label>
                            <span className="text-sm font-mono text-slate-400">{vehicleSpeed} km/h</span>
                        </div>
                        <Slider
                            value={[vehicleSpeed]}
                            min={20}
                            max={120}
                            step={10}
                            onValueChange={([v]) => setVehicleSpeed(v)}
                        />
                        <div className="flex items-center gap-2 text-xs text-slate-500 mt-2">
                            <Gauge className="w-3 h-3" /> Average speed
                        </div>
                    </div>

                    {/* Info / Legend */}
                    <div className="bg-slate-800/50 p-4 rounded-lg border border-slate-700/50">
                        <h4 className="font-semibold text-slate-300 text-sm mb-2">Smart Street Lights</h4>
                        <p className="text-xs text-slate-400 leading-relaxed">
                            System activates when sensors detect low ambient light (<span className="text-indigo-400">18:00 - 06:00</span>).
                            Adjust simulation speed (top-left) to observe the day/night transitions faster.
                        </p>
                    </div>
                </div>
            </Card>
        </div>
    );
}
