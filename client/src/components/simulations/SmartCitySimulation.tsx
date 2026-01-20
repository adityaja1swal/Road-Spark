import React, { useRef, useState, useMemo, useEffect, memo } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Environment, PerspectiveCamera, Stars } from '@react-three/drei';
import * as THREE from 'three';
import { Card } from '@/components/ui/card';
import { Slider } from '@/components/ui/slider';
import { Label } from '@/components/ui/label';
import { Badge } from "@/components/ui/badge";
import { Activity, Zap, Wind, Car as CarIcon, Sun, Moon, Play, Pause, Eye, EyeOff } from 'lucide-react';
import { Car, VEHICLE_TYPES } from '@/components/VehicleModels';
import { Switch } from "@/components/ui/switch";

// --- CONSTANTS ---
const ROAD_LENGTH = 100;
const LANE_WIDTH = 5;
const DIVIDER_WIDTH = 4;
const CARRIAGEWAY_WIDTH = LANE_WIDTH * 2;
const TOTAL_ROAD_WIDTH = CARRIAGEWAY_WIDTH * 2 + DIVIDER_WIDTH;

// --- MATERIAL DEFINITIONS (From Piezo/Tribo) ---
const PIEZO_MATERIALS = {
    PZT: {
        color: new THREE.Color('#3b82f6'),
        emissiveColor: new THREE.Color('#60a5fa'),
        particleColor: new THREE.Color('#22d3ee')
    }
};

// --- CHARGE PARTICLES (From PiezoelectricSimulation) ---
// --- COMPONENT: UndergroundCoil (From WirelessChargingSimulation) ---
const UndergroundCoil = memo(function UndergroundCoil({ position, isActive }: { position: [number, number, number], isActive: boolean }) {
    return (
        <group position={position}>
            {/* Ferrite core base - Raised slightly to avoid z-fighting with road surface at -0.05 */}
            <mesh position={[0, -0.04, 0]} renderOrder={1}>
                <cylinderGeometry args={[0.85, 0.85, 0.12, 16]} />
                <meshStandardMaterial
                    color="#1f2937"
                    metalness={0.4}
                    roughness={0.7}
                    transparent
                    opacity={0.3} // Faded
                    side={THREE.DoubleSide}
                    depthWrite={false}
                />
            </mesh>

            {/* Glowing Copper Coils */}
            <group position={[0, 0, 0]}>
                {Array.from({ length: 8 }).map((_, i) => {
                    const radius = 0.75 - (i * 0.055);
                    const isGlowing = isActive;
                    return (
                        <mesh key={i} position={[0, -0.02 + i * 0.008, 0]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={2}>
                            <torusGeometry args={[radius, 0.022, 8, 32]} />
                            <meshStandardMaterial
                                color={isGlowing ? "#06b6d4" : "#b45309"}
                                emissive={isGlowing ? "#22d3ee" : "#000000"}
                                emissiveIntensity={isGlowing ? 2.0 : 0}
                                transparent
                                opacity={isGlowing ? 0.6 : 0.2} // Faded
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

// --- COMPONENT: AutoChargingParticles (From WirelessChargingSimulation) ---
const AutoChargingParticles = memo(function AutoChargingParticles({ intensity = 1 }: { intensity?: number }) {
    const particlesRef = useRef<THREE.Points>(null);
    const particleCount = 80; // Increased count

    const positions = useRef(new Float32Array(particleCount * 3));
    const sizes = useRef(new Float32Array(particleCount));
    const orbitalData = useRef(new Float32Array(particleCount * 4));

    useEffect(() => {
        for (let i = 0; i < particleCount; i++) {
            const i3 = i * 3;
            const i4 = i * 4;
            const radius = 1.0 + Math.random() * 0.8; // Wider radius
            const angle = Math.random() * Math.PI * 2;
            const height = 0.2 + Math.random() * 1.5; // Raised structure to be above ground
            const speed = 1 + Math.random();

            orbitalData.current[i4] = radius;
            orbitalData.current[i4 + 1] = angle;
            orbitalData.current[i4 + 2] = height;
            orbitalData.current[i4 + 3] = speed;

            positions.current[i3] = Math.cos(angle) * radius;
            positions.current[i3 + 1] = height;
            positions.current[i3 + 2] = Math.sin(angle) * radius;
            sizes.current[i] = 0.15 + Math.random() * 0.1; // Larger particles
        }
    }, []);

    useFrame((state, delta) => {
        if (particlesRef.current) {
            const pos = particlesRef.current.geometry.attributes.position.array as Float32Array;
            for (let i = 0; i < particleCount; i++) {
                const i3 = i * 3;
                const i4 = i * 4;
                let angle = orbitalData.current[i4 + 1];
                const radius = orbitalData.current[i4];
                const speed = orbitalData.current[i4 + 3];

                angle += delta * speed;
                orbitalData.current[i4 + 1] = angle;

                pos[i3] = Math.cos(angle) * radius;
                pos[i3 + 1] = orbitalData.current[i4 + 2] + Math.sin(state.clock.elapsedTime * 2 + i) * 0.1;
                pos[i3 + 2] = Math.sin(angle) * radius;
            }
            particlesRef.current.geometry.attributes.position.needsUpdate = true;
        }
    });

    return (
        <points ref={particlesRef}>
            <bufferGeometry>
                <primitive attach="attributes-position" object={new THREE.BufferAttribute(positions.current, 3)} />
                <primitive attach="attributes-size" object={new THREE.BufferAttribute(sizes.current, 1)} />
            </bufferGeometry>
            <pointsMaterial size={0.1} color="#22d3ee" transparent opacity={0.6} blending={THREE.AdditiveBlending} />
        </points>
    );
});


// ---COMPONENT: StreetLight (Exact copy from StreetLightSimulation)---
// --- COMPONENT: LampHead (The actual light fixture) ---
function LampHead({ position, rotation, isOn }: { position?: [number, number, number], rotation?: [number, number, number], isOn: boolean }) {
    const lightTarget = useRef(new THREE.Object3D());
    const spotLightRef = useRef<THREE.SpotLight>(null);
    const spriteRef = useRef<THREE.Sprite>(null);
    const glowGroupRef = useRef<THREE.Group>(null);

    // Random seed for independent flickering
    const seed = useMemo(() => Math.random() * 100, []);

    // Textures
    const glowTexture = useMemo(() => {
        const canvas = document.createElement('canvas');
        canvas.width = 128;
        canvas.height = 128;
        const ctx = canvas.getContext('2d')!;
        const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
        gradient.addColorStop(0, 'rgba(255, 253, 240, 1)');
        gradient.addColorStop(0.4, 'rgba(255, 250, 220, 0.4)');
        gradient.addColorStop(0.7, 'rgba(255, 255, 255, 0.05)');
        gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, 128, 128);
        return new THREE.CanvasTexture(canvas);
    }, []);

    const beamTexture = useMemo(() => {
        const canvas = document.createElement('canvas');
        canvas.width = 32;
        canvas.height = 256;
        const ctx = canvas.getContext('2d')!;
        const gradient = ctx.createLinearGradient(0, 0, 0, 256);
        gradient.addColorStop(0, 'rgba(255, 255, 255, 0)');
        gradient.addColorStop(0.1, 'rgba(255, 255, 255, 0.8)');
        gradient.addColorStop(0.8, 'rgba(255, 255, 255, 0.1)');
        gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, 32, 256);
        const tex = new THREE.CanvasTexture(canvas);
        tex.minFilter = THREE.LinearFilter;
        tex.magFilter = THREE.LinearFilter;
        return tex;
    }, []);

    useFrame(({ clock }) => {
        if (isOn) {
            const t = clock.elapsedTime;
            const flicker = Math.sin(t * 2 + seed) * 0.05 + Math.sin(t * 7 + seed) * 0.02;
            const baseIntensity = 60;
            const dynamicIntensity = baseIntensity + flicker * 12;

            if (spotLightRef.current) spotLightRef.current.intensity = dynamicIntensity;

            if (spriteRef.current) {
                const spritePulse = 1.0 + Math.sin(t * 3 + seed) * 0.08;
                spriteRef.current.scale.setScalar(4 * spritePulse);
                spriteRef.current.material.opacity = 0.2 + flicker * 0.3; // Reduced opacity
            }

            if (glowGroupRef.current) {
                const breathing = Math.sin(t * 1.5 + seed) * 0.2 + 1;
                const baseOpacities = [0.01, 0.008, 0.005]; // Very subtle beam
                glowGroupRef.current.children.forEach((mesh: any, i) => {
                    if (mesh.material) mesh.material.opacity = (baseOpacities[i] || 0.005) * breathing;
                });
            }
        }
    });

    return (
        <group position={position} rotation={rotation}>
            <primitive object={lightTarget.current} position={[1, -6, 0]} /> {/* Target Pointing Down */}
            {/* Arm - Horizontal */}
            <mesh position={[0.5, -0.2, 0]} rotation={[0, 0, -Math.PI / 2]}> {/* Horizontal from pole top */}
                <cylinderGeometry args={[0.06, 0.06, 1.5]} />
                <meshStandardMaterial color="#1e293b" metalness={0.6} roughness={0.2} />
            </mesh>
            {/* Light Fixture */}
            <mesh position={[1.2, -0.2, 0]}>
                <boxGeometry args={[0.6, 0.15, 0.3]} />
                <meshStandardMaterial color="#334155" />
            </mesh>
            {/* Bulb (Emissive) */}
            <mesh position={[1.2, -0.25, 0]}>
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
                    <spotLight
                        ref={spotLightRef}
                        position={[1.2, -0.2, 0]}
                        target={lightTarget.current}
                        angle={1.3}
                        penumbra={1}
                        intensity={60}
                        distance={45}
                        decay={1.5}
                        color="#fef3c7"
                        castShadow={false}
                        shadow-bias={-0.0001}
                    />
                    <sprite ref={spriteRef} position={[1.2, -0.2, 0]}>
                        <spriteMaterial
                            map={glowTexture}
                            transparent
                            opacity={0.6}
                            color="#fef3c7"
                            blending={THREE.AdditiveBlending}
                            depthWrite={false}
                        />
                    </sprite>
                    <group ref={glowGroupRef} position={[1.2, -3.5, 0]}>
                        {[4.5, 6.5, 8.5].map((radius, i) => (
                            <mesh key={i}>
                                <coneGeometry args={[radius, 6.5, 64, 1, true]} />
                                <meshBasicMaterial
                                    map={beamTexture}
                                    color="#fef3c7"
                                    transparent
                                    side={THREE.DoubleSide}
                                    depthWrite={false}
                                    blending={THREE.AdditiveBlending}
                                />
                            </mesh>
                        ))}
                    </group>
                </>
            )}
        </group>
    );
}

// ---COMPONENT: StreetLight ---
function StreetLight({ position, isOn, double = false }: { position: [number, number, number]; isOn: boolean, double?: boolean }) {
    return (
        <group position={position}>
            {/* Pole */}
            <mesh position={[0, 3, 0]}>
                <cylinderGeometry args={[0.08, 0.12, 6]} />
                <meshStandardMaterial color="#1e293b" metalness={0.6} roughness={0.2} />
            </mesh>

            {/* Head 1 */}
            <LampHead position={[0, 5.8, 0]} isOn={isOn} />

            {/* Head 2 (if double) */}
            {double && <LampHead position={[0, 5.8, 0]} rotation={[0, Math.PI, 0]} isOn={isOn} />}
        </group>
    );
}

// ---COMPONENT: HAWT (Windmill - from WindmillSimulation.tsx) ---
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
            // Smooth rotation along Y-axis for VAWT style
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
        <group position={position}>
            {/* Pole */}
            <mesh position={[0, 2, 0]}>
                <cylinderGeometry args={[0.08, 0.1, 4]} />
                <meshStandardMaterial
                    color="#64748b"
                    metalness={0.8}
                    roughness={0.2}
                />
            </mesh>

            {/* Rotor assembly (VAWT style) */}
            <group ref={rotorRef} position={[0, 4, 0]}>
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
                    position={[0, 4, 0]}
                    intensity={0.5 + pulseRef.current * 0.5}
                    color="#0ea5e9"
                    distance={3}
                    decay={2}
                />
            )}
        </group>
    );
}

// --- CHARGE PARTICLES (From PiezoelectricSimulation) ---
function ChargeParticles({
    position,
    stress,
    material
}: {
    position: [number, number, number];
    stress: number;
    material: any;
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

// ---COMPONENT: PiezoSensor (Enhanced from PiezoelectricSimulation) ---
const PiezoSensor = memo(function PiezoSensor({
    position,
    stress,
    material = PIEZO_MATERIALS.PZT,
    showParticles = true
}: {
    position: [number, number, number];
    stress: number;
    material?: any;
    showParticles?: boolean;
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
            {/* Crystal structure - visible as a Square Plate */}
            <mesh ref={meshRef} renderOrder={1}>
                {/* Square shape (faded) */}
                <boxGeometry args={[1.2, 0.05, 1.2]} />
                <meshStandardMaterial
                    color={stress > 0.1 ? material.emissiveColor : material.color}
                    transparent
                    opacity={0.15} // Faded
                    metalness={0.4}
                    roughness={0.15}
                    envMapIntensity={0.8}
                    emissive={stress > 0.05 ? material.emissiveColor : material.color}
                    emissiveIntensity={stress > 0.05 ? stress * 4 : 0.2}
                    side={THREE.DoubleSide}
                    depthWrite={false}
                />
            </mesh>

            {/* Emissive core - bright glow when compressed */}
            <mesh ref={glowRef} position={[0, 0.03, 0]} renderOrder={2}>
                {/* Square inner core */}
                <boxGeometry args={[0.8, 0.06, 0.8]} />
                <meshStandardMaterial
                    color={material.emissiveColor}
                    emissive={material.emissiveColor}
                    emissiveIntensity={2.0 + stress * 8} // Base glow 2.0, up to 10 when compressed
                    transparent
                    opacity={0.7 + stress * 0.1}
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

// --- COMPONENT: TENGBump (Speed Breaker - Exact from TriboelectricSimulation) ---
function TENGBump({ position, width, active, compression }: { position: [number, number, number], width: number, active: boolean, compression: number }) {
    const stripeRefs = useRef<(THREE.Mesh | null)[]>([]);
    const bumpGroupRef = useRef<THREE.Group>(null);
    const frameCount = useRef(0);

    const BUMP_WIDTH = 4.5;
    const BUMP_HEIGHT = 0.5; // More curved/prominent

    // Calculate curve radius for speed bump shape
    const radius = useMemo(() => {
        return (Math.pow(BUMP_WIDTH, 2) + Math.pow(BUMP_HEIGHT, 2) * 4) / (8 * BUMP_HEIGHT);
    }, []);

    const { thetaStart, thetaLength } = useMemo(() => {
        const length = 2 * Math.asin(BUMP_WIDTH / (2 * radius));
        const start = Math.PI - length / 2;
        return { thetaStart: start, thetaLength: length };
    }, [radius]);

    const yOffset = -radius;

    useFrame(() => {
        frameCount.current++;

        // Fixed position - no compression animation
        /*
        if (bumpGroupRef.current) {
            const currentCompression = compression * BUMP_HEIGHT;
            bumpGroupRef.current.position.y = -currentCompression * 0.5;
        }
        */

        // Update stripe materials less frequently
        if (frameCount.current % 2 === 0) {
            stripeRefs.current.forEach((stripe, i) => {
                if (stripe) {
                    const isYellow = i % 2 === 0;
                    const material = stripe.material as THREE.MeshStandardMaterial; // Fixed cast
                    if (isYellow) {
                        // Change to whitish-cyan when active
                        const newColor = compression > 0.05 ? 0xe0f7fa : 0xfbbf24;
                        if (material.emissive.getHex() !== newColor) {
                            material.emissive.setHex(newColor);
                        }
                        material.emissiveIntensity = 0.6 + compression * 4.0;
                    }
                }
            });
        }
    });

    return (
        <group position={position}>
            {/* Main bump group with proper vertical offset - Raised to be visible */}
            <group position={[0, 0.05, 0]}>
                <group ref={bumpGroupRef} position={[0, 0, 0]}>
                    {/* Stripes as Cylindrical Segments - 13 stripes to start/end with Yellow */}
                    {Array.from({ length: 13 }).map((_, i) => {
                        const stripeWidth = (width * 0.9) / 13;
                        const z = -width * 0.45 + i * stripeWidth + stripeWidth / 2;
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
            </group>
        </group>
    );
}

// ---MAIN SCENE ---
function SmartCityScene({ params, timeOfDay, onUpdate }: { params: any, timeOfDay: number, onUpdate: (data: any) => void }) {
    const isNight = timeOfDay > 18 || timeOfDay < 6;
    const sunPosition = useMemo(() => {
        const phi = (timeOfDay / 24) * Math.PI * 2 - Math.PI / 2;
        return [Math.cos(phi) * 50, Math.sin(phi) * 50, -20] as [number, number, number];
    }, [timeOfDay]);

    const [cars, setCars] = useState<any[]>([]);
    const nextCarId = useRef(0);
    const lastSpawnTime = useRef(0);

    // Interactive Elements State
    const [piezoSensors, setPiezoSensors] = useState<{ pos: THREE.Vector3, stress: number }[]>([]);
    const [chargingCoils, setChargingCoils] = useState<{ pos: THREE.Vector3, active: boolean }[]>([]);
    const [tengState, setTengState] = useState<{ leftActive: boolean, rightActive: boolean, compressions?: any }>({ leftActive: false, rightActive: false, compressions: { left: [0, 0], right: [0, 0] } });

    // Initialize layout
    useEffect(() => {
        // Piezo Grid: Placed in the "safe" areas of lanes
        const sensors = [];
        const gap = 15;
        for (let i = 0; i < 6; i++) {
            const x = -ROAD_LENGTH / 2 + 10 + i * gap;
            // Lane 0 & 1
            sensors.push({ pos: new THREE.Vector3(x, 0.08, -(DIVIDER_WIDTH / 2 + LANE_WIDTH * 0.5)), stress: 0 });
            sensors.push({ pos: new THREE.Vector3(x, 0.08, -(DIVIDER_WIDTH / 2 + LANE_WIDTH * 1.5)), stress: 0 });
            // Lane 2 & 3
            sensors.push({ pos: new THREE.Vector3(x, 0.08, (DIVIDER_WIDTH / 2 + LANE_WIDTH * 0.5)), stress: 0 });
            sensors.push({ pos: new THREE.Vector3(x, 0.08, (DIVIDER_WIDTH / 2 + LANE_WIDTH * 1.5)), stress: 0 });
        }
        setPiezoSensors(sensors);

        // Charging Coils: Placed in the center of lanes for EV charging
        const coils = [];
        const coilSpacing = 15;
        // Interleave coils with piezo sensors or place them in different sections
        for (let i = 0; i < 7; i++) {
            const x = -ROAD_LENGTH / 2 + 5 + i * coilSpacing;
            // Lane 0 & 3 (Outer)
            coils.push({ pos: new THREE.Vector3(x, 0.02, -(DIVIDER_WIDTH / 2 + LANE_WIDTH * 1.5)), active: false });
            coils.push({ pos: new THREE.Vector3(x, 0.02, (DIVIDER_WIDTH / 2 + LANE_WIDTH * 1.5)), active: false });
            // Lane 1 & 2 (Inner)
            coils.push({ pos: new THREE.Vector3(x, 0.02, -(DIVIDER_WIDTH / 2 + LANE_WIDTH * 0.5)), active: false });
            coils.push({ pos: new THREE.Vector3(x, 0.02, (DIVIDER_WIDTH / 2 + LANE_WIDTH * 0.5)), active: false });
        }
        setChargingCoils(coils);
    }, []);

    useFrame((state, delta) => {
        const now = state.clock.elapsedTime;

        // ---1. Traffic Logic ---
        const spawnInterval = 60 / params.trafficDensity;
        if (now - lastSpawnTime.current > spawnInterval) {
            lastSpawnTime.current = now;
            const lane = (nextCarId.current % 4); // 0-3
            let z = 0, dir = 1, startX = 0;
            const centerOff = DIVIDER_WIDTH / 2;

            if (lane === 0) { z = -(centerOff + LANE_WIDTH * 1.5); dir = 1; startX = -ROAD_LENGTH / 2; } // Far Left -> Right
            else if (lane === 1) { z = -(centerOff + LANE_WIDTH * 0.5); dir = -1; startX = ROAD_LENGTH / 2; } // Near Left <- Left
            else if (lane === 2) { z = (centerOff + LANE_WIDTH * 0.5); dir = 1; startX = -ROAD_LENGTH / 2; } // Near Right -> Right
            else { z = (centerOff + LANE_WIDTH * 1.5); dir = -1; startX = ROAD_LENGTH / 2; } // Far Right <- Left

            setCars(prev => [...prev, {
                id: nextCarId.current++,
                x: startX,
                z,
                dir,
                lane,
                speed: (params.vehicleSpeed / 3.6) + Math.random() * 5,
                type: Object.values(VEHICLE_TYPES)[Math.floor(Math.random() * 5)],
                isEV: Math.random() > 0.5 // 50% chance of being an EV
            }]);
        }

        // Move Cars with Bump Physics
        setCars(prev => prev.map(c => {
            let y = 0;
            // Check for bumps at -25 and 25
            [-25, 25].forEach(bumpX => {
                const dist = Math.abs(c.x - bumpX);
                if (dist < 3) { // Bump influence radius
                    // Simple sine wave bump effect
                    y = Math.max(y, Math.cos(dist * 0.5) * 0.15);
                }
            });

            return {
                ...c,
                x: c.x + (c.speed * c.dir * delta),
                y: y // Apply bump height
            };
        }).filter(c => Math.abs(c.x) <= ROAD_LENGTH / 2));


        // ---2. Interaction Logic ---
        let totalEnergy = 0;
        let activeBumps = { left: false, right: false };

        // Only run physics if sensors are initialized to avoid overwriting state with empty arrays
        if (piezoSensors.length > 0) {
            // Reset sensors
            const updatedSensors = piezoSensors.map(s => {
                let maxStress = 0;
                cars.forEach(c => {
                    const dx = Math.abs(c.x - s.pos.x);
                    const dz = Math.abs(c.z - s.pos.z);
                    if (dx < 2 && dz < 1) {
                        const influence = Math.exp(-Math.pow(dx, 2));
                        maxStress = Math.max(maxStress, influence);
                    }
                });
                // Decay
                const newStress = Math.max(0, s.stress * 0.9 + maxStress * 0.5);
                if (newStress > 0.1) totalEnergy += newStress * 0.1;
                return { ...s, stress: newStress };
            });

            // Optimization: Only update if stress changes significantly? For now update always to keep animation smooth
            setPiezoSensors(updatedSensors);
        }

        // Check Speed Breakers and calculate compression
        const bumpPositions = [-25, 25];
        const bumpCompressions = { left: [0, 0], right: [0, 0] }; // [bump1, bump2] for each side

        cars.forEach(c => {
            bumpPositions.forEach((bumpX, idx) => {
                // ... (Existing logic same)
                const distance = Math.abs(c.x - bumpX);
                if (distance < 3) {
                    const compressionFactor = Math.max(0, 1 - distance / 3);
                    if (c.z < 0) {
                        bumpCompressions.left[idx] = Math.max(bumpCompressions.left[idx], compressionFactor);
                        if (compressionFactor > 0.3) activeBumps.left = true;
                    }
                    if (c.z > 0) {
                        bumpCompressions.right[idx] = Math.max(bumpCompressions.right[idx], compressionFactor);
                        if (compressionFactor > 0.3) activeBumps.right = true;
                    }
                }
            });
        });

        // Check Coils Activation
        if (chargingCoils.length > 0) {
            const updatedCoils = chargingCoils.map(coil => {
                let active = false;
                cars.forEach(c => {
                    // Check if car is close to coil - Increased radius to 7m for early activation
                    if (Math.abs(c.x - coil.pos.x) < 7 && Math.abs(c.z - coil.pos.z) < 2) {
                        active = true;
                    }
                });
                return { ...coil, active };
            });
            setChargingCoils(updatedCoils);
        }

        // Store in state
        setTengState({
            leftActive: activeBumps.left,
            rightActive: activeBumps.right,
            compressions: bumpCompressions
        });

        if (Math.random() < 0.1) {
            onUpdate({ cars: cars.length, energy: totalEnergy, wind: params.windSpeed });
        }
    });

    const skyColor = useMemo(() => {
        if (timeOfDay > 6 && timeOfDay < 18) return '#87CEEB'; // Bright Day Blue
        if (timeOfDay > 5 && timeOfDay <= 6) return '#fdba74'; // Sunrise
        if (timeOfDay >= 18 && timeOfDay < 19) return '#f97316'; // Sunset
        return '#1a1f3a'; // Night (lighter than pure black)
    }, [timeOfDay]);

    return (
        <group>
            <color attach="background" args={[skyColor]} />
            {/* <fog attach="fog" args={[skyColor, 50, 150]} /> */}

            <ambientLight intensity={isNight ? 1.0 : 1.2} color={isNight ? "#8090b0" : "#ffffff"} />
            <directionalLight position={sunPosition} intensity={isNight ? 0.8 : 1.8} castShadow
                shadow-mapSize={[2048, 2048]}
                shadow-camera-left={-50} shadow-camera-right={50} shadow-camera-top={50} shadow-camera-bottom={-50}
                color={isNight ? "#d0dce8" : "#ffffff"}
            />
            <Environment preset={isNight ? "night" : "city"} />
            {isNight && <Stars radius={100} depth={50} count={5000} factor={4} saturation={0} fade speed={1} />}

            {/* Road Surface */}
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, 0]} receiveShadow>
                <planeGeometry args={[ROAD_LENGTH, TOTAL_ROAD_WIDTH + 20]} />
                <meshStandardMaterial color="#15803d" roughness={1} />
            </mesh>
            <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
                <planeGeometry args={[ROAD_LENGTH, TOTAL_ROAD_WIDTH]} />
                <meshStandardMaterial color="#18181b" roughness={0.8} />
            </mesh>
            {/* Lane Markings (Dashed Lines) */}
            {Array.from({ length: Math.ceil(ROAD_LENGTH / 10) }).map((_, i) => (
                <group key={`lines-${i}`} position={[-ROAD_LENGTH / 2 + i * 10 + 2.5, 0.01, 0]}>
                    {/* Center Dashed Lines */}
                    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -(DIVIDER_WIDTH / 2 + LANE_WIDTH)]}>
                        <planeGeometry args={[5, 0.2]} />
                        <meshBasicMaterial color="white" />
                    </mesh>
                    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, (DIVIDER_WIDTH / 2 + LANE_WIDTH)]}>
                        <planeGeometry args={[5, 0.2]} />
                        <meshBasicMaterial color="white" />
                    </mesh>
                </group>
            ))}

            {/* Edge Lines (Yellow) - Both Sides of Each Carriageway */}
            <group position={[0, 0.01, 0]}>
                {/* Far Left Edge (Outer) */}
                <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -(TOTAL_ROAD_WIDTH / 2 - 0.6)]}>
                    <planeGeometry args={[ROAD_LENGTH, 0.2]} />
                    <meshStandardMaterial color="#fbbf24" emissive="#fbbf24" emissiveIntensity={0.5} />
                </mesh>
                {/* Inner Left Edge (Divider Side) */}
                <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -(DIVIDER_WIDTH / 2 + 0.6)]}>
                    <planeGeometry args={[ROAD_LENGTH, 0.2]} />
                    <meshStandardMaterial color="#fbbf24" emissive="#fbbf24" emissiveIntensity={0.5} />
                </mesh>

                {/* Inner Right Edge (Divider Side) */}
                <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, (DIVIDER_WIDTH / 2 + 0.6)]}>
                    <planeGeometry args={[ROAD_LENGTH, 0.2]} />
                    <meshStandardMaterial color="#fbbf24" emissive="#fbbf24" emissiveIntensity={0.5} />
                </mesh>
                {/* Far Right Edge (Outer) */}
                <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, (TOTAL_ROAD_WIDTH / 2 - 0.6)]}>
                    <planeGeometry args={[ROAD_LENGTH, 0.2]} />
                    <meshStandardMaterial color="#fbbf24" emissive="#fbbf24" emissiveIntensity={0.5} />
                </mesh>
            </group>

            {/* Divider */}
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
                <planeGeometry args={[ROAD_LENGTH, DIVIDER_WIDTH - 0.5]} />
                <meshStandardMaterial color="#14532d" roughness={0.9} />
            </mesh>

            {/* Piezo Sensors */}
            {params.showPiezo && piezoSensors.map((s, i) => (
                <PiezoSensor
                    key={i}
                    position={[s.pos.x, s.pos.y, s.pos.z]}
                    stress={s.stress}
                    material={PIEZO_MATERIALS.PZT}
                    showParticles={true}
                />
            ))}

            {/* Wireless Charging Coils */}
            {params.showCoils && chargingCoils.map((coil, i) => (
                <UndergroundCoil key={`coil-${i}`} position={[coil.pos.x, coil.pos.y, coil.pos.z]} isActive={coil.active} />
            ))}


            {/* TENG Speed Breakers */}
            {/* Left (-25, 25) */}
            <TENGBump position={[-25, 0, -(DIVIDER_WIDTH / 2 + LANE_WIDTH)]} width={CARRIAGEWAY_WIDTH} active={tengState.leftActive} compression={tengState.compressions?.left[0] || 0} />
            <TENGBump position={[25, 0, -(DIVIDER_WIDTH / 2 + LANE_WIDTH)]} width={CARRIAGEWAY_WIDTH} active={tengState.leftActive} compression={tengState.compressions?.left[1] || 0} />
            {/* Right */}
            <TENGBump position={[-25, 0, (DIVIDER_WIDTH / 2 + LANE_WIDTH)]} width={CARRIAGEWAY_WIDTH} active={tengState.rightActive} compression={tengState.compressions?.right[0] || 0} />
            <TENGBump position={[25, 0, (DIVIDER_WIDTH / 2 + LANE_WIDTH)]} width={CARRIAGEWAY_WIDTH} active={tengState.rightActive} compression={tengState.compressions?.right[1] || 0} />
            {/* Streetlights - Placed at equal 20m intervals centered on road */}
            {[-40, -20, 0, 20, 40].map((x, i) => (
                <group key={i}>
                    {/* Divider - Single Double-Headed Light */}
                    <group rotation={[0, Math.PI / 2, 0]} position={[x, 0, 0]}>
                        <StreetLight position={[0, 0, 0]} isOn={params.streetLightsMode === 'on' || (params.streetLightsMode === 'auto' && isNight)} double={true} />
                    </group>

                    {/* Far Left Side - Single Light pointing to road (+Z) */}
                    <group rotation={[0, Math.PI / 2, 0]} position={[x, 0, -(DIVIDER_WIDTH / 2 + CARRIAGEWAY_WIDTH + 2)]}>
                        <StreetLight position={[0, 0, 0]} isOn={params.streetLightsMode === 'on' || (params.streetLightsMode === 'auto' && isNight)} double={true} />
                    </group>
                    {/* Far Right Side - Single Light pointing to road (-Z) */}
                    <group rotation={[0, -Math.PI / 2, 0]} position={[x, 0, (DIVIDER_WIDTH / 2 + CARRIAGEWAY_WIDTH + 2)]}>
                        <StreetLight position={[0, 0, 0]} isOn={params.streetLightsMode === 'on' || (params.streetLightsMode === 'auto' && isNight)} double={true} />
                    </group>
                </group>
            ))}

            {/* Windmills - Placed in Divider alternate to lights (in the gaps) */}
            {[-30, -10, 10, 30].map((x, i) => (
                <HAWT
                    key={i}
                    position={[x, 0, 0]}
                    rpm={params.windSpeed * (5 + Math.random())}
                    side={i % 2 === 0 ? 'left' : 'right'}
                    isActive={cars.some(c => Math.abs(c.x - x) < 10)}
                    windStrength={params.windSpeed}
                />
            ))}

            {/* Cars */}
            {cars.map(c => (
                <Car
                    key={c.id}
                    id={c.id}
                    x={c.x}
                    lane={c.lane}
                    type={c.type}
                    speedKmh={c.speed * 3.6}
                    isActive={isNight} // Lights on at night
                    position={[c.x, c.y || 0, c.z]}
                    rotation={[0, c.dir === 1 ? Math.PI : 0, 0]}
                // Add slight pitch rotation when going over bumps
                // rotation={[c.y ? Math.sin(Date.now()/100)*0.05 : 0, c.dir === 1 ? 0 : Math.PI, 0]} 
                >
                    {/* Add EV charging particles - Always visible for EVs, brighter when charging */}
                    {c.isEV && (
                        <AutoChargingParticles
                            intensity={
                                chargingCoils.some(coil => coil.active && Math.abs(c.x - coil.pos.x) < 7 && Math.abs(c.z - coil.pos.z) < 2)
                                    ? 2.0 // Charging intensity
                                    : 0.3 // Idle intensity
                            }
                        />
                    )}
                </Car>
            ))}
        </group>
    );
}

// ---MAIN PAGE ---
export default function SmartCitySimulation({ simSpeed: externalSimSpeed }: { simSpeed?: number }) {
    const [params, setParams] = useState({
        trafficDensity: 30, // vpm
        vehicleSpeed: 50, // km/h
        windSpeed: 5, // constant for now
        streetLightsMode: 'auto', // auto, on, off
        autoRotate: false,
        timeSpeed: 1.0,
        showPiezo: true,
        showCoils: true
    });

    // Sync external simSpeed prop
    useEffect(() => {
        if (externalSimSpeed !== undefined) {
            setParams(p => ({ ...p, timeSpeed: externalSimSpeed }));
        }
    }, [externalSimSpeed]);

    // Time State
    const [timeOfDay, setTimeOfDay] = useState(12); // 0-24
    const [isPlaying, setIsPlaying] = useState(false);

    // Stats
    const [stats, setStats] = useState({ cars: 0, energy: 0 });

    useEffect(() => {
        let interval: NodeJS.Timeout;
        if (isPlaying) {
            interval = setInterval(() => {
                setTimeOfDay(prev => (prev + 0.05 * params.timeSpeed) % 24);
            }, 50);
        }
        return () => clearInterval(interval);
    }, [isPlaying, params.timeSpeed]);

    return (
        <div className="flex flex-col gap-6 w-full min-h-[600px] p-4 text-slate-100">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-400 to-emerald-400 bg-clip-text text-transparent">
                        Integrated Smart Ecosystem
                    </h1>
                    <p className="text-slate-400 mt-1">
                        Holistic simulation of Energy Harvesting, Smart Lighting, and Traffic Management.
                    </p>
                </div>
                {/* Removed Tags */}
            </div>

            {/* Viewport */}
            <div className="w-full h-[60vh] min-h-[450px] rounded-2xl overflow-hidden bg-slate-950 relative border border-slate-800 shadow-2xl">
                <Canvas shadows camera={{ position: [0, 25, 45], fov: 45 }}>
                    <SmartCityScene params={params} timeOfDay={timeOfDay} onUpdate={(d) => setStats(prev => ({ ...prev, ...d }))} />
                    <OrbitControls maxPolarAngle={Math.PI / 2 - 0.1} minDistance={20} maxDistance={80} autoRotate={true} autoRotateSpeed={0.5} />
                </Canvas>
            </div>

            {/* Control Center */}
            <Card className="p-6 bg-slate-900/50 border-slate-800 backdrop-blur-sm">
                <div className="flex items-center gap-2 mb-6 text-emerald-400">
                    <Activity className="w-5 h-5" />
                    <h3 className="font-semibold text-lg">Central Control Panel</h3>
                </div>

                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
                    {/* Time Control */}
                    <div className="space-y-4">
                        <div className="flex justify-between items-center">
                            <div className="flex items-center gap-2">
                                <Label>Time of Day</Label>
                                <button
                                    onClick={() => setIsPlaying(!isPlaying)}
                                    className={`p-1 rounded-full transition-colors ${isPlaying ? 'text-amber-400 bg-amber-400/10' : 'text-blue-400 bg-blue-400/10'}`}
                                    title={isPlaying ? "Pause Time" : "Play Time"}
                                >
                                    {isPlaying ? <Pause className="w-3 h-3 fill-current" /> : <Play className="w-3 h-3 fill-current" />}
                                </button>
                            </div>
                            <span className="text-xs text-slate-400">{timeOfDay > 6 && timeOfDay < 18 ? 'Day Mode' : 'Night Mode'}</span>
                        </div>
                        <Slider
                            value={[timeOfDay]}
                            min={0} max={24} step={0.1}
                            onValueChange={([v]) => { setTimeOfDay(v); setIsPlaying(false); }}
                            className="[&>.relative>.absolute]:bg-emerald-500"
                        />
                        <div className="flex justify-between text-xs text-slate-500">
                            <span className="flex items-center gap-1"><Sun className="w-3 h-3" /> 06:00</span>
                            <span className="flex items-center gap-1"><Moon className="w-3 h-3" /> 18:00</span>
                        </div>
                    </div>

                    {/* Traffic Control */}
                    <div className="space-y-4">
                        <div className="flex justify-between">
                            <Label>Traffic Density</Label>
                            <span className="text-xs text-slate-400">{params.trafficDensity} vpm</span>
                        </div>
                        <Slider
                            value={[params.trafficDensity]}
                            min={10} max={60} step={5}
                            onValueChange={([v]) => setParams(p => ({ ...p, trafficDensity: v }))}
                        />
                    </div>

                    {/* Vehicle Speed Control */}
                    <div className="space-y-4">
                        <div className="flex justify-between">
                            <Label>Vehicle Speed</Label>
                            <span className="text-xs text-slate-400">{params.vehicleSpeed} km/h</span>
                        </div>
                        <Slider
                            value={[params.vehicleSpeed]}
                            min={20} max={120} step={5}
                            onValueChange={([v]) => setParams(p => ({ ...p, vehicleSpeed: v }))}
                        />
                    </div>


                    {/* Simulation Speed */}


                    {/* Visibility Controls */}
                    <div className="space-y-4">
                        <Label>Visibility Settings</Label>
                        <div className="flex flex-col gap-3">
                            <div className="flex items-center justify-between">
                                <span className="text-sm text-slate-400">Piezo Plates</span>
                                <Switch
                                    checked={params.showPiezo}
                                    onCheckedChange={(c) => setParams(p => ({ ...p, showPiezo: c }))}
                                />
                            </div>
                            <div className="flex items-center justify-between">
                                <span className="text-sm text-slate-400">Charging Coils</span>
                                <Switch
                                    checked={params.showCoils}
                                    onCheckedChange={(c) => setParams(p => ({ ...p, showCoils: c }))}
                                />
                            </div>
                        </div>
                    </div>
                </div>
            </Card>
        </div>
    );
}
