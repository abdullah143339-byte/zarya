"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { EyeOff, Lock, ShieldCheck, Sparkles } from "lucide-react";

export type PandaStatus = "idle" | "checking" | "wrong" | "success";

interface PandaGuardianProps {
  /** True the instant the user reveals the password — panda averts its gaze. */
  showPassword: boolean;
  status: PandaStatus;
}

const ZARYA_EASE = [0.22, 1, 0.36, 1] as const;

/**
 * A photorealistic panda perched above the sign-in card.
 * Watches the cursor while the user signs in; politely looks to the side
 * the moment the password visibility eye is pressed.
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
      setGaze({ x: nx * 7, y: ny * 5 });
    };
    window.addEventListener("mousemove", onMove, { passive: true });
    return () => window.removeEventListener("mousemove", onMove);
  }, [reduced, showPassword]);

  const away = showPassword;
  const wrong = status === "wrong";
  const checking = status === "checking";
  const success = status === "success";

  const tone = away
    ? { ring: "rgba(232, 201, 155, 0.55)", glow: "rgba(212, 175, 122, 0.28)" }
    : wrong
    ? { ring: "rgba(248, 113, 113, 0.45)", glow: "rgba(239, 68, 68, 0.2)" }
    : success
    ? { ring: "rgba(110, 231, 183, 0.55)", glow: "rgba(52, 211, 153, 0.24)" }
    : { ring: "rgba(212, 175, 122, 0.4)", glow: "rgba(167, 139, 250, 0.2)" };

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
      <div className="relative h-[142px] w-[142px]">
        {/* Ambient aura */}
        <motion.div
          className="absolute -inset-6 rounded-full blur-2xl"
          animate={{ opacity: checking || success ? 0.95 : 0.62, scale: checking ? [1, 1.12, 1] : 1 }}
          transition={{ duration: checking ? 1.8 : 0.6, repeat: checking ? Infinity : 0, ease: "easeInOut" }}
          style={{ background: `radial-gradient(circle, ${tone.glow} 0%, transparent 68%)` }}
        />

        {/* Slow-turning champagne hairline orbit */}
        <div
          className="zarya-guardian-orbit absolute -inset-[7px] rounded-full"
          style={{
            background: `conic-gradient(from 0deg, transparent 0deg, ${tone.ring} 60deg, transparent 150deg, rgba(167,139,250,0.28) 240deg, transparent 320deg)`,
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
              initial={{ opacity: 0.75, scale: 0.95 }}
              animate={{ opacity: 0, scale: 1.35 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.75, ease: ZARYA_EASE }}
            />
          )}
        </AnimatePresence>

        {/* Medallion — the panda's head + shoulders, seated on the card's crown */}
        <motion.div
          className="relative h-full w-full overflow-hidden rounded-full border shadow-[0_22px_50px_rgba(0,0,0,0.7),inset_0_1px_0_rgba(255,255,255,0.18)]"
          style={{ borderColor: tone.ring, background: "#0C0E13" }}
          animate={
            reduced
              ? undefined
              : away
              ? { x: 13, y: -2, rotate: -6, scale: 1.03 }
              : wrong
              ? { x: -4, rotate: 3, scale: 1.01 }
              : checking
              ? { x: gaze.x * 0.35, y: [0, -3, 0], rotate: 0, scale: 1 }
              : success
              ? { x: 0, y: [0, -4, 0], rotate: 0, scale: 1.03 }
              : { x: gaze.x, y: gaze.y, rotate: 0, scale: 1 }
          }
          transition={
            away
              ? { duration: 0.65, ease: ZARYA_EASE }
              : wrong
              ? { duration: 0.45, ease: ZARYA_EASE }
              : { type: "spring", stiffness: 140, damping: 20, mass: 0.7 }
          }
        >
          <AnimatePresence mode="sync" initial={false}>
            {away ? (
              <motion.img
                key="aside"
                src="/images/panda-aside.jpg"
                alt=""
                className="absolute inset-0 h-full w-full object-cover"
                style={{
                  objectPosition: "36% 26%",
                  filter: "brightness(0.88) contrast(1.08) saturate(0.78)",
                }}
                initial={{ opacity: 0, scale: 1.12, filter: "blur(7px) brightness(0.88) contrast(1.08) saturate(0.78)" }}
                animate={{ opacity: 1, scale: 1.04, filter: "blur(0px) brightness(0.88) contrast(1.08) saturate(0.78)" }}
                exit={{ opacity: 0, scale: 1.08, filter: "blur(6px) brightness(0.88) contrast(1.08) saturate(0.78)" }}
                transition={{ duration: 0.55, ease: ZARYA_EASE }}
                draggable={false}
              />
            ) : (
              <motion.img
                key="watch"
                src="/images/panda-watch.jpg"
                alt=""
                className="absolute inset-0 h-full w-full object-cover"
                style={{
                  objectPosition: "50% 34%",
                  filter: "brightness(0.9) contrast(1.1) saturate(0.82)",
                }}
                initial={{ opacity: 0, scale: 1.08, filter: "blur(6px) brightness(0.9) contrast(1.1) saturate(0.82)" }}
                animate={{ opacity: 1, scale: 1.05, filter: "blur(0px) brightness(0.9) contrast(1.1) saturate(0.82)" }}
                exit={{ opacity: 0, scale: 1.12, filter: "blur(6px) brightness(0.9) contrast(1.1) saturate(0.82)" }}
                transition={{ duration: 0.55, ease: ZARYA_EASE }}
                draggable={false}
              />
            )}
          </AnimatePresence>

          {/* Cinematic vignette blending the portrait into the obsidian card */}
          <div
            className="absolute inset-0"
            style={{
              background:
                "radial-gradient(circle at 50% 32%, transparent 42%, rgba(8, 10, 14, 0.65) 100%), linear-gradient(to top, rgba(23, 27, 34, 0.96) 0%, rgba(23, 27, 34, 0.3) 22%, transparent 48%)",
            }}
          />
          <div className="pointer-events-none absolute inset-0 rounded-full shadow-[inset_0_1px_1px_rgba(255,255,255,0.22),inset_0_-14px_24px_rgba(0,0,0,0.35)]" />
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
