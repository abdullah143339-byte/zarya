"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { EyeOff, Lock, ShieldCheck, Sparkles } from "lucide-react";

export type PandaStatus = "idle" | "checking" | "wrong" | "success";

interface PandaGuardianProps {
  /** True the instant the user reveals the password — panda turns its 3D head aside. */
  showPassword: boolean;
  status: PandaStatus;
}

const ZARYA_EASE = [0.22, 1, 0.36, 1] as const;

const PandaScene = dynamic(() => import("./PandaScene"), {
  ssr: false,
  loading: () => (
    <img
      src="/images/panda-watch.jpg"
      alt=""
      className="h-full w-full object-cover"
      style={{ objectPosition: "50% 34%", filter: "brightness(0.88) contrast(1.08)" }}
      draggable={false}
    />
  ),
});

/**
 * A fully animated, real-time 3D panda perched above the sign-in card.
 * Head + pupils track the cursor while signing in; the moment the eye toggle
 * is pressed, the panda turns its head and gaze to the side.
 */
export default function PandaGuardian({ showPassword, status }: PandaGuardianProps) {
  const reduced = useReducedMotion();
  const [gaze, setGaze] = useState({ x: 0, y: 0 });
  const [turnKey, setTurnKey] = useState(0);

  useEffect(() => {
    setTurnKey((k) => k + 1);
  }, [showPassword]);

  useEffect(() => {
    if (reduced || showPassword) {
      setGaze({ x: 0, y: 0 });
      return;
    }
    const onMove = (event: MouseEvent) => {
      const cx = window.innerWidth / 2;
      const cy = window.innerHeight / 2;
      const nx = Math.max(-1, Math.min(1, (event.clientX - cx) / Math.max(cx, 1)));
      const ny = Math.max(-1, Math.min(1, (event.clientY - cy) / Math.max(cy, 1)));
      setGaze({ x: nx, y: ny });
    };
    window.addEventListener("mousemove", onMove, { passive: true });
    return () => window.removeEventListener("mousemove", onMove);
  }, [reduced, showPassword]);

  const away = showPassword;
  const wrong = status === "wrong";
  const checking = status === "checking";
  const success = status === "success";

  const tone = away
    ? { ring: "rgba(232, 201, 155, 0.6)", glow: "rgba(212, 175, 122, 0.3)" }
    : wrong
    ? { ring: "rgba(248, 113, 113, 0.48)", glow: "rgba(239, 68, 68, 0.2)" }
    : success
    ? { ring: "rgba(110, 231, 183, 0.58)", glow: "rgba(52, 211, 153, 0.25)" }
    : { ring: "rgba(212, 175, 122, 0.44)", glow: "rgba(167, 139, 250, 0.22)" };

  const caption = away
    ? { icon: EyeOff, text: "Looking away · privacy on" }
    : wrong
    ? { icon: Lock, text: "Hmm… let's try again" }
    : success
    ? { icon: ShieldCheck, text: "Access granted" }
    : checking
    ? { icon: Sparkles, text: "Checking your credentials" }
    : { icon: Lock, text: "Watching over your sign-in" };

  return (
    <div
      className="pointer-events-none relative z-30 -mb-4 flex flex-col items-center"
      aria-hidden
    >
      <div className="relative h-[164px] w-[164px]">
        {/* Ambient luxury aura */}
        <motion.div
          className="absolute -inset-6 rounded-full blur-2xl"
          animate={{ opacity: checking || success ? 0.95 : 0.65, scale: checking ? [1, 1.12, 1] : 1 }}
          transition={{ duration: checking ? 1.8 : 0.6, repeat: checking ? Infinity : 0, ease: "easeInOut" }}
          style={{ background: `radial-gradient(circle, ${tone.glow} 0%, transparent 68%)` }}
        />

        {/* Slow-turning champagne hairline orbit */}
        <div
          className="zarya-guardian-orbit absolute -inset-[7px] rounded-full"
          style={{
            background: `conic-gradient(from 0deg, transparent 0deg, ${tone.ring} 60deg, transparent 150deg, rgba(167,139,250,0.3) 240deg, transparent 320deg)`,
            WebkitMask: "radial-gradient(farthest-side, transparent calc(100% - 1.5px), #000 calc(100% - 1px))",
            mask: "radial-gradient(farthest-side, transparent calc(100% - 1.5px), #000 calc(100% - 1px))",
          }}
        />

        {/* Ripple on every gaze turn */}
        <AnimatePresence>
          {turnKey > 1 && (
            <motion.div
              key={turnKey}
              className="absolute inset-0 rounded-full border"
              style={{ borderColor: tone.ring }}
              initial={{ opacity: 0.8, scale: 0.94 }}
              animate={{ opacity: 0, scale: 1.38 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.8, ease: ZARYA_EASE }}
            />
          )}
        </AnimatePresence>

        {/* 3D panda medallion */}
        <motion.div
          className="relative h-full w-full overflow-hidden rounded-full border shadow-[0_24px_55px_rgba(0,0,0,0.72),inset_0_1px_0_rgba(255,255,255,0.18)]"
          style={{
            borderColor: tone.ring,
            background: "radial-gradient(circle at 50% 32%, #1e2430 0%, #0d1016 72%)",
          }}
          animate={away ? { x: 8, rotate: -3 } : { x: 0, rotate: 0 }}
          transition={{ duration: 0.65, ease: ZARYA_EASE }}
        >
          <PandaScene
            gaze={gaze}
            showPassword={showPassword}
            status={status}
            reduced={!!reduced}
          />
          {/* Cinematic vignette blending the 3D stage into the obsidian card */}
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                "radial-gradient(circle at 50% 35%, transparent 48%, rgba(8, 10, 14, 0.55) 100%), linear-gradient(to top, rgba(23, 27, 34, 0.82) 0%, transparent 30%)",
            }}
          />
        </motion.div>
      </div>

      {/* Luxury status plaque resting on the card crown */}
      <div className="relative mt-[-12px] overflow-hidden rounded-full border border-[#E8C99B]/25 bg-[#12151C]/95 px-3.5 py-1.5 shadow-[0_10px_28px_rgba(0,0,0,0.55)] backdrop-blur-xl">
        <div className="zarya-sheen pointer-events-none absolute inset-0" />
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={caption.text}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.24, ease: ZARYA_EASE }}
            className="relative flex items-center gap-1.5 whitespace-nowrap text-[10px] font-medium uppercase tracking-[0.14em] text-[#E8C99B]/90"
          >
            <caption.icon className="h-3 w-3 text-[#E8C99B]" />
            {caption.text}
          </motion.span>
        </AnimatePresence>
      </div>
    </div>
  );
}
