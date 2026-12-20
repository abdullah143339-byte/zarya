"use client";

import { AnimatePresence, motion } from "framer-motion";

export type PasswordReactionState = "idle" | "checking" | "wrong" | "success";

interface PasswordReactionProps {
  value: string;
  state: PasswordReactionState;
  /** Show dots instead of the actual characters. */
  masked?: boolean;
}

/**
 * Cinematic password feedback.
 * - wrong: every character drops, tumbles and fades
 * - success: every character flies into the centre and becomes a glowing tick
 */
export default function PasswordReaction({
  value,
  state,
  masked = false,
}: PasswordReactionProps) {
  const chars = Array.from(value).slice(0, 28);
  if (!chars.length) return null;

  const wrong = state === "wrong";
  const success = state === "success";
  const middle = (chars.length - 1) / 2;

  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-x-11 top-[24px] z-10 flex h-11 items-center overflow-visible"
    >
      <div className="flex items-center gap-1 font-mono text-[15px] tracking-[0.12em]">
        {chars.map((char, i) => (
          <motion.span
            key={i}
            className="inline-block text-[#C4B5FD] drop-shadow-[0_0_8px_rgba(167,139,250,0.75)]"
            initial={{ opacity: 0, y: 4 }}
            animate={
              wrong
                ? {
                    y: 58,
                    x: i % 2 === 0 ? -14 : 14,
                    rotate: i % 2 === 0 ? -28 : 28,
                    scale: 0.55,
                    opacity: 0,
                  }
                : success
                ? {
                    x: (middle - i) * 13,
                    y: 0,
                    rotate: 0,
                    scale: 0.18,
                    opacity: 0,
                  }
                : {
                    opacity: 1,
                    y: 0,
                    x: 0,
                    rotate: 0,
                    scale: 1,
                  }
            }
            transition={
              wrong
                ? { delay: i * 0.045, duration: 0.5, ease: [0.4, 0, 1, 1] }
                : success
                ? { delay: i * 0.022, duration: 0.34, ease: [0.22, 1, 0.36, 1] }
                : { duration: 0.22 }
            }
          >
            {masked ? "•" : char}
          </motion.span>
        ))}
      </div>

      <AnimatePresence>
        {success && (
          <motion.div
            key="success-tick"
            className="absolute inset-0 flex items-center justify-center"
            initial={{ opacity: 0, scale: 0.4 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.6 }}
            transition={{ delay: 0.3, type: "spring", stiffness: 360, damping: 20 }}
          >
            <svg viewBox="0 0 64 64" className="h-9 w-9 overflow-visible">
              <motion.circle
                cx="32"
                cy="32"
                r="26"
                fill="none"
                stroke="#A78BFA"
                strokeWidth="2"
                strokeDasharray="4 7"
                style={{ transformOrigin: "center" }}
                initial={{ opacity: 0, rotate: -90 }}
                animate={{ opacity: 0.6, rotate: 360 }}
                transition={{ duration: 3.4, repeat: Infinity, ease: "linear" }}
              />
              <motion.path
                d="M17 33 L27 43 L48 21"
                fill="none"
                stroke="#6EE7B7"
                strokeWidth="5"
                strokeLinecap="round"
                strokeLinejoin="round"
                style={{ filter: "drop-shadow(0 0 8px rgba(110,231,183,0.85))" }}
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ delay: 0.38, duration: 0.42, ease: "easeOut" }}
              />
            </svg>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
