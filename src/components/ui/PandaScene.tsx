"use client";

import { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { ContactShadows } from "@react-three/drei";
import * as THREE from "three";
import type { PandaStatus } from "./PandaGuardian";

interface PandaSceneProps {
  gaze: { x: number; y: number };
  showPassword: boolean;
  status: PandaStatus;
  reduced: boolean;
}

/** Procedural fine-fur bump map — gives the CGI panda a realistic matte coat. */
function useFurTexture() {
  return useMemo(() => {
    if (typeof document === "undefined") return null;
    const size = 128;
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    const img = ctx.createImageData(size, size);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = 90 + Math.random() * 165;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
      img.data[i + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    // Fine directional fur strokes
    ctx.globalAlpha = 0.22;
    ctx.strokeStyle = "#ffffff";
    for (let i = 0; i < 220; i++) {
      const x = Math.random() * size;
      const y = Math.random() * size;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + (Math.random() - 0.5) * 3, y + 6 + Math.random() * 8);
      ctx.stroke();
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(5, 5);
    tex.needsUpdate = true;
    return tex;
  }, []);
}

function PandaModel({ gaze, showPassword, status, reduced }: PandaSceneProps) {
  const root = useRef<THREE.Group>(null);
  const torso = useRef<THREE.Group>(null);
  const head = useRef<THREE.Group>(null);
  const leftEye = useRef<THREE.Group>(null);
  const rightEye = useRef<THREE.Group>(null);
  const leftEar = useRef<THREE.Group>(null);
  const rightEar = useRef<THREE.Group>(null);
  const halo = useRef<THREE.Group>(null);
  const motes = useRef<THREE.Group>(null);

  const clock = useRef(0);
  const blinkAt = useRef(2.6);
  const blinkPhase = useRef(-1);
  const reactionAt = useRef<{ kind: PandaStatus; t: number } | null>(null);
  const prevStatus = useRef<PandaStatus>("idle");

  const fur = useFurTexture();
  const mats = useMemo(() => {
    const white = new THREE.MeshStandardMaterial({
      color: "#f4f0e8",
      roughness: 0.92,
      metalness: 0,
      bumpMap: fur,
      bumpScale: 0.022,
    });
    const black = new THREE.MeshStandardMaterial({
      color: "#0b0d12",
      roughness: 0.96,
      metalness: 0,
      bumpMap: fur,
      bumpScale: 0.02,
    });
    const nose = new THREE.MeshStandardMaterial({
      color: "#121216",
      roughness: 0.24,
      metalness: 0.12,
    });
    const eye = new THREE.MeshPhysicalMaterial({
      color: "#090a0d",
      roughness: 0.06,
      metalness: 0.08,
      clearcoat: 1,
      clearcoatRoughness: 0.04,
    });
    const glint = new THREE.MeshBasicMaterial({ color: "#fff8ee" });
    const gold = new THREE.MeshStandardMaterial({
      color: "#e8c99b",
      emissive: "#c89b63",
      emissiveIntensity: 0.55,
      roughness: 0.25,
      metalness: 0.85,
    });
    const ledge = new THREE.MeshStandardMaterial({
      color: "#10131a",
      roughness: 0.28,
      metalness: 0.55,
    });
    return { white, black, nose, eye, glint, gold, ledge };
  }, [fur]);

  useEffect(() => {
    return () => {
      Object.values(mats).forEach((m) => m.dispose());
      fur?.dispose();
    };
  }, [mats, fur]);

  useEffect(() => {
    if (status !== prevStatus.current && (status === "wrong" || status === "success")) {
      reactionAt.current = { kind: status, t: clock.current };
    }
    prevStatus.current = status;
  }, [status]);

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    if (!reduced) clock.current += delta;
    const t = clock.current;

    // Gentle breathing + seated bob
    if (torso.current) {
      torso.current.scale.y = 1 + Math.sin(t * 1.7) * 0.014;
      torso.current.position.y = -0.28 + Math.sin(t * 1.7) * 0.008;
    }
    if (root.current && !reduced) {
      root.current.position.y = Math.sin(t * 1.7) * 0.012;
    }

    const away = showPassword;
    const reaction = reactionAt.current;
    const elapsed = reaction ? t - reaction.t : 99;
    const shake =
      reaction?.kind === "wrong" && elapsed < 0.7
        ? Math.sin(elapsed * 38) * 0.24 * (1 - elapsed / 0.7)
        : 0;
    const nod =
      reaction?.kind === "success" && elapsed < 0.9
        ? Math.sin(elapsed * 9) * 0.17 * (1 - elapsed / 0.9)
        : 0;
    const hop =
      reaction?.kind === "success" && elapsed < 0.8
        ? Math.abs(Math.sin(elapsed * 7)) * 0.07 * (1 - elapsed / 0.8)
        : 0;

    // Head tracking — watches the cursor while signing in, turns away on eye click
    const targetYaw = reduced
      ? away
        ? -0.52
        : 0
      : away
      ? -0.66
      : gaze.x * 0.36 + shake;
    const targetPitch = reduced
      ? 0
      : away
      ? 0.03
      : gaze.y * 0.2 + nod + (status === "checking" ? -0.05 : 0);
    const targetRoll = reduced
      ? 0
      : away
      ? 0.14
      : status === "checking"
      ? 0.09
      : -gaze.x * 0.04;

    if (head.current) {
      head.current.rotation.y = THREE.MathUtils.damp(head.current.rotation.y, targetYaw, 5.2, delta);
      head.current.rotation.x = THREE.MathUtils.damp(head.current.rotation.x, targetPitch, 5.2, delta);
      head.current.rotation.z = THREE.MathUtils.damp(head.current.rotation.z, targetRoll, 4.8, delta);
      head.current.position.y = 0.36 + hop + Math.sin(t * 1.7) * 0.008;
      head.current.position.x = THREE.MathUtils.damp(
        head.current.position.x,
        away ? -0.05 : gaze.x * 0.025,
        5,
        delta
      );
    }

    // Eye pupils lead the head turn — the "gaze" itself
    const eyeX = away ? -0.03 : gaze.x * 0.022;
    const eyeY = away ? 0.002 : -gaze.y * 0.014;

    if (!reduced) {
      if (t > blinkAt.current && blinkPhase.current < 0) {
        blinkPhase.current = 0;
        blinkAt.current = t + 2.8 + Math.random() * 2.8;
      }
      if (blinkPhase.current >= 0) {
        blinkPhase.current += delta;
        if (blinkPhase.current > 0.17) blinkPhase.current = -1;
      }
    }
    const blink =
      blinkPhase.current >= 0
        ? 1 - 0.92 * Math.sin((blinkPhase.current / 0.17) * Math.PI)
        : 1;

    for (const eye of [leftEye.current, rightEye.current]) {
      if (!eye) continue;
      eye.position.x = THREE.MathUtils.damp(eye.position.x, eyeX, 8, delta);
      eye.position.y = THREE.MathUtils.damp(eye.position.y, eyeY, 8, delta);
      eye.scale.y = THREE.MathUtils.damp(eye.scale.y, blink, 24, delta);
    }

    // Occasional ear twitch
    const twitch = !reduced && Math.sin(t * 0.7) > 0.985 ? Math.sin(t * 22) * 0.12 : 0;
    if (leftEar.current) leftEar.current.rotation.z = 0.2 + twitch;
    if (rightEar.current) rightEar.current.rotation.z = -0.2 - twitch * 0.6;

    if (halo.current && !reduced) halo.current.rotation.z += delta * 0.22;
    if (motes.current && !reduced) {
      motes.current.rotation.y += delta * 0.35;
      motes.current.rotation.z = Math.sin(t * 0.4) * 0.12;
    }
  });

  return (
    <group ref={root} scale={0.94}>
      {/* Obsidian pedestal + slowly turning champagne ring */}
      <mesh position={[0, -0.72, 0]} material={mats.ledge}>
        <cylinderGeometry args={[1.02, 1.12, 0.12, 48]} />
      </mesh>
      <group ref={halo} position={[0, -0.65, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <mesh material={mats.gold}>
          <torusGeometry args={[1.04, 0.012, 10, 80]} />
        </mesh>
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <torusGeometry args={[1.18, 0.005, 8, 80]} />
          <meshBasicMaterial color="#e8c99b" transparent opacity={0.35} />
        </mesh>
      </group>

      {/* Seated body */}
      <group ref={torso} position={[0, -0.28, 0]}>
        <mesh material={mats.black} scale={[0.95, 1.04, 0.84]}>
          <sphereGeometry args={[0.55, 40, 32]} />
        </mesh>
        {/* White chest & shoulders */}
        <mesh position={[0, 0.12, 0.25]} material={mats.white} scale={[0.82, 0.9, 0.62]}>
          <sphereGeometry args={[0.42, 32, 24]} />
        </mesh>
        <mesh position={[-0.36, 0.26, 0.12]} material={mats.black} scale={[0.9, 1, 0.85]}>
          <sphereGeometry args={[0.23, 24, 20]} />
        </mesh>
        <mesh position={[0.36, 0.26, 0.12]} material={mats.black} scale={[0.9, 1, 0.85]}>
          <sphereGeometry args={[0.23, 24, 20]} />
        </mesh>
        {/* Arms resting forward */}
        <mesh position={[-0.44, -0.08, 0.28]} rotation={[0.28, 0, -0.34]} material={mats.black} scale={[0.8, 1.5, 0.8]}>
          <sphereGeometry args={[0.19, 24, 20]} />
        </mesh>
        <mesh position={[0.44, -0.08, 0.28]} rotation={[0.28, 0, 0.34]} material={mats.black} scale={[0.8, 1.5, 0.8]}>
          <sphereGeometry args={[0.19, 24, 20]} />
        </mesh>
        {/* Paws on the obsidian ledge */}
        <mesh position={[-0.26, -0.36, 0.53]} material={mats.black} scale={[1.05, 0.55, 1.25]}>
          <sphereGeometry args={[0.16, 24, 18]} />
        </mesh>
        <mesh position={[0.26, -0.36, 0.53]} material={mats.black} scale={[1.05, 0.55, 1.25]}>
          <sphereGeometry args={[0.16, 24, 18]} />
        </mesh>
      </group>

      {/* Articulated head — the 3D gaze rig */}
      <group ref={head} position={[0, 0.36, 0.05]}>
        <mesh material={mats.white} scale={[1.04, 0.95, 0.94]}>
          <sphereGeometry args={[0.5, 48, 36]} />
        </mesh>
        {/* Cheek volume */}
        <mesh position={[-0.31, -0.13, 0.22]} material={mats.white} scale={[1, 0.88, 0.78]}>
          <sphereGeometry args={[0.25, 28, 22]} />
        </mesh>
        <mesh position={[0.31, -0.13, 0.22]} material={mats.white} scale={[1, 0.88, 0.78]}>
          <sphereGeometry args={[0.25, 28, 22]} />
        </mesh>

        {/* Ears */}
        <group ref={leftEar} position={[-0.39, 0.42, -0.02]} rotation={[0, 0, 0.2]}>
          <mesh material={mats.black} scale={[1, 1, 0.72]}>
            <sphereGeometry args={[0.165, 24, 18]} />
          </mesh>
        </group>
        <group ref={rightEar} position={[0.39, 0.42, -0.02]} rotation={[0, 0, -0.2]}>
          <mesh material={mats.black} scale={[1, 1, 0.72]}>
            <sphereGeometry args={[0.165, 24, 18]} />
          </mesh>
        </group>

        {/* Iconic slanted black eye patches */}
        <mesh position={[-0.21, 0.075, 0.415]} rotation={[0.06, -0.24, 0.32]} material={mats.black} scale={[0.92, 1.22, 0.28]}>
          <sphereGeometry args={[0.19, 28, 22]} />
        </mesh>
        <mesh position={[0.21, 0.075, 0.415]} rotation={[0.06, 0.24, -0.32]} material={mats.black} scale={[0.92, 1.22, 0.28]}>
          <sphereGeometry args={[0.19, 28, 22]} />
        </mesh>

        {/* Movable eyes with specular catchlights */}
        <group ref={leftEye} position={[-0.205, 0.07, 0.485]}>
          <mesh material={mats.eye}>
            <sphereGeometry args={[0.056, 24, 18]} />
          </mesh>
          <mesh position={[-0.017, 0.02, 0.048]} material={mats.glint}>
            <sphereGeometry args={[0.014, 12, 10]} />
          </mesh>
          <mesh position={[0.018, -0.02, 0.046]} material={mats.glint} scale={0.55}>
            <sphereGeometry args={[0.009, 10, 8]} />
          </mesh>
        </group>
        <group ref={rightEye} position={[0.205, 0.07, 0.485]}>
          <mesh material={mats.eye}>
            <sphereGeometry args={[0.056, 24, 18]} />
          </mesh>
          <mesh position={[-0.017, 0.02, 0.048]} material={mats.glint}>
            <sphereGeometry args={[0.014, 12, 10]} />
          </mesh>
          <mesh position={[0.018, -0.02, 0.046]} material={mats.glint} scale={0.55}>
            <sphereGeometry args={[0.009, 10, 8]} />
          </mesh>
        </group>

        {/* Muzzle + glossy nose */}
        <mesh position={[0, -0.15, 0.42]} material={mats.white} scale={[1.2, 0.78, 0.72]}>
          <sphereGeometry args={[0.21, 28, 22]} />
        </mesh>
        <mesh position={[0, -0.085, 0.575]} material={mats.nose} scale={[1.25, 0.78, 0.68]}>
          <sphereGeometry args={[0.068, 24, 18]} />
        </mesh>
        <mesh position={[-0.02, -0.05, 0.619]} material={mats.glint} scale={[0.8, 0.4, 0.3]}>
          <sphereGeometry args={[0.017, 10, 8]} />
        </mesh>
        {/* Subtle muzzle line */}
        <mesh position={[0, -0.195, 0.562]} rotation={[0, 0, Math.PI]} material={mats.nose}>
          <torusGeometry args={[0.052, 0.007, 8, 20, Math.PI]} />
        </mesh>
      </group>

      {/* Floating champagne dust motes */}
      <group ref={motes}>
        {Array.from({ length: 7 }).map((_, i) => {
          const angle = (i / 7) * Math.PI * 2;
          return (
            <mesh
              key={i}
              position={[Math.cos(angle) * 1.16, -0.35 + (i % 4) * 0.26, Math.sin(angle) * 0.9]}
              material={mats.gold}
              scale={i % 2 === 0 ? 0.018 : 0.012}
            >
              <sphereGeometry args={[1, 8, 8]} />
            </mesh>
          );
        })}
      </group>

      <ContactShadows
        position={[0, -0.655, 0]}
        opacity={0.55}
        scale={2.8}
        blur={2.4}
        far={1.6}
        color="#000000"
      />
    </group>
  );
}

export default function PandaScene(props: PandaSceneProps) {
  return (
    <Canvas
      camera={{ position: [0, 0.42, 3.15], fov: 34 }}
      dpr={[1, 2]}
      gl={{ alpha: true, antialias: true, powerPreference: "high-performance" }}
      style={{ width: "100%", height: "100%", background: "transparent" }}
    >
      <ambientLight intensity={0.3} color="#b9b2c8" />
      <directionalLight position={[-2.6, 3.2, 3.4]} intensity={1.65} color="#fce8cb" />
      <directionalLight position={[2.8, 1.6, -2.2]} intensity={0.95} color="#8b7bff" />
      <pointLight position={[0, -0.1, 2.4]} intensity={0.35} color="#e8c99b" distance={6} />
      <PandaModel {...props} />
    </Canvas>
  );
}
