import { useFrame as useFrameOriginal } from '@react-three/fiber';
import { useRef } from 'react';

/**
 * Throttled version of useFrame that only calls the callback at a specified FPS
 * @param callback The function to call on each frame
 * @param targetFPS Target frames per second (default: 30)
 */
export function useThrottledFrame(
    callback: (state: any, delta: number) => void,
    targetFPS: number = 30
) {
    const lastTimeRef = useRef(0);
    const frameInterval = 1000 / targetFPS;

    useFrameOriginal((state, delta) => {
        const now = state.clock.elapsedTime * 1000;

        if (now - lastTimeRef.current >= frameInterval) {
            callback(state, delta * (now - lastTimeRef.current) / 16.67); // Adjust delta
            lastTimeRef.current = now;
        }
    });
}

/**
 * Conditional useFrame that only runs when a condition is met
 * @param callback The function to call on each frame  
 * @param enabled Whether the frame callback should run
 */
export function useConditionalFrame(
    callback: (state: any, delta: number) => void,
    enabled: boolean = true
) {
    useFrameOriginal((state, delta) => {
        if (enabled) {
            callback(state, delta);
        }
    });
}
