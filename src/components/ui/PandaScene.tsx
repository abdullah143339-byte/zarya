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

const rand = (seed: number) => {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

/** Procedural high-density fur bump + roughness maps (no external textures). */
function useFurTextures() {
  return useMemo(() => {
    if (typeof document === "undefined") return null;
    const size = 256;
    const bumpCanvas = document.createElement("canvas");
    bumpCanvas.width = bumpCanvas.height = size;
    const ctx = bumpCanvas.getContext("2d");
    if (!ctx) return null;

    const img = ctx.createImageData(size, size);
    for (let i = 0; i < img.data.length; i += 4) {
      const n = 70 + Math.random() * 175;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = n;
      img.data[i + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    // Layered directional fur strokes for a soft, matte coat
    for (let pass = 0; pass < 2; pass++) {
      ctx.globalAlpha = pass === 0 ? 0.18 : 0.28;
      ctx.strokeStyle = pass === 0 ? "#202020" : "#ffffff";
      ctx.lineWidth = pass === 0 ? 1.1 : 0.7;
      for (let i = 0; i < 900; i++) {
        const x = Math.random() * size;
        const y = Math.random() * size;
        const len = 5 + Math.random() * 12;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.quadraticCurveTo(
          x + (Math.random() - 0.5) * 3,
          y + len * 0.5,
          x + (Math.random() - 0.5) * 4,
          y + len
        );
        ctx.stroke();
      }
    }
    const bump = new THREE.CanvasTexture(bumpCanvas);
    bump.wrapS = bump.wrapT = THREE.RepeatWrapping;
    bump.repeat.set(4, 4);
    bump.needsUpdate = true;

    // Radial iris texture: dark espresso iris with fine fibres + limbal ring
    const irisCanvas = document.createElement("canvas");
    irisCanvas.width = irisCanvas.height = 128;
    const ictx = irisCanvas.getContext("2d");
    if (ictx) {
      const g = ictx.createRadialGradient(64, 64, 8, 64, 64, 62);
      g.addColorStop(0, "#0b0706");
      g.addColorStop(0.48, "#2b1a12");
      g.addColorStop(0.82, "#170d09");
      g.addColorStop(1, "#050405");
      ictx.fillStyle = g;
      ictx.fillRect(0, 0, 128, 128);
      ictx.strokeStyle = "rgba(150, 105, 70, 0.28)";
      ictx.lineWidth = 0.8;
      for (let i = 0; i < 120; i++) {
        const a = (i / 120) * Math.PI * 2;
        ictx.beginPath();
        ictx.moveTo(64 + Math.cos(a) * 18, 64 + Math.sin(a) * 18);
        ictx.lineTo(64 + Math.cos(a) * (52 + rand(i) * 8), 64 + Math.sin(a) * (52 + rand(i) * 8));
        ictx.stroke();
      }
    }
    const iris = new THREE.CanvasTexture(irisCanvas);
    iris.needsUpdate = true;
    return { bump, iris };
  }, []);
}

/** Organic, slightly irregular panda eye patch geometry. */
function makePatchGeometry() {
  const geo = new THREE.SphereGeometry(0.195, 28, 22);
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const a = Math.atan2(v.y, v.x);
    const wobble = 1 + Math.sin(a * 3 + 0.7) * 0.08 + Math.cos(a * 5 - 0.4) * 0.045;
    v.x *= wobble;
    v.y *= 1 + Math.sin(a * 2.4 + 1.1) * 0.06;
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  return geo;
}

/** Fine silhouette fur strands — local to head or torso so they follow animation. */
function FurCoat({
  part,
  whiteMat,
  blackMat,
}: {
  part: "head" | "body";
  whiteMat: THREE.Material;
  blackMat: THREE.Material;
}) {
  const whiteRef = useRef<THREE.InstancedMesh>(null);
  const blackRef = useRef<THREE.InstancedMesh>(null);
  const geometry = useMemo(() => new THREE.ConeGeometry(0.0052, 0.04, 4), []);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  useEffect(() => {
    const head = part === "head";
    const rx = head ? 0.56 : 0.54;
    const ry = head ? 0.51 : 0.58;
    const rz = head ? 0.49 : 0.45;
    const up = new THREE.Vector3(0, 1, 0);
    const normal = new THREE.Vector3();
    const q = new THREE.Quaternion();
    let wi = 0;
    let bi = 0;
    for (let i = 0; i < (head ? 220 : 170); i++) {
      const u = rand(i * 3 + 1) * 2 - 1;
      const theta = rand(i * 3 + 2) * Math.PI * 2;
      const s = Math.sqrt(Math.max(0, 1 - u * u));
      const nx = s * Math.cos(theta);
      const ny = u;
      const nz = s * Math.sin(theta);
      const px = nx * rx;
      const py = ny * ry;
      const pz = nz * rz;
      // Keep the face clear so the eyes & muzzle stay razor sharp
      if (head && pz > 0.2 && Math.abs(px) < 0.38 && py > -0.28 && py < 0.36) continue;
      // Back of the head / shoulders are dark; face & chest ivory
      const isWhite = head
        ? !(py > 0.26 && Math.abs(px) > 0.24) && !(pz < -0.16)
        : pz > 0.18 && Math.abs(px) < 0.32 && py > -0.28;
      const mesh = isWhite ? whiteRef.current : blackRef.current;
      const idx = isWhite ? wi++ : bi++;
      if (!mesh || idx >= mesh.count) continue;
      normal.set(nx / rx, ny / ry, nz / rz).normalize();
      q.setFromUnitVectors(up, normal);
      dummy.position.set(px, py, pz);
      dummy.quaternion.copy(q);
      const scale = 0.68 + rand(i * 7 + 3) * 0.72;
      dummy.scale.set(scale, scale, scale);
      dummy.updateMatrix();
      mesh.setMatrixAt(idx, dummy.matrix);
    }
    if (whiteRef.current) {
      whiteRef.current.count = wi;
      whiteRef.current.instanceMatrix.needsUpdate = true;
    }
    if (blackRef.current) {
      blackRef.current.count = bi;
      blackRef.current.instanceMatrix.needsUpdate = true;
    }
  }, [dummy, part]);

  useEffect(() => () => geometry.dispose(), [geometry]);

  return (
    <>
      <instancedMesh ref={whiteRef} args={[geometry, whiteMat, 220]} frustumCulled={false} />
      <instancedMesh ref={blackRef} args={[geometry, blackMat, 200]} frustumCulled={false} />
    </>
  );
}

function PandaModel({ gaze, showPassword, status, reduced }: PandaSceneProps) {
  const root = useRef<THREE.Group>(null);
  const torso = useRef<THREE.Group>(null);
  const head = useRef<THREE.Group>(null);
  const leftEye = useRef<THREE.Group>(null);
  const rightEye = useRef<THREE.Group>(null);
  const leftLid = useRef<THREE.Mesh>(null);
  const rightLid = useRef<THREE.Mesh>(null);
  const leftBrow = useRef<THREE.Mesh>(null);
  const rightBrow = useRef<THREE.Mesh>(null);
  const mouthArc = useRef<THREE.Mesh>(null);
  const leftEar = useRef<THREE.Group>(null);
  const rightEar = useRef<THREE.Group>(null);
  const halo = useRef<THREE.Group>(null);
  const motesNear = useRef<THREE.Group>(null);
  const motesFar = useRef<THREE.Group>(null);
  const rimLight = useRef<THREE.PointLight>(null);

  const clock = useRef(0);
  const blinkAt = useRef(2.5);
  const blinkPhase = useRef(-1);
  const reactionAt = useRef<{ kind: PandaStatus; t: number } | null>(null);
  const prevStatus = useRef<PandaStatus>("idle");
  const mouthHappy = useRef(0);

  const tex = useFurTextures();
  const patchGeo = useMemo(() => makePatchGeometry(), []);

  const mats = useMemo(() => {
    const white = new THREE.MeshStandardMaterial({
      color: "#fbf8f2",
      roughness: 0.9,
      metalness: 0,
      bumpMap: tex?.bump,
      bumpScale: 0.028,
      envMapIntensity: 0.3,
    });
    const black = new THREE.MeshStandardMaterial({
      color: "#0c0d11",
      roughness: 0.88,
      metalness: 0,
      bumpMap: tex?.bump,
      bumpScale: 0.024,
      envMapIntensity: 0.45,
    });
    const sclera = new THREE.MeshStandardMaterial({
      color: "#f8f5ef",
      roughness: 0.12,
      metalness: 0,
    });
    const iris = new THREE.MeshStandardMaterial({
      color: "#ffffff",
      map: tex?.iris,
      roughness: 0.12,
      metalness: 0.05,
    });
    const nose = new THREE.MeshStandardMaterial({
      color: "#0a090c",
      roughness: 0.16,
      metalness: 0.04,
    });
    const brow = new THREE.MeshStandardMaterial({
      color: "#1d1f27",
      roughness: 0.84,
      bumpMap: tex?.bump,
      bumpScale: 0.014,
    });
    const glint = new THREE.MeshBasicMaterial({ color: "#fffdf7" });
    const gold = new THREE.MeshStandardMaterial({
      color: "#e8c99b",
      emissive: "#c89b63",
      emissiveIntensity: 0.65,
      roughness: 0.22,
      metalness: 0.88,
    });
    return { white, black, sclera, iris, nose, brow, glint, gold };
  }, [tex]);

  useEffect(() => {
    return () => {
      Object.values(mats).forEach((m) => m.dispose());
      tex?.bump.dispose();
      tex?.iris.dispose();
      patchGeo.dispose();
    };
  }, [mats, tex, patchGeo]);

  useEffect(() => {
    if (status !== prevStatus.current && (status === "wrong" || status === "success")) {
      reactionAt.current = { kind: status, t: clock.current };
    }
    prevStatus.current = status;
  }, [status]);

  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    if (!reduced) clock.current += delta;
    const t = clock.current;

    const away = showPassword;
    const upset = status === "wrong";
    const happy = status === "success";
    const checking = status === "checking";
    const reaction = reactionAt.current;
    const elapsed = reaction ? t - reaction.t : 99;

    // 4th dimension: subtle camera parallax reacting to the pointer
    const cam = state.camera;
    const camX = reduced ? 0 : gaze.x * 0.16;
    const camY = reduced ? 0.78 : 0.78 - gaze.y * 0.1;
    cam.position.x = THREE.MathUtils.damp(cam.position.x, camX, 3, delta);
    cam.position.y = THREE.MathUtils.damp(cam.position.y, camY, 3, delta);
    cam.lookAt(0, 0.24, 0);

    if (rimLight.current) {
      rimLight.current.color.set(
        upset ? "#ff8a8a" : happy ? "#8ff0c4" : away ? "#ffdba8" : "#e8c99b"
      );
      rimLight.current.intensity = (happy ? 0.95 : 0.55) + Math.sin(t * 1.4) * 0.06;
    }

    if (torso.current) {
      torso.current.scale.y = 1 + Math.sin(t * 1.7) * 0.015;
      torso.current.position.y = -0.3 + (upset ? -0.055 : happy ? 0.025 : 0) + Math.sin(t * 1.7) * 0.008;
    }
    if (root.current && !reduced) root.current.position.y = Math.sin(t * 1.7) * 0.012;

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

    const targetYaw = reduced ? (away ? -0.62 : 0) : away ? -0.78 : gaze.x * 0.32 + shake;
    const targetPitch = reduced
      ? 0.26
      : away
      ? 0.08
      : (upset ? 0.36 : happy ? -0.08 : checking ? 0.34 : 0.26) + nod + gaze.y * 0.1;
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
      head.current.position.x = THREE.MathUtils.damp(head.current.position.x, away ? -0.06 : gaze.x * 0.03, 5, delta);
    }

    const eyeX = away ? -0.028 : gaze.x * 0.024;
    const eyeY = away ? 0.004 : upset ? -0.012 : happy ? 0.006 : -0.015 - gaze.y * 0.008;

    if (!reduced) {
      if (t > blinkAt.current && blinkPhase.current < 0) {
        blinkPhase.current = 0;
        blinkAt.current = t + 2.6 + Math.random() * 2.8;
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
    const emotionOpen = upset ? 0.82 : happy ? 0.94 : 1;

    for (const eye of [leftEye.current, rightEye.current]) {
      if (!eye) continue;
      eye.position.x = THREE.MathUtils.damp(eye.position.x, eyeX, 8, delta);
      eye.position.y = THREE.MathUtils.damp(eye.position.y, eyeY, 8, delta);
      eye.scale.y = THREE.MathUtils.damp(eye.scale.y, blink * emotionOpen, 24, delta);
    }
    // Eyelids close from above during a blink
    const lidDrop = (1 - blink) * 0.075;
    if (leftLid.current) leftLid.current.position.y = THREE.MathUtils.damp(leftLid.current.position.y, 0.158 - lidDrop, 22, delta);
    if (rightLid.current) rightLid.current.position.y = THREE.MathUtils.damp(rightLid.current.position.y, 0.158 - lidDrop, 22, delta);

    const lbZ = upset ? -0.42 : happy ? 0.22 : 0.12;
    const rbZ = upset ? -0.34 : happy ? -0.22 : -0.12;
    const browY = happy ? 0.272 : upset ? 0.228 : 0.252;
    if (leftBrow.current) {
      leftBrow.current.rotation.z = THREE.MathUtils.damp(leftBrow.current.rotation.z, lbZ, 7, delta);
      leftBrow.current.position.y = THREE.MathUtils.damp(leftBrow.current.position.y, browY, 7, delta);
    }
    if (rightBrow.current) {
      rightBrow.current.rotation.z = THREE.MathUtils.damp(rightBrow.current.rotation.z, rbZ, 7, delta);
      rightBrow.current.position.y = THREE.MathUtils.damp(rightBrow.current.position.y, browY, 7, delta);
    }

    if (mouthArc.current) {
      mouthHappy.current = THREE.MathUtils.damp(mouthHappy.current, happy ? 1 : 0, 6, delta);
      const strength = upset ? 1 : happy ? 0.95 : 0;
      mouthArc.current.rotation.z = mouthHappy.current * Math.PI;
      mouthArc.current.scale.y = THREE.MathUtils.damp(mouthArc.current.scale.y, strength, 8, delta);
    }

    const twitch = !reduced && Math.sin(t * 0.7) > 0.985 ? Math.sin(t * 22) * 0.12 : 0;
    const earDroop = upset ? -0.22 : happy ? 0.14 : 0;
    if (leftEar.current) leftEar.current.rotation.z = 0.2 + earDroop + twitch;
    if (rightEar.current) rightEar.current.rotation.z = -0.2 - earDroop - twitch * 0.6;

    if (halo.current && !reduced) halo.current.rotation.z += delta * (happy ? 0.55 : 0.2);
    if (motesNear.current && !reduced) {
      motesNear.current.rotation.y += delta * (happy ? 0.8 : 0.32);
      motesNear.current.position.x = gaze.x * -0.06;
    }
    if (motesFar.current && !reduced) {
      motesFar.current.rotation.y -= delta * 0.16;
      motesFar.current.position.x = gaze.x * 0.05;
    }
  });

  return (
    <>
      <pointLight ref={rimLight} position={[0, 0.1, 2.6]} intensity={0.55} color="#e8c99b" distance={6} />
      <group ref={root} scale={1.26}>
      {/* Seated body */}
      <group ref={torso} position={[0, -0.3, 0]}>
        <mesh material={mats.black} scale={[0.98, 1.06, 0.82]}>
          <sphereGeometry args={[0.55, 32, 24]} />
        </mesh>
        <mesh position={[0, 0.1, 0.26]} material={mats.white} scale={[0.8, 0.88, 0.62]}>
          <sphereGeometry args={[0.42, 24, 18]} />
        </mesh>
        <mesh position={[-0.36, 0.28, 0.1]} material={mats.black} scale={[0.92, 1, 0.86]}>
          <sphereGeometry args={[0.23, 20, 16]} />
        </mesh>
        <mesh position={[0.36, 0.28, 0.1]} material={mats.black} scale={[0.92, 1, 0.86]}>
          <sphereGeometry args={[0.23, 20, 16]} />
        </mesh>
        {/* Arms reaching down over the top edge of the login card */}
        <mesh position={[-0.44, -0.06, 0.32]} rotation={[0.34, 0, -0.26]} material={mats.black} scale={[0.82, 1.55, 0.82]}>
          <sphereGeometry args={[0.19, 20, 16]} />
        </mesh>
        <mesh position={[0.44, -0.06, 0.32]} rotation={[0.34, 0, 0.26]} material={mats.black} scale={[0.82, 1.55, 0.82]}>
          <sphereGeometry args={[0.19, 20, 16]} />
        </mesh>
        {/* Paws draped forward onto the card */}
        <mesh position={[-0.29, -0.44, 0.62]} rotation={[0.22, 0, 0]} material={mats.black} scale={[1.18, 0.58, 1.32]}>
          <sphereGeometry args={[0.17, 20, 16]} />
        </mesh>
        <mesh position={[0.29, -0.44, 0.62]} rotation={[0.22, 0, 0]} material={mats.black} scale={[1.18, 0.58, 1.32]}>
          <sphereGeometry args={[0.17, 20, 16]} />
        </mesh>
        {[-0.29, 0.29].map((px) =>
          [-0.07, 0, 0.07].map((offset) => (
            <mesh key={`${px}-${offset}`} position={[px + offset, -0.5, 0.77]} material={mats.black} scale={[0.9, 0.55, 1.1]}>
              <sphereGeometry args={[0.036, 12, 10]} />
            </mesh>
          ))
        )}
        <FurCoat part="body" whiteMat={mats.white} blackMat={mats.black} />
      </group>

      {/* Articulated head — photographic-style fur, eyes & expression rig */}
      <group ref={head} position={[0, 0.44, 0.14]} rotation={[0.26, 0, 0]}>
        <mesh material={mats.white} scale={[1.12, 1.02, 0.98]}>
          <sphereGeometry args={[0.5, 36, 28]} />
        </mesh>
        <mesh position={[-0.31, -0.13, 0.22]} material={mats.white} scale={[1, 0.88, 0.78]}>
          <sphereGeometry args={[0.25, 18, 14]} />
        </mesh>
        <mesh position={[0.31, -0.13, 0.22]} material={mats.white} scale={[1, 0.88, 0.78]}>
          <sphereGeometry args={[0.25, 18, 14]} />
        </mesh>

        {/* Rounded black ears with inner velvet shading */}
        <group ref={leftEar} position={[-0.4, 0.44, -0.02]} rotation={[0, 0, 0.2]}>
          <mesh material={mats.black} scale={[1, 1, 0.72]}>
            <sphereGeometry args={[0.165, 20, 16]} />
          </mesh>
          <mesh position={[0, 0, 0.075]} material={mats.brow} scale={[0.68, 0.68, 0.3]}>
            <sphereGeometry args={[0.12, 18, 14]} />
          </mesh>
        </group>
        <group ref={rightEar} position={[0.4, 0.44, -0.02]} rotation={[0, 0, -0.2]}>
          <mesh material={mats.black} scale={[1, 1, 0.72]}>
            <sphereGeometry args={[0.165, 20, 16]} />
          </mesh>
          <mesh position={[0, 0, 0.075]} material={mats.brow} scale={[0.68, 0.68, 0.3]}>
            <sphereGeometry args={[0.12, 18, 14]} />
          </mesh>
        </group>

        {/* Organic slanted eye patches */}
        <mesh position={[-0.21, 0.085, 0.425]} rotation={[0.06, -0.22, 0.34]} material={mats.black} scale={[0.98, 1.28, 0.28]} geometry={patchGeo} />
        <mesh position={[0.21, 0.085, 0.425]} rotation={[0.06, 0.22, -0.34]} material={mats.black} scale={[0.98, 1.28, 0.28]} geometry={patchGeo} />

        {/* Realistic multi-layer eyes: socket rim, sclera, fibrous iris, wet cornea, catchlights */}
        {([-0.215, 0.215] as const).map((ex, i) => (
          <group key={ex} position={[ex, 0.09, 0.515]}>
            <group ref={i === 0 ? leftEye : rightEye}>
              <mesh material={mats.brow} scale={[1.16, 1.08, 0.6]}>
                <sphereGeometry args={[0.1, 18, 14]} />
              </mesh>
              <mesh material={mats.sclera}>
                <sphereGeometry args={[0.095, 20, 16]} />
              </mesh>
              <mesh position={[0, -0.008, 0.045]} material={mats.iris}>
                <sphereGeometry args={[0.068, 20, 16]} />
              </mesh>
              <mesh position={[-0.022, 0.028, 0.114]} material={mats.glint}>
                <sphereGeometry args={[0.024, 14, 10]} />
              </mesh>
              <mesh position={[0.024, -0.022, 0.11]} material={mats.glint} scale={0.6}>
                <sphereGeometry args={[0.014, 12, 8]} />
              </mesh>
            </group>
          </group>
        ))}

        {/* Upper eyelids for almond-shaped, lifelike eyes */}
        <mesh ref={leftLid} position={[-0.215, 0.158, 0.555]} rotation={[0.35, 0, 0.22]} material={mats.black} scale={[1.15, 0.34, 0.55]}>
          <sphereGeometry args={[0.095, 20, 14]} />
        </mesh>
        <mesh ref={rightLid} position={[0.215, 0.158, 0.555]} rotation={[0.35, 0, -0.22]} material={mats.black} scale={[1.15, 0.34, 0.55]}>
          <sphereGeometry args={[0.095, 20, 14]} />
        </mesh>

        {/* Expressive brows hugging the facial contour */}
        <mesh ref={leftBrow} position={[-0.205, 0.252, 0.402]} rotation={[0, 0, 0.12]} material={mats.brow} scale={[1.55, 0.28, 0.4]}>
          <sphereGeometry args={[0.085, 16, 12]} />
        </mesh>
        <mesh ref={rightBrow} position={[0.205, 0.252, 0.402]} rotation={[0, 0, -0.12]} material={mats.brow} scale={[1.55, 0.28, 0.4]}>
          <sphereGeometry args={[0.085, 16, 12]} />
        </mesh>

        {/* Muzzle, sculpted nose & mouth */}
        <mesh position={[0, -0.15, 0.43]} material={mats.white} scale={[1.2, 0.78, 0.72]}>
          <sphereGeometry args={[0.21, 18, 14]} />
        </mesh>
        <mesh position={[-0.028, -0.085, 0.575]} material={mats.nose} scale={[0.85, 0.8, 0.68]}>
          <sphereGeometry args={[0.058, 18, 14]} />
        </mesh>
        <mesh position={[0.028, -0.085, 0.575]} material={mats.nose} scale={[0.85, 0.8, 0.68]}>
          <sphereGeometry args={[0.058, 18, 14]} />
        </mesh>
        <mesh position={[0, -0.065, 0.58]} material={mats.nose} scale={[0.7, 0.62, 0.62]}>
          <sphereGeometry args={[0.055, 18, 14]} />
        </mesh>
        <mesh position={[-0.022, -0.048, 0.619]} material={mats.glint} scale={[0.8, 0.4, 0.3]}>
          <sphereGeometry args={[0.017, 10, 8]} />
        </mesh>
        <mesh position={[0, -0.205, 0.576]} material={mats.black} scale={[1.15, 0.18, 0.25]}>
          <sphereGeometry args={[0.055, 12, 10]} />
        </mesh>
        <mesh ref={mouthArc} position={[0, -0.205, 0.582]} material={mats.black} scale={[1, 0, 1]}>
          <torusGeometry args={[0.055, 0.008, 8, 24, Math.PI]} />
        </mesh>
        <FurCoat part="head" whiteMat={mats.white} blackMat={mats.black} />
      </group>

      {/* Dual-depth champagne halo + floating dust motes for 4D parallax */}
      <group ref={halo} position={[0, -0.05, -0.55]}>
        <mesh material={mats.gold}>
          <torusGeometry args={[0.94, 0.008, 8, 72]} />
        </mesh>
        <mesh rotation={[0, 0, Math.PI / 4]}>
          <torusGeometry args={[1.06, 0.004, 8, 72]} />
          <meshBasicMaterial color="#e8c99b" transparent opacity={0.35} />
        </mesh>
      </group>
      <group ref={motesFar}>
        {Array.from({ length: 7 }).map((_, i) => {
          const a = (i / 7) * Math.PI * 2;
          return (
            <mesh key={i} position={[Math.cos(a) * 1.3, -0.35 + (i % 4) * 0.32, -0.9]} material={mats.gold} scale={0.008}>
              <sphereGeometry args={[1, 8, 8]} />
            </mesh>
          );
        })}
      </group>
      <group ref={motesNear}>
        {Array.from({ length: 8 }).map((_, i) => {
          const a = (i / 8) * Math.PI * 2;
          return (
            <mesh key={i} position={[Math.cos(a) * 1.08, -0.25 + (i % 4) * 0.28, Math.sin(a) * 0.75 + 0.2]} material={mats.gold} scale={i % 2 === 0 ? 0.017 : 0.011}>
              <sphereGeometry args={[1, 8, 8]} />
            </mesh>
          );
        })}
      </group>
      </group>
    </>
  );
}

export default function PandaScene(props: PandaSceneProps) {
  return (
    <Canvas
      camera={{ position: [0, 0.78, 4.0], fov: 36 }}
      dpr={[1, 1.25]}
      gl={{ alpha: true, antialias: true, powerPreference: "high-performance" }}
      onCreated={({ camera }) => camera.lookAt(0, 0.24, 0)}
      style={{ width: "100%", height: "100%", background: "transparent" }}
    >
      <ambientLight intensity={0.72} color="#ded8e6" />
      <directionalLight position={[-2.4, 3.4, 3.6]} intensity={2.1} color="#fff4e2" />
      <directionalLight position={[2.6, 1.4, -2.0]} intensity={0.95} color="#9b8bff" />
      <PandaModel {...props} />
    </Canvas>
  );
}
