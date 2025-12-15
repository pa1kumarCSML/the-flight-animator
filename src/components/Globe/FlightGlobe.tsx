
import React, { useEffect, useRef, useState } from 'react';
import Globe, { type GlobeMethods } from 'react-globe.gl';
import * as THREE from 'three';
import type { Airport } from '../../types';
import { useFlightSimulation, getVectorFromLatLon } from '../../utils/flightSimulation';

interface FlightGlobeProps {
    start?: Airport;
    end?: Airport;
    speed?: number;
    flightId?: number;
}

export const FlightGlobe: React.FC<FlightGlobeProps> = ({ start, end, speed = 1, flightId }) => {
    const globeEl = useRef<GlobeMethods | undefined>(undefined);
    const flightState = useFlightSimulation(start, end, speed, flightId);
    const [arcsData, setArcsData] = useState<any[]>([]);
    const [ringsData, setRingsData] = useState<any[]>([]);
    const [customLayerData, setCustomLayerData] = useState<any[]>([]);
    const [pathData, setPathData] = useState<any[]>([]);

    // Dynamic Altitude
    const [zoomAltitude, setZoomAltitude] = useState(1.8);

    useEffect(() => {
        if (start && end) {
            const startVec = getVectorFromLatLon(start.lat, start.lng);
            const endVec = getVectorFromLatLon(end.lat, end.lng);
            const angle = startVec.angleTo(endVec); // Angle in radians

            // Dynamic zoom: Closer for short trips, further for long
            const minAlt = 0.5;
            const maxAlt = 2.5;
            const calculatedAlt = Math.max(minAlt, Math.min(maxAlt, angle * 1.5));

            setZoomAltitude(calculatedAlt);
        }
    }, [start, end]);

    useEffect(() => {
        if (start && end) {
            // Main Route Arc
            const arc = {
                startLat: start.lat,
                startLng: start.lng,
                endLat: end.lat,
                endLng: end.lng,
                color: flightState.hasTurbulence ? ['#ef4444', '#f59e0b'] : ['rgba(14, 165, 233, 0.3)', 'rgba(16, 185, 129, 0.3)'],
                dashAnimateTime: flightState.hasTurbulence ? 500 : 2000,
                stroke: 1 // Thinner base line
            };
            setArcsData([arc]);

            // Rings
            setRingsData([
                { lat: start.lat, lng: start.lng, color: '#0ea5e9' },
                { lat: end.lat, lng: end.lng, color: '#10b981' }
            ]);

            // Initial view alignment - Focus on SOURCE airport
            if (globeEl.current && flightState.progress === 0) {
                // Use calculated zoom but slightly closer for the airport view
                globeEl.current.pointOfView({ lat: start.lat, lng: start.lng, altitude: Math.max(0.5, zoomAltitude * 0.8) }, 2000);
            }

            // Turbulence shake
            if (flightState.hasTurbulence && globeEl.current) {
                const currentPos = globeEl.current.pointOfView();
                globeEl.current.pointOfView({
                    lat: currentPos.lat + (Math.random() - 0.5) * 0.2,
                    lng: currentPos.lng + (Math.random() - 0.5) * 0.2,
                    altitude: currentPos.altitude
                });
            }

        } else {
            setArcsData([]);
            setRingsData([]);
            setCustomLayerData([]);
            setPathData([]);
            if (globeEl.current) {
                globeEl.current.pointOfView({ lat: 20, lng: 0, altitude: 2.5 }, 2000);
            }
        }
    }, [start, end, flightState.hasTurbulence, flightState.progress, zoomAltitude, flightId]);

    // Update Plane and Trail
    useEffect(() => {
        if (flightState.isFlying && flightState.currentPosition) {
            // 1. Update Plane Object
            setCustomLayerData([{
                lat: flightState.currentPosition.lat,
                lng: flightState.currentPosition.lng,
                alt: 0.15, // Flying altitude
                heading: flightState.heading
            }]);

            // 2. Trailing Path (A solid line following the progress)
            if (start) {
                setPathData(prev => {
                    const newPoint = [flightState.currentPosition!.lat, flightState.currentPosition!.lng, 0.15];
                    // Reset path if just started
                    if (flightState.progress < 0.05) return [newPoint];
                    return [...prev, newPoint];
                });
            }

            // 3. Auto-follow Camera
            if (globeEl.current && flightState.progress > 0.01) { // Only follow once moving
                globeEl.current.pointOfView({
                    lat: flightState.currentPosition.lat,
                    lng: flightState.currentPosition.lng,
                    altitude: zoomAltitude
                }, 0); // Instant update for rigid lock
            }

        } else {
            setCustomLayerData([]);
            // Don't clear path immediately on finish to show the completed route
            if (!flightState.isFlying && flightState.progress !== 1) {
                setPathData([]);
            }
        }
    }, [flightState.progress, flightState.isFlying, flightState.currentPosition, flightState.heading, start, zoomAltitude]);


    return (
        <Globe
            ref={globeEl}
            globeImageUrl="//unpkg.com/three-globe/example/img/earth-blue-marble.jpg"
            bumpImageUrl="//unpkg.com/three-globe/example/img/earth-topology.png"
            backgroundImageUrl="//unpkg.com/three-globe/example/img/night-sky.png"
            atmosphereColor="#3a228a"
            atmosphereAltitude={0.25}

            arcsData={arcsData}
            arcColor="color"
            arcDashLength={0.4}
            arcDashGap={0.2}
            arcDashAnimateTime={(d: any) => d.dashAnimateTime || 2000}
            arcStroke={'stroke'}

            ringsData={ringsData}
            ringColor="color"
            ringMaxRadius={5}
            ringPropagationSpeed={2}
            ringRepeatPeriod={1000}

            // Render Plane using Custom Layer
            customLayerData={customLayerData}
            customThreeObject={(_d: any) => {
                // Detailed Airplane Group
                const group = new THREE.Group();

                // 1. Fuselage (Main Body) - White
                const fuselageGeo = new THREE.CapsuleGeometry(1.0, 10, 4, 16);
                const fuselageMat = new THREE.MeshPhongMaterial({ color: 0xffffff, specular: 0x111111, shininess: 30 });
                const fuselage = new THREE.Mesh(fuselageGeo, fuselageMat);
                fuselage.rotation.x = Math.PI / 2;
                group.add(fuselage);

                // Cockpit Windows - Black/Dark Blue
                const cockpitGeo = new THREE.BoxGeometry(1.1, 2.5, 1.2);
                const cockpitMat = new THREE.MeshLambertMaterial({ color: 0x222222 });
                const cockpit = new THREE.Mesh(cockpitGeo, cockpitMat);
                cockpit.position.set(0, 0.5, 3.5); // Near nose
                cockpit.rotation.x = 0.2;
                group.add(cockpit);

                // 2. Main Wings - Grey/White
                const wingGeo = new THREE.BoxGeometry(16, 0.2, 3);
                const wingMat = new THREE.MeshPhongMaterial({ color: 0xeeeeee, specular: 0x111111 });
                const wings = new THREE.Mesh(wingGeo, wingMat);
                wings.position.set(0, 0, 1);

                // Add some sweep/dihedral? Simple box for now but better positioned
                group.add(wings);

                // 3. Engines - Grey Cylinders under wings
                const engineGeo = new THREE.CylinderGeometry(0.6, 0.6, 2.5, 16);
                const engineMat = new THREE.MeshPhongMaterial({ color: 0x888888 });

                const engineL = new THREE.Mesh(engineGeo, engineMat);
                engineL.rotation.x = Math.PI / 2;
                engineL.position.set(-4, -0.8, 1.5);
                group.add(engineL);

                const engineR = new THREE.Mesh(engineGeo, engineMat);
                engineR.rotation.x = Math.PI / 2;
                engineR.position.set(4, -0.8, 1.5);
                group.add(engineR);

                // 4. Tail Section
                const tailGroup = new THREE.Group();
                tailGroup.position.set(0, 0, -4);

                // Vertical Stabilizer
                const vStabGeo = new THREE.BoxGeometry(0.2, 3, 2);
                const vStab = new THREE.Mesh(vStabGeo, wingMat);
                vStab.position.set(0, 1.5, 0);
                vStab.rotation.x = -0.3; // Sweep back
                tailGroup.add(vStab);

                // Horizontal Stabilizers
                const hStabGeo = new THREE.BoxGeometry(6, 0.2, 1.5);
                const hStab = new THREE.Mesh(hStabGeo, wingMat);
                hStab.position.set(0, 0.5, 0);
                tailGroup.add(hStab);

                group.add(tailGroup);

                // Scale down logic wrapper
                const wrapper = new THREE.Group();
                wrapper.add(group);

                // Adjust overall scale to be visible but realistic relative to view
                wrapper.scale.set(0.15, 0.15, 0.15);

                return wrapper;
            }}
            customThreeObjectUpdate={(obj, d: any) => {
                Object.assign(obj.position, globeEl.current?.getCoords(d.lat, d.lng, d.alt));

                // Orientation
                obj.lookAt(new THREE.Vector3(0, 0, 0));
                obj.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2));

                const headingRad = (d.heading || 0) * Math.PI / 180;
                obj.rotateY(-headingRad);
            }}

            // Trail Path
            pathsData={[pathData]}
            pathPoints={(d: any) => d}
            pathPointLat={(p: any) => p[0]}
            pathPointLng={(p: any) => p[1]}
            pathPointAlt={(p: any) => p[2]}
            pathColor={() => 'rgba(255, 255, 255, 0.6)'}
            pathStroke={2} // Thicker trail
        />
    );
};

