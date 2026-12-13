"use client";

import React, { Component, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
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

class GlobeErrorBoundary extends Component<{ fallback: React.ReactNode; children: React.ReactNode }, { hasError: boolean }> {
  constructor(props: { fallback: React.ReactNode; children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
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

  const arcArrays = useMemo(() => {
    const pairs: [number, number][] = [
      [0, 1], [0, 2], [0, 5], [1, 2], [2, 4], [2, 3], [3, 5], [1, 6], [7, 0], [5, 8], [2, 9],
    ];
    return pairs.map(([a, b]) => {
      const start = hubPositions[a].pos;
      const end = hubPositions[b].pos;
      const mid = start.clone().add(end).multiplyScalar(0.5).normalize().multiplyScalar(radius + 0.35);
      const curve = new THREE.QuadraticBezierCurve3(start, mid, end);
      const pts = curve.getPoints(28);
      return new Float32Array(pts.flatMap((p) => [p.x, p.y, p.z]));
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

  useFrame((_, delta) => {
    if (!groupRef.current) return;
    const speed = reducedMotion ? 0.12 : 0.28;
    groupRef.current.rotation.y += Math.min(delta, 0.1) * speed;
  });

  return (
    <>
      <ambientLight intensity={0.7} />
      <pointLight position={[6, 5, 6]} intensity={2.4} color="#00D4FF" />
      <pointLight position={[-6, -4, -4]} intensity={1.5} color="#8B5CF6" />

      <OrbitControls enableZoom={false} enablePan={false} enableDamping dampingFactor={0.06} rotateSpeed={0.7} />

      <group ref={groupRef} rotation={[0.28, initialRotY, 0.08]}>
        {/* Core Digital Sphere */}
        <mesh>
          <sphereGeometry args={[radius, 40, 40]} />
          <meshStandardMaterial
            color="#0B142C"
            roughness={0.45}
            metalness={0.45}
            emissive="#14285A"
            emissiveIntensity={0.5}
          />
        </mesh>

        {/* Latitude/Longitude Wireframe Shell */}
        <mesh>
          <sphereGeometry args={[radius + 0.015, 28, 28]} />
          <meshBasicMaterial color="#4263FF" wireframe transparent opacity={0.26} />
        </mesh>

        {/* India Tech Hub Nodes */}
        {hubPositions.map((hub) => (
          <group key={hub.name} position={hub.pos}>
            <mesh>
              <sphereGeometry args={[0.048, 12, 12]} />
              <meshBasicMaterial color={hub.color} />
            </mesh>
            <mesh>
              <sphereGeometry args={[0.095, 12, 12]} />
              <meshBasicMaterial color={hub.color} transparent opacity={0.28} />
            </mesh>
          </group>
        ))}

        {/* Network Connection Arcs */}
        {arcArrays.map((arr, idx) => (
          <line key={idx}>
            <bufferGeometry>
              <bufferAttribute attach="attributes-position" args={[arr, 3]} />
            </bufferGeometry>
            <lineBasicMaterial color={idx % 2 === 0 ? "#00D4FF" : "#8B5CF6"} transparent opacity={0.65} />
          </line>
        ))}

        {/* Orbital Ring */}
        <mesh rotation={[Math.PI / 2.4, 0.2, 0]}>
          <torusGeometry args={[2.55, 0.014, 8, 96]} />
          <meshBasicMaterial color="#00D4FF" transparent opacity={0.4} />
        </mesh>
      </group>

      {/* Ambient Floating Particles */}
      <points>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[particlePositions, 3]} />
        </bufferGeometry>
        <pointsMaterial size={0.032} color="#AAB4C8" transparent opacity={0.6} />
      </points>
    </>
  );
}

function ResponsiveCamera() {
  const { camera, size } = useThree();
  useEffect(() => {
    const aspect = size.width / Math.max(size.height, 1);
    const zDist = Math.max(7.6, 7.6 / Math.min(aspect, 1));
    camera.position.set(0, 0, zDist);
    camera.updateProjectionMatrix();
  }, [camera, size.width, size.height]);
  return null;
}

function WebGLFallback() {
  return (
    <div className="relative flex h-full min-h-[280px] w-full items-center justify-center py-4">
      <div className="relative h-60 w-60 rounded-full border border-[#00D4FF]/30 bg-gradient-to-br from-[#4263FF]/20 via-[#0E162B] to-[#8B5CF6]/20 shadow-[0_0_90px_rgba(0,212,255,0.22)] sm:h-72 sm:w-72 2xl:h-80 2xl:w-80">
        <div className="absolute inset-4 rounded-full border border-dashed border-[#4263FF]/40 animate-spin" style={{ animationDuration: "24s" }} />
        <div className="absolute inset-10 rounded-full border border-[#00D4FF]/30" />
        <div className="flex h-full flex-col items-center justify-center px-6 text-center">
          <span className="text-xs font-semibold uppercase tracking-[0.25em] text-[#00D4FF]">
            All-India Network
          </span>
          <span className="mt-2 text-lg font-bold text-white">Connected Innovation</span>
          <span className="mt-1 text-xs text-[#AAB4C8]">All-India Innovation Code Challenge</span>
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
      const gl =
        canvas.getContext("webgl2") ||
        canvas.getContext("webgl") ||
        canvas.getContext("experimental-webgl");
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
    <div className="relative mx-auto flex w-full max-w-[340px] flex-col items-center sm:max-w-[540px] 2xl:max-w-[640px] min-[2200px]:max-w-[740px] min-[3200px]:max-w-[860px]">
      <div className="relative h-[260px] w-full cursor-grab active:cursor-grabbing sm:h-[400px] lg:h-[460px] 2xl:h-[520px] min-[2200px]:h-[600px] min-[3200px]:h-[680px]">
        <div className="pointer-events-none absolute inset-6 rounded-full bg-radial from-[#4263FF]/20 via-transparent to-transparent blur-3xl" />
        <GlobeErrorBoundary fallback={<WebGLFallback />}>
          <Canvas
            camera={{ position: [0, 0, 7.6], fov: 42 }}
            dpr={[1, 1.75]}
            gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
            onCreated={({ gl }) => {
              gl.domElement.addEventListener("webglcontextlost", (e) => {
                e.preventDefault();
                setWebglReady(false);
              });
            }}
          >
            <ResponsiveCamera />
            <GlobeScene reducedMotion={reducedMotion} />
          </Canvas>
        </GlobeErrorBoundary>
      </div>
      <div className="pointer-events-none mt-1 rounded-full border border-white/10 bg-[#080D1B]/80 px-3.5 py-1 text-center text-[10px] font-medium tracking-wider text-[#AAB4C8] backdrop-blur sm:text-[11px]">
        LIVE INDIA INNOVATION MESH • DRAG TO ROTATE
      </div>
    </div>
  );
}
