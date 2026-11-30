"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";

interface HubNode {
  name: string;
  lat: number;
  lon: number;
  color: string;
}

const INDIA_HUBS: HubNode[] = [
  { name: "New Delhi", lat: 28.61, lon: 77.21, color: "#00D4FF" },
  { name: "Mumbai", lat: 19.07, lon: 72.87, color: "#4263FF" },
  { name: "Bengaluru", lat: 12.97, lon: 77.59, color: "#00D4FF" },
  { name: "Hyderabad", lat: 17.38, lon: 78.48, color: "#8B5CF6" },
  { name: "Chennai", lat: 13.08, lon: 80.27, color: "#00D4FF" },
  { name: "Kolkata", lat: 22.57, lon: 88.36, color: "#4263FF" },
  { name: "Pune", lat: 18.52, lon: 73.85, color: "#8B5CF6" },
  { name: "Ahmedabad", lat: 23.02, lon: 72.57, color: "#00D4FF" },
  { name: "Guwahati", lat: 26.14, lon: 91.73, color: "#8B5CF6" },
  { name: "Kochi", lat: 9.93, lon: 76.26, color: "#4263FF" },
];

function latLonToVec3(lat: number, lon: number, radius: number): THREE.Vector3 {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lon + 180) * (Math.PI / 180);
  const x = -(radius * Math.sin(phi) * Math.cos(theta));
  const z = radius * Math.sin(phi) * Math.sin(theta);
  const y = radius * Math.cos(phi);
  return new THREE.Vector3(x, y, z);
}

function GlobeScene({ reducedMotion }: { reducedMotion: boolean }) {
  const groupRef = useRef<THREE.Group>(null);
  const radius = 2.05;

  // Center globe rotation toward India (lon ~78°E)
  const initialRotY = useMemo(() => -((78 + 180) * (Math.PI / 180)) + Math.PI / 2, []);

  const hubPositions = useMemo(
    () => INDIA_HUBS.map((h) => ({ ...h, pos: latLonToVec3(h.lat, h.lon, radius + 0.04) })),
    []
  );

  const arcs = useMemo(() => {
    const pairs: [number, number][] = [
      [0, 1], [0, 2], [0, 5], [1, 2], [2, 4], [2, 3], [3, 5], [1, 6], [7, 0], [5, 8], [2, 9],
    ];
    return pairs.map(([a, b]) => {
      const start = hubPositions[a].pos;
      const end = hubPositions[b].pos;
      const mid = start.clone().add(end).multiplyScalar(0.5).normalize().multiplyScalar(radius + 0.35);
      const curve = new THREE.QuadraticBezierCurve3(start, mid, end);
      return curve.getPoints(28);
    });
  }, [hubPositions]);

  const particlePositions = useMemo(() => {
    const arr = new Float32Array(180 * 3);
    for (let i = 0; i < 180; i++) {
      const r = 2.45 + (i % 6) * 0.1;
      const theta = (i * 137.5 * Math.PI) / 180;
      const phi = Math.acos(1 - (2 * (i + 0.5)) / 180);
      arr[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      arr[i * 3 + 1] = r * Math.cos(phi);
      arr[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    return arr;
  }, []);

  useFrame((state, delta) => {
    if (!groupRef.current || reducedMotion) return;
    groupRef.current.rotation.y += delta * 0.14;
    groupRef.current.rotation.x = THREE.MathUtils.lerp(
      groupRef.current.rotation.x,
      0.28 + state.pointer.y * 0.08,
      0.04
    );
  });

  return (
    <>
      <ambientLight intensity={0.6} />
      <pointLight position={[6, 5, 6]} intensity={2.2} color="#00D4FF" />
      <pointLight position={[-6, -4, -4]} intensity={1.4} color="#8B5CF6" />

      <group ref={groupRef} rotation={[0.28, initialRotY, 0.08]}>
        {/* Core Digital Sphere */}
        <mesh>
          <sphereGeometry args={[radius, 40, 40]} />
          <meshStandardMaterial
            color="#0B142C"
            roughness={0.5}
            metalness={0.4}
            emissive="#12214A"
            emissiveIntensity={0.45}
          />
        </mesh>

        {/* Latitude/Longitude Wireframe Shell */}
        <mesh>
          <sphereGeometry args={[radius + 0.015, 28, 28]} />
          <meshBasicMaterial color="#4263FF" wireframe transparent opacity={0.22} />
        </mesh>

        {/* India Tech Hub Nodes */}
        {hubPositions.map((hub) => (
          <group key={hub.name} position={hub.pos}>
            <mesh>
              <sphereGeometry args={[0.045, 12, 12]} />
              <meshBasicMaterial color={hub.color} />
            </mesh>
            <mesh>
              <sphereGeometry args={[0.09, 12, 12]} />
              <meshBasicMaterial color={hub.color} transparent opacity={0.25} />
            </mesh>
          </group>
        ))}

        {/* Network Connection Arcs */}
        {arcs.map((pts, idx) => (
          <line key={idx}>
            <bufferGeometry>
              <bufferAttribute
                attach="attributes-position"
                args={[new Float32Array(pts.flatMap((p) => [p.x, p.y, p.z])), 3]}
              />
            </bufferGeometry>
            <lineBasicMaterial color={idx % 2 === 0 ? "#00D4FF" : "#8B5CF6"} transparent opacity={0.6} />
          </line>
        ))}

        {/* Orbital Ring */}
        <mesh rotation={[Math.PI / 2.4, 0.2, 0]}>
          <torusGeometry args={[2.55, 0.012, 8, 96]} />
          <meshBasicMaterial color="#00D4FF" transparent opacity={0.35} />
        </mesh>
      </group>

      {/* Ambient Floating Particles */}
      <points>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[particlePositions, 3]} />
        </bufferGeometry>
        <pointsMaterial size={0.03} color="#AAB4C8" transparent opacity={0.55} />
      </points>
    </>
  );
}

function ResponsiveCamera() {
  const { camera, size } = useThree();
  useEffect(() => {
    const aspect = size.width / Math.max(size.height, 1);
    // Keep the 2.55-radius orbital ring + particles 100% inside the frustum on any aspect ratio.
    const zDist = Math.max(7.8, 7.8 / Math.min(aspect, 1));
    camera.position.set(0, 0, zDist);
    camera.updateProjectionMatrix();
  }, [camera, size.width, size.height]);
  return null;
}

function WebGLFallback() {
  return (
    <div className="relative flex h-full min-h-[280px] w-full items-center justify-center py-4">
      <div className="relative h-60 w-60 rounded-full border border-[#00D4FF]/30 bg-gradient-to-br from-[#4263FF]/20 via-[#0E162B] to-[#8B5CF6]/20 shadow-[0_0_90px_rgba(0,212,255,0.22)] sm:h-72 sm:w-72 2xl:h-80 2xl:w-80">
        <div className="absolute inset-4 rounded-full border border-dashed border-[#4263FF]/40" />
        <div className="absolute inset-10 rounded-full border border-[#00D4FF]/30" />
        <div className="flex h-full flex-col items-center justify-center px-6 text-center">
          <span className="text-xs font-semibold uppercase tracking-[0.25em] text-[#00D4FF]">
            All-India Network
          </span>
          <span className="mt-2 text-lg font-bold text-white">Connected Innovation</span>
          <span className="mt-1 text-xs text-[#AAB4C8]">30 Days • 4 Civic Challenges</span>
        </div>
      </div>
    </div>
  );
}

export function IndiaGlobe() {
  const [webglReady, setWebglReady] = useState<boolean>(true);
  const [reducedMotion, setReducedMotion] = useState<boolean>(false);

  useEffect(() => {
    try {
      const canvas = document.createElement("canvas");
      const gl = canvas.getContext("webgl") || canvas.getContext("experimental-webgl");
      if (!gl) setWebglReady(false);
    } catch {
      setWebglReady(false);
    }

    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  if (!webglReady) {
    return <WebGLFallback />;
  }

  return (
    <div className="relative mx-auto flex w-full max-w-[540px] flex-col items-center 2xl:max-w-[620px] min-[2200px]:max-w-[700px]">
      <div className="relative h-[300px] w-full sm:h-[400px] lg:h-[460px] 2xl:h-[520px] min-[2200px]:h-[600px]">
        <div className="pointer-events-none absolute inset-6 rounded-full bg-radial from-[#4263FF]/20 via-transparent to-transparent blur-3xl" />
        <Canvas camera={{ position: [0, 0, 7.8], fov: 42 }} dpr={[1, 1.75]}>
          <ResponsiveCamera />
          <GlobeScene reducedMotion={reducedMotion} />
        </Canvas>
      </div>
      <div className="pointer-events-none mt-1 rounded-full border border-white/10 bg-[#080D1B]/80 px-3.5 py-1 text-center text-[10px] font-medium tracking-wider text-[#AAB4C8] backdrop-blur sm:text-[11px]">
        LIVE INDIA INNOVATION MESH • INTERACTIVE 3D
      </div>
    </div>
  );
}
