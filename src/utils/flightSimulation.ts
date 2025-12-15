import { useState, useEffect, useRef } from 'react';
import type { Airport } from '../types';
import * as THREE from 'three';

interface FlightState {
    progress: number; // 0 to 1
    isFlying: boolean;
    hasTurbulence: boolean;
    currentPosition: { lat: number; lng: number } | null;
    heading: number;
}

export const useFlightSimulation = (start?: Airport, end?: Airport, speed: number = 1, flightId?: number) => {
    const [flightState, setFlightState] = useState<FlightState>({
        progress: 0,
        isFlying: false,
        hasTurbulence: false,
        currentPosition: null,
        heading: 0
    });

    const requestRef = useRef<number>(0);
    const pathRef = useRef<{ startPos: THREE.Vector3, endPos: THREE.Vector3, axis: THREE.Vector3, angle: number } | null>(null);

    useEffect(() => {
        if (!start || !end) {
            setFlightState({ progress: 0, isFlying: false, hasTurbulence: false, currentPosition: null, heading: 0 });
            return;
        }

        // Geometric Setup for Slerp
        const startPos = getVectorFromLatLon(start.lat, start.lng);
        const endPos = getVectorFromLatLon(end.lat, end.lng);
        const angle = startPos.angleTo(endPos);
        const axis = new THREE.Vector3().crossVectors(startPos, endPos).normalize();

        pathRef.current = { startPos, endPos, axis, angle };

        // RESET State for new flight
        setFlightState({
            isFlying: true,
            progress: 0,
            hasTurbulence: false,
            currentPosition: { lat: start.lat, lng: start.lng },
            heading: 0
        });

        const startTime = Date.now();
        const delay = 2000; // 2 seconds delay for camera to settle on source
        const baseDuration = 6000;

        const animate = () => {
            const now = Date.now();
            const totalElapsed = now - startTime;

            // Phase 1: Waiting (0 to delay)
            if (totalElapsed < delay) {
                requestRef.current = requestAnimationFrame(animate);
                return;
            }

            // Phase 2: Flying
            const flyingElapsed = totalElapsed - delay;
            const duration = baseDuration / speed;
            const progress = Math.min(flyingElapsed / duration, 1);

            if (pathRef.current) {
                // Manual Slerp using Axis-Angle rotation
                // Rotates the start vector around the normal axis by a fraction of the total angle
                const currentAngle = pathRef.current.angle * progress;
                const currentVec = pathRef.current.startPos.clone().applyAxisAngle(pathRef.current.axis, currentAngle);

                // Convert back to Lat/Lng
                const { lat, lng } = getLatLonFromVector(currentVec);

                // Calculate Heading
                // Look ahead slightly to get tangent
                const nextAngle = pathRef.current.angle * Math.min(progress + 0.01, 1);
                const nextVec = pathRef.current.startPos.clone().applyAxisAngle(pathRef.current.axis, nextAngle);
                const nextPos = getLatLonFromVector(nextVec);

                const bearing = calculateBearing(lat, lng, nextPos.lat, nextPos.lng);

                // Random turbulence
                const hasTurbulence = progress > 0.4 && progress < 0.6 && Math.random() > 0.5;

                setFlightState(prev => ({
                    ...prev,
                    progress,
                    hasTurbulence: prev.hasTurbulence || hasTurbulence,
                    currentPosition: { lat, lng },
                    heading: bearing
                }));
            }

            if (progress < 1) {
                requestRef.current = requestAnimationFrame(animate);
            } else {
                setFlightState(prev => ({ ...prev, isFlying: false, progress: 1 }));
            }
        };

        requestRef.current = requestAnimationFrame(animate);
        return () => cancelAnimationFrame(requestRef.current!);
    }, [start, end, speed, flightId]);

    return flightState;
};

// --- Helpers ---

export function getVectorFromLatLon(lat: number, lng: number): THREE.Vector3 {
    const phi = (90 - lat) * (Math.PI / 180);
    const theta = (lng + 180) * (Math.PI / 180);
    const x = -(Math.sin(phi) * Math.cos(theta));
    const z = (Math.sin(phi) * Math.sin(theta));
    const y = (Math.cos(phi));
    return new THREE.Vector3(x, y, z);
}

function getLatLonFromVector(vec: THREE.Vector3): { lat: number, lng: number } {
    const phi = Math.acos(vec.y);
    const theta = Math.atan2(vec.z, -vec.x);
    const lat = 90 - (phi * 180 / Math.PI);
    const lng = (theta * 180 / Math.PI) - 180;
    return { lat, lng };
}

function calculateBearing(startLat: number, startLng: number, endLat: number, endLng: number) {
    const startLatRad = startLat * Math.PI / 180;
    const startLngRad = startLng * Math.PI / 180;
    const endLatRad = endLat * Math.PI / 180;
    const endLngRad = endLng * Math.PI / 180;

    const y = Math.sin(endLngRad - startLngRad) * Math.cos(endLatRad);
    const x = Math.cos(startLatRad) * Math.sin(endLatRad) -
        Math.sin(startLatRad) * Math.cos(endLatRad) * Math.cos(endLngRad - startLngRad);
    const bearing = (Math.atan2(y, x) * 180 / Math.PI + 360) % 360;
    return bearing;
}
