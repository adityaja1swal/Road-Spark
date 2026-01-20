import * as THREE from 'three';

// Cache for textures to prevent regeneration
const textureCache: Record<string, THREE.CanvasTexture> = {};

/**
 * Generates or retrieves a cached glow texture for street lights.
 * Used in SmartCitySimulation and StreetLightSimulation.
 */
export const getStreetLightGlowTexture = (): THREE.CanvasTexture => {
    if (textureCache['streetLightGlow']) {
        return textureCache['streetLightGlow'];
    }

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

    const texture = new THREE.CanvasTexture(canvas);
    textureCache['streetLightGlow'] = texture;
    return texture;
};

/**
 * Generates or retrieves a cached beam texture for street lights.
 * Used in SmartCitySimulation and StreetLightSimulation.
 */
export const getStreetLightBeamTexture = (): THREE.CanvasTexture => {
    if (textureCache['streetLightBeam']) {
        return textureCache['streetLightBeam'];
    }

    const canvas = document.createElement('canvas');
    canvas.width = 32;
    canvas.height = 256;
    const ctx = canvas.getContext('2d')!;
    const gradient = ctx.createLinearGradient(0, 0, 0, 256);
    gradient.addColorStop(0, 'rgba(255, 255, 255, 0)'); // Top tip
    gradient.addColorStop(0.1, 'rgba(255, 255, 255, 0.8)'); // Bright near source
    gradient.addColorStop(0.8, 'rgba(255, 255, 255, 0.1)'); // Fading down
    gradient.addColorStop(1, 'rgba(255, 255, 255, 0)'); // Bottom transparent
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 32, 256);

    const texture = new THREE.CanvasTexture(canvas);
    texture.minFilter = THREE.LinearFilter;
    texture.magFilter = THREE.LinearFilter;

    textureCache['streetLightBeam'] = texture;
    return texture;
};

/**
 * Generates or retrieves a cached asphalt road texture.
 * Used in StreetLightSimulation and PiezoelectricSimulation.
 * Note: Repeats are handled by the consumer, so we cache a generic 512x512 tile.
 */
export const getAsphaltTexture = (): THREE.CanvasTexture => {
    if (textureCache['asphalt']) {
        return textureCache['asphalt'];
    }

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

    textureCache['asphalt'] = texture;
    return texture;
};
