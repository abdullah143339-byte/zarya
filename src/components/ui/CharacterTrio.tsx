"use client";

import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";

/**
 * Three minimal geometric cartoon characters inspired by the reference login
 * screen: purple (tall, behind), orange (front-left, larger), yellow
 * (front-right, medium). Custom SVG + lightweight CSS transform animations.
 */
function PurpleCharacter() {
  return (
    <svg viewBox="0 0 96 156" className="h-full w-full" aria-hidden>
      <defs>
        <linearGradient id="zarya-purple-body" x1="0" y1="0" x2="0.9" y2="1">
          <stop offset="0%" stopColor="#B79CFA" />
          <stop offset="45%" stopColor="#8B5CF6" />
          <stop offset="100%" stopColor="#5B21B6" />
        </linearGradient>
        <linearGradient id="zarya-purple-sheen" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.38" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
      </defs>
      <ellipse cx="48" cy="150" rx="32" ry="5" fill="#05090F" opacity="0.35" />
      <rect x="10" y="4" width="76" height="140" rx="38" fill="url(#zarya-purple-body)" />
      <rect x="20" y="14" width="18" height="96" rx="9" fill="url(#zarya-purple-sheen)" />
      <g className="zarya-char-blink-a" style={{ transformBox: "fill-box", transformOrigin: "center" }}>
        <ellipse cx="36" cy="66" rx="4.6" ry="6.2" fill="#1E1238" />
        <ellipse cx="60" cy="66" rx="4.6" ry="6.2" fill="#1E1238" />
        <circle cx="34.6" cy="63.7" r="1.5" fill="#FFFFFF" />
        <circle cx="58.6" cy="63.7" r="1.5" fill="#FFFFFF" />
      </g>
      <path d="M40 84 Q48 91 56 84" fill="none" stroke="#2B1854" strokeWidth="2.8" strokeLinecap="round" />
    </svg>
  );
}

function OrangeCharacter() {
  return (
    <svg viewBox="0 0 112 146" className="h-full w-full" aria-hidden>
      <defs>
        <linearGradient id="zarya-orange-body" x1="0.1" y1="0" x2="0.9" y2="1">
          <stop offset="0%" stopColor="#FDBA74" />
          <stop offset="48%" stopColor="#FB923C" />
          <stop offset="100%" stopColor="#C2410C" />
        </linearGradient>
        <linearGradient id="zarya-orange-sheen" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.4" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
      </defs>
      <ellipse cx="56" cy="140" rx="40" ry="5" fill="#05090F" opacity="0.38" />
      <rect x="6" y="4" width="100" height="132" rx="34" fill="url(#zarya-orange-body)" />
      <rect x="18" y="16" width="22" height="84" rx="11" fill="url(#zarya-orange-sheen)" />
      <g className="zarya-char-blink-b" style={{ transformBox: "fill-box", transformOrigin: "center" }}>
        <ellipse cx="42" cy="68" rx="5" ry="6.6" fill="#431407" />
        <ellipse cx="70" cy="68" rx="5" ry="6.6" fill="#431407" />
        <circle cx="40.5" cy="65.5" r="1.6" fill="#FFFFFF" />
        <circle cx="68.5" cy="65.5" r="1.6" fill="#FFFFFF" />
      </g>
      <path d="M46 86 Q56 95 66 86" fill="none" stroke="#7C2D12" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

function YellowCharacter() {
  return (
    <svg viewBox="0 0 88 122" className="h-full w-full" aria-hidden>
      <defs>
        <linearGradient id="zarya-yellow-body" x1="0.1" y1="0" x2="0.9" y2="1">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="48%" stopColor="#FACC15" />
          <stop offset="100%" stopColor="#CA8A04" />
        </linearGradient>
        <linearGradient id="zarya-yellow-sheen" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
      </defs>
      <ellipse cx="44" cy="117" rx="30" ry="4.5" fill="#05090F" opacity="0.35" />
      <rect x="6" y="4" width="76" height="110" rx="30" fill="url(#zarya-yellow-body)" />
      <rect x="16" y="14" width="17" height="68" rx="8.5" fill="url(#zarya-yellow-sheen)" />
      <g className="zarya-char-blink-c" style={{ transformBox: "fill-box", transformOrigin: "center" }}>
        <ellipse cx="34" cy="56" rx="4.3" ry="5.8" fill="#422006" />
        <ellipse cx="54" cy="56" rx="4.3" ry="5.8" fill="#422006" />
        <circle cx="32.7" cy="53.9" r="1.4" fill="#FFFFFF" />
        <circle cx="52.7" cy="53.9" r="1.4" fill="#FFFFFF" />
      </g>
      <path d="M38 72 Q44 78 50 72" fill="none" stroke="#713F12" strokeWidth="2.6" strokeLinecap="round" />
    </svg>
  );
}

const CHARACTERS = [
  { id: "purple", left: 74, bottom: 14, width: 76, height: 145, float: "zarya-char-float-a", z: 10, Component: PurpleCharacter },
  { id: "orange", left: 0, bottom: 0, width: 96, height: 132, float: "zarya-char-float-b", z: 30, Component: OrangeCharacter },
  { id: "yellow", left: 132, bottom: 0, width: 76, height: 112, float: "zarya-char-float-c", z: 20, Component: YellowCharacter },
];

export default function CharacterTrio() {
  const reduced = useReducedMotion();
  const container = useRef<HTMLDivElement>(null);
  const [proximity, setProximity] = useState<Record<string, { x: number; y: number; r: number }>>({});

  useEffect(() => {
    if (reduced) return;
    const onMove = (event: MouseEvent) => {
      const box = container.current?.getBoundingClientRect();
      if (!box) return;
      const scale = box.width / 208;
      const next: Record<string, { x: number; y: number; r: number }> = {};
      for (const c of CHARACTERS) {
        const cx = box.left + (c.left + c.width / 2) * scale;
        const cy = box.bottom - (c.bottom + c.height / 2) * scale;
        const dx = event.clientX - cx;
        const dy = event.clientY - cy;
        const dist = Math.hypot(dx, dy);
        const influence = Math.max(0, 1 - dist / 280);
        const eased = influence * influence;
        next[c.id] = {
          x: eased * Math.sign(dx || 1) * -10,
          y: eased * Math.sign(dy || 1) * -8,
          r: eased * Math.sign(dx || 1) * -3.5,
        };
      }
      setProximity(next);
    };
    const onLeave = () => setProximity({});
    window.addEventListener("mousemove", onMove, { passive: true });
    window.addEventListener("mouseleave", onLeave);
    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseleave", onLeave);
    };
  }, [reduced]);

  return (
    <div
      ref={container}
      className="relative h-[160px] w-[160px] sm:h-[190px] sm:w-[190px] lg:h-[200px] lg:w-[208px]"
      aria-hidden
    >
      {CHARACTERS.map((c) => {
        const p = proximity[c.id];
        return (
          <div
            key={c.id}
            className="absolute"
            style={{
              left: `${(c.left / 208) * 100}%`,
              bottom: `${(c.bottom / 200) * 100}%`,
              width: `${(c.width / 208) * 100}%`,
              height: `${(c.height / 200) * 100}%`,
              zIndex: c.z,
              transform: reduced || !p ? undefined : `translate3d(${p.x}px, ${p.y}px, 0) rotate(${p.r}deg)`,
              transition: "transform 400ms cubic-bezier(0.22, 1, 0.36, 1)",
            }}
          >
            <div className={reduced ? "h-full w-full" : `${c.float} h-full w-full`}>
              <c.Component />
            </div>
          </div>
        );
      })}
    </div>
  );
}
