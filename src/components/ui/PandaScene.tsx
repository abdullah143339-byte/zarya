"use client";

import { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { PandaStatus } from "./PandaGuardian";

interface PandaSceneProps {
  gaze: { x: number; y: number };
  showPassword: boolean;
  status: PandaStatus;
  reduced: boolean;
}

/** Procedural fine-fur bump map — realistic matte coat rather than smooth plastic. */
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
    ctx.globalAlpha = 0.24;
    ctx.strokeStyle = "#ffffff";
    for (let i = 0; i < 240; i++) {
      const x = Math.random() * size;
      const y = Math.random() * size;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + (Math.random() - 0.5) * 3, y + 6 + Math.random() * 9);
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
  const leftBrow = useRef<THREE.Mesh>(null);
  const rightBrow = useRef<THREE.Mesh>(null);
  const mouthArc = useRef<THREE.Mesh>(null);
  const leftEar = useRef<THREE.Group>(null);
  const rightEar = useRef<THREE.Group>(null);
  const halo = useRef<THREE.Group>(null);
  const motes = useRef<THREE.Group>(null);

  const clock = useRef(0);
  const blinkAt = useRef(2.4);
  const blinkPhase = useRef(-1);
  const reactionAt = useRef<{ kind: PandaStatus; t: number } | null>(null);
  const prevStatus = useRef<PandaStatus>("idle");
  const mouthHappy = useRef(0);

  const fur = useFurTexture();
  const mats = useMemo(() => {
    const white = new THREE.MeshStandardMaterial({
      color: "#f6f2ea",
      roughness: 0.9,
      metalness: 0,
      bumpMap: fur,
      bumpScale: 0.022,
    });
    const black = new THREE.MeshStandardMaterial({
      color: "#0b0d12",
      roughness: 0.94,
      metalness: 0,
      bumpMap: fur,
      bumpScale: 0.02,
    });
    const sclera = new THREE.MeshBasicMaterial({ color: "#fffaf2" });
    const iris = new THREE.MeshPhysicalMaterial({
      color: "#0b0a0e",
      roughness: 0.05,
      metalness: 0.08,
      clearcoat: 1,
      clearcoatRoughness: 0.03,
    });
    const brow = new THREE.MeshStandardMaterial({
      color: "#1c1f28",
      roughness: 0.85,
      bumpMap: fur,
      bumpScale: 0.012,
    });
    const glint = new THREE.MeshBasicMaterial({ color: "#fffdf6" });
    const gold = new THREE.MeshStandardMaterial({
      color: "#e8c99b",
      emissive: "#c89b63",
      emissiveIntensity: 0.6,
      roughness: 0.25,
      metalness: 0.82,
    });
    return { white, black, sclera, iris, brow, glint, gold };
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

    const away = showPassword;
    const upset = status === "wrong";
    const happy = status === "success";
    const checking = status === "checking";
    const reaction = reactionAt.current;
    const elapsed = reaction ? t - reaction.t : 99;

    // Breathing + seated weight shift
    if (torso.current) {
      const slump = upset ? -0.055 : happy ? 0.025 : 0;
      torso.current.scale.y = 1 + Math.sin(t * 1.7) * 0.014;
      torso.current.position.y = -0.3 + slump + Math.sin(t * 1.7) * 0.008;
    }
    if (root.current && !reduced) {
      root.current.position.y = Math.sin(t * 1.7) * 0.012;
    }

    // Angry-sad head shake / happy nod + little hop
    const shake =
      reaction?.kind === "wrong" && elapsed < 0.75
        ? Math.sin(elapsed * 34) * 0.26 * (1 - elapsed / 0.75)
        : 0;
    const nod =
      reaction?.kind === "success" && elapsed < 0.9
        ? Math.sin(elapsed * 9) * 0.18 * (1 - elapsed / 0.9)
        : 0;
    const hop =
      reaction?.kind === "success" && elapsed < 0.9
        ? Math.abs(Math.sin(elapsed * 7)) * 0.085 * (1 - elapsed / 0.9)
        : 0;

    // Head is pitched downward toward the sign-in form by default
    const targetYaw = reduced
      ? away
        ? -0.62
        : 0
      : away
      ? -0.78
      : gaze.x * 0.32 + shake;
    const targetPitch = reduced
      ? 0.24
      : away
      ? 0.08
      : (upset ? 0.36 : happy ? -0.08 : checking ? 0.34 : 0.26) +
        nod +
        gaze.y * 0.1;
    const targetRoll = reduced
      ? 0
      : away
      ? 0.15
      : upset
      ? -0.07
      : happy
      ? 0.04
      : -gaze.x * 0.04;

    if (head.current) {
      head.current.rotation.y = THREE.MathUtils.damp(head.current.rotation.y, targetYaw, 5.4, delta);
      head.current.rotation.x = THREE.MathUtils.damp(head.current.rotation.x, targetPitch, 5.4, delta);
      head.current.rotation.z = THREE.MathUtils.damp(head.current.rotation.z, targetRoll, 4.8, delta);
      head.current.position.y = 0.44 + hop + (upset ? -0.045 : 0) + Math.sin(t * 1.7) * 0.008;
      head.current.position.x = THREE.MathUtils.damp(
        head.current.position.x,
        away ? -0.06 : gaze.x * 0.03,
        5,
        delta
      );
    }

    // Pupils lead the head turn; downward bias toward the form
    const eyeX = away ? -0.028 : gaze.x * 0.024;
    const eyeY = away ? 0.004 : upset ? -0.012 : happy ? 0.006 : -0.015 - gaze.y * 0.008;

    if (!reduced) {
      if (t > blinkAt.current && blinkPhase.current < 0) {
        blinkPhase.current = 0;
        blinkAt.current = t + 2.6 + Math.random() * 2.6;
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
    const emotionOpen = upset ? 0.8 : happy ? 0.92 : 1;

    for (const eye of [leftEye.current, rightEye.current]) {
      if (!eye) continue;
      eye.position.x = THREE.MathUtils.damp(eye.position.x, eyeX, 8, delta);
      eye.position.y = THREE.MathUtils.damp(eye.position.y, eyeY, 8, delta);
      eye.scale.y = THREE.MathUtils.damp(eye.scale.y, blink * emotionOpen, 24, delta);
    }

    // Brows: mixed angry + sad on failure, lifted & warm on success
    const lbZ = upset ? -0.42 : happy ? 0.22 : 0.12;
    const rbZ = upset ? -0.34 : happy ? -0.22 : -0.12;
    const browY = happy ? 0.275 : upset ? 0.235 : 0.255;
    if (leftBrow.current) {
      leftBrow.current.rotation.z = THREE.MathUtils.damp(leftBrow.current.rotation.z, lbZ, 7, delta);
      leftBrow.current.position.y = THREE.MathUtils.damp(leftBrow.current.position.y, browY, 7, delta);
    }
    if (rightBrow.current) {
      rightBrow.current.rotation.z = THREE.MathUtils.damp(rightBrow.current.rotation.z, rbZ, 7, delta);
      rightBrow.current.position.y = THREE.MathUtils.damp(rightBrow.current.position.y, browY, 7, delta);
    }

    // Mouth arc: 0 = frown (angry/sad), PI = smile (happy)
    if (mouthArc.current) {
      mouthHappy.current = THREE.MathUtils.damp(
        mouthHappy.current,
        happy ? 1 : 0,
        6,
        delta
      );
      const strength = upset ? 1 : happy ? 0.95 : 0;
      mouthArc.current.rotation.z = mouthHappy.current * Math.PI;
      mouthArc.current.scale.y = THREE.MathUtils.damp(
        mouthArc.current.scale.y,
        strength,
        8,
        delta
      );
    }

    // Ear twitch + perk on success, droop on failure
    const twitch = !reduced && Math.sin(t * 0.7) > 0.985 ? Math.sin(t * 22) * 0.12 : 0;
    const earDroop = upset ? -0.22 : happy ? 0.14 : 0;
    if (leftEar.current) leftEar.current.rotation.z = 0.2 + earDroop + twitch;
    if (rightEar.current) rightEar.current.rotation.z = -0.2 - earDroop - twitch * 0.6;

    if (halo.current && !reduced) halo.current.rotation.z += delta * (happy ? 0.55 : 0.2);
    if (motes.current && !reduced) {
      motes.current.rotation.y += delta * (happy ? 0.75 : 0.28);
      motes.current.rotation.z = Math.sin(t * 0.4) * 0.1;
    }
  });

  return (
    <group ref={root} scale={1.26}>
      {/* Seated body */}
      <group ref={torso} position={[0, -0.3, 0]}>
        <mesh material={mats.black} scale={[0.98, 1.06, 0.82]}>
          <sphereGeometry args={[0.55, 40, 32]} />
        </mesh>
        {/* White chest + shoulder band */}
        <mesh position={[0, 0.1, 0.26]} material={mats.white} scale={[0.8, 0.88, 0.62]}>
          <sphereGeometry args={[0.42, 32, 24]} />
        </mesh>
        <mesh position={[-0.36, 0.28, 0.1]} material={mats.black} scale={[0.92, 1, 0.86]}>
          <sphereGeometry args={[0.23, 24, 20]} />
        </mesh>
        <mesh position={[0.36, 0.28, 0.1]} material={mats.black} scale={[0.92, 1, 0.86]}>
          <sphereGeometry args={[0.23, 24, 20]} />
        </mesh>
        {/* Arms reaching down over the top edge of the login card */}
        <mesh position={[-0.44, -0.06, 0.32]} rotation={[0.34, 0, -0.26]} material={mats.black} scale={[0.82, 1.55, 0.82]}>
          <sphereGeometry args={[0.19, 24, 20]} />
        </mesh>
        <mesh position={[0.44, -0.06, 0.32]} rotation={[0.34, 0, 0.26]} material={mats.black} scale={[0.82, 1.55, 0.82]}>
          <sphereGeometry args={[0.19, 24, 20]} />
        </mesh>
        {/* Paws draped forward onto the card */}
        <mesh position={[-0.29, -0.44, 0.62]} rotation={[0.22, 0, 0]} material={mats.black} scale={[1.18, 0.58, 1.32]}>
          <sphereGeometry args={[0.17, 24, 18]} />
        </mesh>
        <mesh position={[0.29, -0.44, 0.62]} rotation={[0.22, 0, 0]} material={mats.black} scale={[1.18, 0.58, 1.32]}>
          <sphereGeometry args={[0.17, 24, 18]} />
        </mesh>
        {[-0.29, 0.29].map((px) =>
          [-0.07, 0, 0.07].map((offset) => (
            <mesh
              key={`${px}-${offset}`}
              position={[px + offset, -0.5, 0.77]}
              material={mats.black}
              scale={[0.9, 0.55, 1.1]}
            >
              <sphereGeometry args={[0.036, 12, 10]} />
            </mesh>
          ))
        )}
      </group>

      {/* Articulated head — expressive downward gaze rig */}
      <group ref={head} position={[0, 0.44, 0.14]} rotation={[0.26, 0, 0]}>
        <mesh material={mats.white} scale={[1.12, 1.02, 0.98]}>
          <sphereGeometry args={[0.5, 48, 36]} />
        </mesh>
        <mesh position={[-0.31, -0.13, 0.22]} material={mats.white} scale={[1, 0.88, 0.78]}>
          <sphereGeometry args={[0.25, 28, 22]} />
        </mesh>
        <mesh position={[0.31, -0.13, 0.22]} material={mats.white} scale={[1, 0.88, 0.78]}>
          <sphereGeometry args={[0.25, 28, 22]} />
        </mesh>

        {/* Ears */}
        <group ref={leftEar} position={[-0.4, 0.44, -0.02]} rotation={[0, 0, 0.2]}>
          <mesh material={mats.black} scale={[1, 1, 0.72]}>
            <sphereGeometry args={[0.165, 24, 18]} />
          </mesh>
        </group>
        <group ref={rightEar} position={[0.4, 0.44, -0.02]} rotation={[0, 0, -0.2]}>
          <mesh material={mats.black} scale={[1, 1, 0.72]}>
            <sphereGeometry args={[0.165, 24, 18]} />
          </mesh>
        </group>

        {/* Slanted black eye patches */}
        <mesh position={[-0.21, 0.085, 0.425]} rotation={[0.06, -0.22, 0.34]} material={mats.black} scale={[0.98, 1.28, 0.28]}>
          <sphereGeometry args={[0.195, 28, 22]} />
        </mesh>
        <mesh position={[0.21, 0.085, 0.425]} rotation={[0.06, 0.22, -0.34]} material={mats.black} scale={[0.98, 1.28, 0.28]}>
          <sphereGeometry args={[0.195, 28, 22]} />
        </mesh>

        {/* Highly visible eyes: white sclera, glossy dark pupil, bright catchlights */}
        <group ref={leftEye} position={[-0.215, 0.09, 0.515]}>
          <mesh material={mats.sclera}>
            <sphereGeometry args={[0.102, 24, 18]} />
          </mesh>
          <mesh position={[0, -0.01, 0.045]} material={mats.iris}>
            <sphereGeometry args={[0.064, 24, 18]} />
          </mesh>
          <mesh position={[-0.022, 0.028, 0.112]} material={mats.glint}>
            <sphereGeometry args={[0.024, 12, 10]} />
          </mesh>
          <mesh position={[0.024, -0.022, 0.108]} material={mats.glint} scale={0.6}>
            <sphereGeometry args={[0.015, 10, 8]} />
          </mesh>
        </group>
        <group ref={rightEye} position={[0.215, 0.09, 0.515]}>
          <mesh material={mats.sclera}>
            <sphereGeometry args={[0.102, 24, 18]} />
          </mesh>
          <mesh position={[0, -0.01, 0.045]} material={mats.iris}>
            <sphereGeometry args={[0.064, 24, 18]} />
          </mesh>
          <mesh position={[-0.022, 0.028, 0.112]} material={mats.glint}>
            <sphereGeometry args={[0.024, 12, 10]} />
          </mesh>
          <mesh position={[0.024, -0.022, 0.108]} material={mats.glint} scale={0.6}>
            <sphereGeometry args={[0.015, 10, 8]} />
          </mesh>
        </group>

        {/* Expressive brows above the eye patches */}
        <mesh ref={leftBrow} position={[-0.205, 0.255, 0.455]} rotation={[0, 0, 0.12]} material={mats.brow} scale={[1.55, 0.28, 0.4]}>
          <sphereGeometry args={[0.085, 16, 12]} />
        </mesh>
        <mesh ref={rightBrow} position={[0.205, 0.255, 0.455]} rotation={[0, 0, -0.12]} material={mats.brow} scale={[1.55, 0.28, 0.4]}>
          <sphereGeometry args={[0.085, 16, 12]} />
        </mesh>

        {/* Muzzle + glossy nose */}
        <mesh position={[0, -0.15, 0.43]} material={mats.white} scale={[1.2, 0.78, 0.72]}>
          <sphereGeometry args={[0.21, 28, 22]} />
        </mesh>
        <mesh position={[0, -0.085, 0.575]} material={mats.black} scale={[1.25, 0.78, 0.68]}>
          <sphereGeometry args={[0.068, 24, 18]} />
        </mesh>
        <mesh position={[-0.02, -0.05, 0.619]} material={mats.glint} scale={[0.8, 0.4, 0.3]}>
          <sphereGeometry args={[0.017, 10, 8]} />
        </mesh>
        {/* Neutral subtle mouth line */}
        <mesh position={[0, -0.205, 0.562]} material={mats.black} scale={[1.15, 0.18, 0.25]}>
          <sphereGeometry args={[0.055, 12, 10]} />
        </mesh>
        {/* Expressive frown / smile arc */}
        <mesh ref={mouthArc} position={[0, -0.205, 0.568]} material={mats.black} scale={[1, 0, 1]}>
          <torusGeometry args={[0.055, 0.008, 8, 24, Math.PI]} />
        </mesh>
      </group>

      {/* Slow champagne halo behind the panda */}
      <group ref={halo} position={[0, -0.05, -0.55]} rotation={[0, 0, 0]}>
        <mesh material={mats.gold}>
          <torusGeometry args={[0.94, 0.008, 8, 72]} />
        </mesh>
      </group>

      {/* Floating champagne motes — brighter when happy */}
      <group ref={motes}>
        {Array.from({ length: 8 }).map((_, i) => {
          const angle = (i / 8) * Math.PI * 2;
          return (
            <mesh
              key={i}
              position={[Math.cos(angle) * 1.08, -0.25 + (i % 4) * 0.28, Math.sin(angle) * 0.75 - 0.2]}
              material={mats.gold}
              scale={i % 2 === 0 ? 0.017 : 0.011}
            >
              <sphereGeometry args={[1, 8, 8]} />
            </mesh>
          );
        })}
      </group>
    </group>
  );
}

export default function PandaScene(props: PandaSceneProps) {
  return (
    <Canvas
      camera={{ position: [0, 0.78, 4.0], fov: 36 }}
      dpr={[1, 2]}
      gl={{ alpha: true, antialias: true, powerPreference: "high-performance" }}
      onCreated={({ camera }) => camera.lookAt(0, 0.24, 0)}
      style={{ width: "100%", height: "100%", background: "transparent" }}
    >
      <ambientLight intensity={0.36} color="#c5bfd4" />
      <directionalLight position={[-2.4, 3.4, 3.6]} intensity={1.85} color="#fff0d8" />
      <directionalLight position={[2.6, 1.4, -2.0]} intensity={0.95} color="#9b8bff" />
      <pointLight position={[0, 0.1, 2.6]} intensity={0.45} color="#e8c99b" distance={6} />
      <PandaModel {...props} />
    </Canvas>
  );
}
