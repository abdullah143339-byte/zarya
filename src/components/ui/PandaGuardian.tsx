"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { EyeOff, Frown, Lock, Smile, Sparkles } from "lucide-react";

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
      className="mx-auto h-[165px] w-[165px] rounded-full object-cover"
      style={{ objectPosition: "50% 34%", filter: "brightness(0.9) contrast(1.06)" }}
      draggable={false}
    />
  ),
});

/**
 * Larger 3D panda perched on the top edge of the sign-in card, paws draped
 * over it and eyes looking down at the form. Angry + sad on failure,
 * delighted on success, looks away when the password is revealed.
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
    ? { ring: "rgba(232, 201, 155, 0.55)", glow: "rgba(212, 175, 122, 0.3)" }
    : wrong
    ? { ring: "rgba(248, 113, 113, 0.5)", glow: "rgba(239, 68, 68, 0.24)" }
    : success
    ? { ring: "rgba(110, 231, 183, 0.62)", glow: "rgba(52, 211, 153, 0.3)" }
    : { ring: "rgba(212, 175, 122, 0.42)", glow: "rgba(167, 139, 250, 0.2)" };

  const caption = away
    ? { icon: EyeOff, text: "Looking away · privacy on" }
    : wrong
    ? { icon: Frown, text: "Hmm… not happy with that" }
    : success
    ? { icon: Smile, text: "Access granted · so happy!" }
    : checking
    ? { icon: Sparkles, text: "Checking your credentials" }
    : { icon: Lock, text: "Watching over your sign-in" };

  return (
    <div
      className="pointer-events-none absolute left-1/2 z-30 flex -translate-x-1/2 flex-col items-center"
      style={{ top: "-186px", width: "248px" }}
      aria-hidden
    >
      {/* Ambient aura behind the perched panda */}
      <motion.div
        className="absolute left-1/2 top-[18px] h-[176px] w-[176px] -translate-x-1/2 rounded-full blur-2xl"
        animate={{ opacity: checking || success ? 0.95 : 0.62, scale: checking ? [1, 1.14, 1] : 1 }}
        transition={{ duration: checking ? 1.8 : 0.6, repeat: checking ? Infinity : 0, ease: "easeInOut" }}
        style={{ background: `radial-gradient(circle, ${tone.glow} 0%, transparent 70%)` }}
      />

      {/* Fine champagne hairline orbit — counter-rotating outer filigree */}
      <div
        className="zarya-guardian-orbit-rev absolute left-1/2 top-[2px] h-[212px] w-[212px] -translate-x-1/2 rounded-full opacity-45"
        style={{
          background: `repeating-conic-gradient(from 0deg, ${tone.ring} 0deg 1.2deg, transparent 1.2deg 18deg)`,
          WebkitMask: "radial-gradient(farthest-side, transparent calc(100% - 1px), #000 calc(100% - 0.4px))",
          mask: "radial-gradient(farthest-side, transparent calc(100% - 1px), #000 calc(100% - 0.4px))",
        }}
      />
      <div
        className="zarya-guardian-orbit absolute left-1/2 top-[12px] h-[192px] w-[192px] -translate-x-1/2 rounded-full opacity-80"
        style={{
          background: `conic-gradient(from 0deg, transparent 0deg, ${tone.ring} 55deg, transparent 155deg, rgba(167,139,250,0.28) 240deg, transparent 320deg)`,
          WebkitMask: "radial-gradient(farthest-side, transparent calc(100% - 1.4px), #000 calc(100% - 1px))",
          mask: "radial-gradient(farthest-side, transparent calc(100% - 1.4px), #000 calc(100% - 1px))",
        }}
      />

      {/* Tiny orbiting diamond sparkles for depth */}
      <div className="zarya-guardian-orbit-rev absolute left-1/2 top-[2px] h-[212px] w-[212px] -translate-x-1/2 rounded-full">
        {[0, 90, 180, 270].map((deg, i) => (
          <span
            key={deg}
            className="absolute left-1/2 top-0 h-0 w-0"
            style={{ transformOrigin: "0 106px", rotate: `${deg}deg` }}
          >
            <span
              className="zarya-guardian-star absolute -left-[2.5px] -top-[2.5px] block h-[5px] w-[5px] rounded-[1px] bg-[#E8C99B] shadow-[0_0_10px_2px_rgba(232,201,155,0.75)]"
              style={{ animationDelay: `${i * 0.7}s` }}
            />
          </span>
        ))}
      </div>

      {/* Ripple on every gaze turn */}
      <AnimatePresence>
        {turnKey > 1 && (
          <motion.div
            key={turnKey}
            className="absolute left-1/2 top-[12px] h-[192px] w-[192px] -translate-x-1/2 rounded-full border"
            style={{ borderColor: tone.ring }}
            initial={{ opacity: 0.75, scale: 0.94 }}
            animate={{ opacity: 0, scale: 1.3 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.8, ease: ZARYA_EASE }}
          />
        )}
      </AnimatePresence>

      {/* 4D depth stage: pointer-responsive perspective tilt + 3D panda */}
      <div style={{ perspective: 900 }}>
        <motion.div
          className="relative h-[218px] w-[248px]"
          animate={{
            x: away ? 10 : wrong ? -2 : 0,
            rotate: away ? -2.5 : wrong ? 1 : 0,
            rotateX: reduced ? 0 : -gaze.y * 4,
            rotateY: reduced ? 0 : gaze.x * 5,
          }}
          transition={{ duration: 0.65, ease: ZARYA_EASE }}
          style={{ transformStyle: "preserve-3d" }}
        >
          <PandaScene
            gaze={gaze}
            showPassword={showPassword}
            status={status}
            reduced={!!reduced}
          />
        </motion.div>
      </div>

      {/* Luxury status plaque floating just below the paws */}
      <div className="zarya-sheen relative -mt-2 overflow-hidden rounded-full border border-[#E8C99B]/30 bg-[#12151C]/95 px-3.5 py-1.5 shadow-[0_10px_28px_rgba(0,0,0,0.55),inset_0_1px_0_rgba(232,201,155,0.18)] backdrop-blur-xl">
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={caption.text}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.22, ease: ZARYA_EASE }}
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
