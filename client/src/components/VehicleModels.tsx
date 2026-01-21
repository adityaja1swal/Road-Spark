import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';



export const VEHICLE_COLORS = [
    '#ef4444', // Red
    '#3b82f6', // Blue
    '#10b981', // Green
    '#f59e0b', // Orange
    '#ec4899', // Pink
    '#8b5cf6', // Purple
    '#06b6d4', // Cyan
    '#84cc16', // Lime
    '#f97316', // Bright Orange
    '#64748b', // Gray
    '#f43f5e', // Rose
    '#0ea5e9'  // Sky Blue
];

// --- REUSABLE COMPONENTS ---

function Wheels({ positions, radius = 0.25 }: { positions: [number, number, number][], radius?: number }) {
    const wheelRefs = useRef<THREE.Group[]>([]);

    useFrame((state) => {
        wheelRefs.current.forEach((wheelGroup) => {
            if (wheelGroup) {
                // Rotate around the axle (Y-axis of the geometry)
                wheelGroup.rotation.y = state.clock.elapsedTime * 10;
            }
        });
    });

    return (
        <>
            {positions.map((pos, i) => (
                <group key={i} position={pos} rotation={[Math.PI / 2, 0, 0]}>
                    {/* Inner group for spinning animation */}
                    <group ref={el => wheelRefs.current[i] = el as THREE.Group}>
                        {/* Tire */}
                        <mesh>
                            <cylinderGeometry args={[radius, radius, radius * 0.8, 24]} />
                            <meshStandardMaterial color="#1f2937" metalness={0.2} roughness={0.8} />
                        </mesh>
                        {/* Rim (Hubcap) */}
                        <mesh position={[0, 0.01, 0]}>
                            <cylinderGeometry args={[radius * 0.6, radius * 0.6, radius * 0.82, 8]} />
                            <meshStandardMaterial color="#d1d5db" metalness={0.8} roughness={0.2} />
                        </mesh>
                        {/* Lug Nuts Detail */}
                        <mesh position={[0, 0.02, 0]}>
                            <cylinderGeometry args={[radius * 0.15, radius * 0.15, radius * 0.84, 6]} />
                            <meshStandardMaterial color="#4b5563" />
                        </mesh>
                    </group>
                </group>
            ))}
        </>
    );
}

function CarLights({ isActive }: { isActive?: boolean }) {
    return (
        <>
            {/* Headlights */}
            <mesh position={[-1.05, 0.05, 0.35]} castShadow>
                <sphereGeometry args={[0.1, 16, 16]} />
                <meshStandardMaterial
                    color="#fff5e6"
                    emissive="#ffd700"
                    emissiveIntensity={isActive ? 2 : 0.5}
                />
            </mesh>
            <mesh position={[-1.05, 0.05, -0.35]} castShadow>
                <sphereGeometry args={[0.1, 16, 16]} />
                <meshStandardMaterial
                    color="#fff5e6"
                    emissive="#ffd700"
                    emissiveIntensity={isActive ? 2 : 0.5}
                />
            </mesh>

            {/* Taillights */}
            <mesh position={[1.05, 0.1, 0.35]} castShadow>
                <boxGeometry args={[0.05, 0.1, 0.2]} />
                <meshStandardMaterial
                    color="#ef4444"
                    emissive="#ef4444"
                    emissiveIntensity={isActive ? 1.5 : 0.5}
                />
            </mesh>
            <mesh position={[1.05, 0.1, -0.35]} castShadow>
                <boxGeometry args={[0.05, 0.1, 0.2]} />
                <meshStandardMaterial
                    color="#ef4444"
                    emissive="#ef4444"
                    emissiveIntensity={isActive ? 1.5 : 0.5}
                />
            </mesh>
        </>
    )
}

// --- VEHICLE TYPES ---
export const VEHICLE_TYPES = {
    SEDAN: 'sedan',
    SUV: 'suv',
    SPORTS: 'sports',
    VAN: 'van',
    TRUCK: 'truck'
} as const;

// --- INDIVIDUAL CAR MODELS ---

// 1. SEDAN CAR (Compact)
export function SedanCar({ color, isActive, emissiveColor }: { color: string; isActive?: boolean; emissiveColor?: string }) {
    return (
        <group position={[0, 0.55, 0]}> {/* Normalize to Ground (Wheel Y=-0.3, R=0.25 => Bottom=-0.55) */}
            <Wheels positions={[[-0.7, -0.3, 0.45], [-0.7, -0.3, -0.45], [0.7, -0.3, 0.45], [0.7, -0.3, -0.45]]} />
            <CarLights isActive={isActive} />

            {/* Main Body */}
            <mesh position={[0, 0, 0]} castShadow receiveShadow>
                <boxGeometry args={[1.8, 0.4, 0.85]} />
                <meshStandardMaterial
                    color={color}
                    metalness={0.6}
                    roughness={0.2}
                    emissive={emissiveColor || (isActive ? "#fbbf24" : "#000000")}
                    emissiveIntensity={isActive ? 0.2 : 0}
                />
            </mesh>

            {/* Cabin */}
            <mesh position={[-0.1, 0.35, 0]} castShadow>
                <boxGeometry args={[1.0, 0.35, 0.75]} />
                <meshStandardMaterial color={color} metalness={0.6} roughness={0.2} />
            </mesh>

            {/* Windows */}
            <mesh position={[-0.1, 0.38, 0]} castShadow>
                <boxGeometry args={[1.02, 0.25, 0.77]} />
                <meshStandardMaterial color="#1f2937" metalness={0.9} roughness={0.1} />
            </mesh>
        </group>
    );
}

// 2. SUV CAR (Rugged)
export function SUVCar({ color, isActive, emissiveColor }: { color: string; isActive?: boolean; emissiveColor?: string }) {
    return (
        <group position={[0, 0.58, 0]}> {/* Normalize to Ground (Wheel Y=-0.3, R=0.28 => Bottom=-0.58) */}
            <Wheels positions={[[-0.8, -0.3, 0.5], [-0.8, -0.3, -0.5], [0.8, -0.3, 0.5], [0.8, -0.3, -0.5]]} radius={0.28} />

            {/* Main Chassis */}
            <mesh position={[0, 0, 0]} castShadow receiveShadow>
                <boxGeometry args={[2.0, 0.5, 1.0]} />
                <meshStandardMaterial
                    color={color}
                    metalness={0.5}
                    roughness={0.3}
                    emissive={emissiveColor || (isActive ? "#fbbf24" : "#000000")}
                    emissiveIntensity={isActive ? 0.2 : 0}
                />
            </mesh>

            {/* Cabin */}
            <mesh position={[-0.1, 0.4, 0]} castShadow>
                <boxGeometry args={[1.2, 0.4, 0.9]} />
                <meshStandardMaterial color={color} metalness={0.5} roughness={0.3} />
            </mesh>

            {/* Lights */}
            <mesh position={[-1.0, 0.1, 0.4]} castShadow>
                <boxGeometry args={[0.1, 0.15, 0.2]} />
                <meshStandardMaterial color="#fff" emissive="#fff" emissiveIntensity={isActive ? 2 : 0.5} />
            </mesh>
            <mesh position={[-1.0, 0.1, -0.4]} castShadow>
                <boxGeometry args={[0.1, 0.15, 0.2]} />
                <meshStandardMaterial color="#fff" emissive="#fff" emissiveIntensity={isActive ? 2 : 0.5} />
            </mesh>
        </group>
    );
}

// 3. SPORTS CAR (Retro Muscle Car - Inspired by User Image)
export function SportsCar({ color, isActive, emissiveColor }: { color: string; isActive?: boolean; emissiveColor?: string }) {
    // Muscle car distinct features: Fastback, long hood, bold stripes
    return (
        <group position={[0, 0.56, 0]}> {/* Normalize to Ground (Wheel Y=-0.3, R=0.26 => Bottom=-0.56) */}
            <Wheels positions={[[-0.75, -0.3, 0.45], [-0.75, -0.3, -0.45], [0.75, -0.3, 0.45], [0.75, -0.3, -0.45]]} radius={0.26} />

            {/* Main Body - Yellow/Gold usually */}
            <group position={[0, -0.05, 0]}>
                <mesh castShadow receiveShadow>
                    {/* Lower Body with Orange Stripe effect */}
                    <boxGeometry args={[2.1, 0.35, 0.9]} />
                    <meshStandardMaterial
                        color={color} // Main body color (Yellow)
                        metalness={0.7}
                        roughness={0.2}
                        emissive={emissiveColor || (isActive ? "#fbbf24" : "#000000")}
                        emissiveIntensity={isActive ? 0.2 : 0}
                    />
                </mesh>

                {/* Orange Racing Stripe along bottom (simulated with mesh) */}
                <mesh position={[0, -0.12, 0]}>
                    <boxGeometry args={[2.11, 0.1, 0.91]} />
                    <meshStandardMaterial color="#f97316" metalness={0.5} roughness={0.3} />
                </mesh>
            </group>

            {/* Cabin - Fastback slope */}
            <group position={[-0.1, 0.35, 0]}>
                <mesh castShadow>
                    <boxGeometry args={[0.9, 0.3, 0.8]} />
                    <meshStandardMaterial color={color} metalness={0.7} roughness={0.2} />
                </mesh>
                {/* Windows */}
                <mesh position={[0, 0.02, 0]} castShadow>
                    <boxGeometry args={[0.92, 0.25, 0.82]} />
                    <meshStandardMaterial color="#1e293b" metalness={0.9} roughness={0.1} />
                </mesh>
            </group>

            {/* Hood Scoop / Stripes */}
            <mesh position={[-0.7, 0.13, 0]}>
                <boxGeometry args={[0.4, 0.05, 0.5]} />
                <meshStandardMaterial color="#ffffff" metalness={0.5} roughness={0.5} />
            </mesh>

            {/* Classic Round Headlights */}
            <mesh position={[-1.05, 0, 0.3]} rotation={[0, -Math.PI / 2, 0]}>
                <cylinderGeometry args={[0.08, 0.08, 0.1, 16]} />
                <meshStandardMaterial color="#fff" emissive="#fff" emissiveIntensity={isActive ? 2 : 0.5} />
            </mesh>
            <mesh position={[-1.05, 0, -0.3]} rotation={[0, -Math.PI / 2, 0]}>
                <cylinderGeometry args={[0.08, 0.08, 0.1, 16]} />
                <meshStandardMaterial color="#fff" emissive="#fff" emissiveIntensity={isActive ? 2 : 0.5} />
            </mesh>

            {/* Chrome Bumper */}
            <mesh position={[-1.1, -0.15, 0]}>
                <boxGeometry args={[0.1, 0.1, 0.9]} />
                <meshStandardMaterial color="#e2e8f0" metalness={0.9} roughness={0.1} />
            </mesh>
        </group>
    );
}

// 4. VAN CAR
export function VanCar({ color, isActive, emissiveColor }: { color: string; isActive?: boolean; emissiveColor?: string }) {
    return (
        <group position={[0, 0.56, 0]}> {/* Normalize to Ground (Wheel Y=-0.3, R=0.26 => Bottom=-0.56) */}
            <Wheels positions={[[-0.8, -0.3, 0.45], [-0.8, -0.3, -0.45], [0.8, -0.3, 0.45], [0.8, -0.3, -0.45]]} radius={0.26} />
            <mesh position={[0, 0.2, 0]} castShadow receiveShadow>
                <boxGeometry args={[2.2, 0.9, 1.0]} />
                <meshStandardMaterial
                    color={color}
                    metalness={0.4}
                    roughness={0.4}
                    emissive={emissiveColor || (isActive ? "#fbbf24" : "#000000")}
                    emissiveIntensity={isActive ? 0.2 : 0}
                />
            </mesh>
            <mesh position={[-0.9, 0.4, 0]} castShadow>
                <boxGeometry args={[0.4, 0.3, 1.02]} />
                <meshStandardMaterial color="#1e293b" metalness={0.9} roughness={0.1} />
            </mesh>
            <mesh position={[-1.1, -0.1, 0.35]}>
                <boxGeometry args={[0.1, 0.15, 0.2]} />
                <meshStandardMaterial color="#fff" emissive="#fff" emissiveIntensity={isActive ? 1.5 : 0.5} />
            </mesh>
            <mesh position={[-1.1, -0.1, -0.35]}>
                <boxGeometry args={[0.1, 0.15, 0.2]} />
                <meshStandardMaterial color="#fff" emissive="#fff" emissiveIntensity={isActive ? 1.5 : 0.5} />
            </mesh>
        </group>
    );
}

// 5. TRUCK (Construction/Dump Truck - Inspired by User Image)
export function TruckCar({ color, isActive, emissiveColor }: { color: string; isActive?: boolean; emissiveColor?: string }) {
    // Image features: Orange Bed, Gray Cab, 3 Axles
    return (
        <group position={[0, 0.58, 0]}> {/* Normalize to Ground (Wheel Y=-0.3, R=0.28 => Bottom=-0.58) */}
            {/* 6 Wheels (3 Axles) */}
            <Wheels
                positions={[
                    [-1.2, -0.3, 0.5], [-1.2, -0.3, -0.5], // Front Axle
                    [0.6, -0.3, 0.5], [0.6, -0.3, -0.5],   // Middle Axle
                    [1.4, -0.3, 0.5], [1.4, -0.3, -0.5]    // Rear Axle
                ]}
                radius={0.28}
            />

            {/* Chassis Frame */}
            <mesh position={[0.2, -0.2, 0]} castShadow>
                <boxGeometry args={[3.0, 0.15, 0.8]} />
                <meshStandardMaterial color="#1f2937" metalness={0.5} roughness={0.5} />
            </mesh>

            {/* Fuel Tank (Side Detail) */}
            <mesh position={[-0.3, -0.2, 0.5]} castShadow>
                <boxGeometry args={[0.5, 0.2, 0.2]} />
                <meshStandardMaterial color="#374151" metalness={0.6} roughness={0.3} />
            </mesh>

            {/* Cab Section (Gray/Silver) */}
            <group position={[-1.1, 0.35, 0]}>
                {/* Main Cab */}
                <mesh castShadow>
                    <boxGeometry args={[0.7, 0.8, 0.9]} />
                    <meshStandardMaterial color="#9ca3af" metalness={0.7} roughness={0.2} />
                </mesh>
                {/* Windshield/Side Windows (Blue) */}
                <mesh position={[0.1, 0.1, 0]}>
                    <boxGeometry args={[0.55, 0.4, 0.92]} />
                    <meshStandardMaterial color="#2563eb" metalness={0.8} roughness={0.1} />
                </mesh>
                {/* Yellow Indicator Light */}
                <mesh position={[-0.36, -0.15, 0.46]}>
                    <boxGeometry args={[0.05, 0.05, 0.02]} />
                    <meshStandardMaterial color="#facc15" emissive="#facc15" emissiveIntensity={0.8} />
                </mesh>
            </group>

            {/* Bed Section (Orange) */}
            <group position={[0.7, 0.2, 0]}>
                <mesh castShadow>
                    <boxGeometry args={[2.0, 0.5, 0.95]} />
                    {/* Use prop color if provided, else default orange */}
                    <meshStandardMaterial
                        color={color === '#f59e0b' ? '#f97316' : color} // Default to bold orange
                        metalness={0.3}
                        roughness={0.6}
                        emissive={emissiveColor || (isActive ? "#fbbf24" : "#000000")}
                        emissiveIntensity={isActive ? 0.2 : 0}
                    />
                </mesh>
                {/* Horizontal Slats Logic (Bump Map simulated via geometry strips) */}
                {[0.1, 0.3].map((y, i) => (
                    <mesh key={i} position={[0, y - 0.25, 0.48]}>
                        <boxGeometry args={[1.9, 0.05, 0.02]} />
                        <meshStandardMaterial color="#ea580c" />
                    </mesh>
                ))}
            </group>
        </group>
    );
}

// --- MAIN CAR COMPONENT ---
export interface CarProps {
    id: number;
    x: number;
    lane: number;
    isActive?: boolean;
    speedKmh?: number;
    simSpeed?: number; // Legacy prop support
    type: string;
    color?: string; // Allow color override
    emissiveColor?: string; // Allow emissive color override
    position?: [number, number, number];
    rotation?: [number, number, number];
    children?: React.ReactNode;
    numDevices?: number; // Number of devices on the car
}

export function Car({
    id,
    x,
    lane,
    isActive = false,
    speedKmh = 60,
    simSpeed,
    type,
    color: colorOverride,
    emissiveColor,
    position,
    rotation,
    children,
    numDevices = 4
}: CarProps) {
    const carRef = useRef<THREE.Group>(null);

    // Memoize color selection to prevent glitching - color stays fixed for each car
    const color = useMemo(() => {
        const typeColorMap = {
            [VEHICLE_TYPES.SEDAN]: ['#3b82f6', '#ef4444', '#10b981'], // Blue, Red, Green
            [VEHICLE_TYPES.SUV]: ['#64748b', '#1e293b', '#475569'], // Gray variants
            // Muscle Car Colors: Yellow, Red, Purple
            [VEHICLE_TYPES.SPORTS]: ['#facc15', '#dc2626', '#8b5cf6'],
            [VEHICLE_TYPES.VAN]: ['#f59e0b', '#d97706', '#b45309'], // Orange variants
            // Truck Colors: Orange Bed, Red Bed, Blue Bed (Cab stays gray)
            [VEHICLE_TYPES.TRUCK]: ['#f97316', '#ef4444', '#3b82f6']
        };

        const availableColors = typeColorMap[type as keyof typeof typeColorMap] || VEHICLE_COLORS;
        return colorOverride || availableColors[id % availableColors.length];
    }, [id, type, colorOverride]);

    const renderVehicle = () => {
        const componentProps = { color, isActive, emissiveColor };
        switch (type) {
            case VEHICLE_TYPES.SUV:
                return <SUVCar {...componentProps} />;
            case VEHICLE_TYPES.SPORTS:
                return <SportsCar {...componentProps} />;
            case VEHICLE_TYPES.VAN:
                return <VanCar {...componentProps} />;
            case VEHICLE_TYPES.TRUCK:
                return <TruckCar {...componentProps} />;
            case VEHICLE_TYPES.SEDAN:
            default:
                return <SedanCar {...componentProps} />;
        }
    };

    // Correct rotation based on lane (flip 180 for lane 0 to face standard direction)
    const defaultRotation = rotation || [0, lane === 0 ? Math.PI : 0, 0];

    // Render numDevices as small boxes on the car roof
    const deviceBoxes = [];
    const deviceSpacing = 0.18;
    const startX = -((numDevices - 1) * deviceSpacing) / 2;
    for (let i = 0; i < numDevices; i++) {
        deviceBoxes.push(
            <mesh key={i} position={[startX + i * deviceSpacing, 0.38, 0]}>
                <boxGeometry args={[0.12, 0.06, 0.12]} />
                <meshStandardMaterial color="#eab308" emissive="#fde047" />
            </mesh>
        );
    }
    return (
        <group
            ref={carRef}
            position={position || [x, 0, lane === 0 ? -1.5 : 1.5]}
            rotation={defaultRotation as [number, number, number]}
        >
            {renderVehicle()}
            {/* Devices on roof */}
            {deviceBoxes}
            {/* Extensible slots (e.g. for EV charging coils) */}
            {children}
        </group>
    );
}
