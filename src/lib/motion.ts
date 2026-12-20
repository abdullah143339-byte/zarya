"use client";

import type { Variant, Variants } from "framer-motion";

/** Shared easing / spring tokens keep motion consistent across ZARYA. */
export const ZARYA_EASE = [0.22, 1, 0.36, 1] as const;
export const ZARYA_SPRING = { type: "spring", stiffness: 320, damping: 26, mass: 0.8 } as const;

export const fadeIn: Variants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { duration: 0.3, ease: ZARYA_EASE } },
};

export const fadeUp: Variants = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { duration: 0.45, ease: ZARYA_EASE } },
};

export const fadeDown: Variants = {
  hidden: { opacity: 0, y: -12 },
  show: { opacity: 1, y: 0, transition: { duration: 0.4, ease: ZARYA_EASE } },
};

export const scaleIn: Variants = {
  hidden: { opacity: 0, scale: 0.96, y: 8 },
  show: { opacity: 1, scale: 1, y: 0, transition: { duration: 0.35, ease: ZARYA_EASE } },
};

export const slideInLeft: Variants = {
  hidden: { opacity: 0, x: -20 },
  show: { opacity: 1, x: 0, transition: { duration: 0.4, ease: ZARYA_EASE } },
};

export const slideInRight: Variants = {
  hidden: { opacity: 0, x: 20 },
  show: { opacity: 1, x: 0, transition: { duration: 0.4, ease: ZARYA_EASE } },
};

export const stagger: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.06, delayChildren: 0.04 } },
};

export const modalOverlay: Variants = {
  hidden: { opacity: 0, backdropFilter: "blur(0px)" },
  show: { opacity: 1, backdropFilter: "blur(6px)", transition: { duration: 0.25 } },
  exit: { opacity: 0, backdropFilter: "blur(0px)", transition: { duration: 0.2 } },
};

export const modalPanel: Variants = {
  hidden: { opacity: 0, scale: 0.95, y: 18 },
  show: { opacity: 1, scale: 1, y: 0, transition: ZARYA_SPRING },
  exit: { opacity: 0, scale: 0.97, y: 10, transition: { duration: 0.18 } },
};

export const hoverLift = {
  whileHover: { y: -2, scale: 1.01, transition: { duration: 0.2, ease: ZARYA_EASE } },
  whileTap: { scale: 0.97, transition: { duration: 0.12 } },
};

/** Map a variant to a reduced-motion-safe version (opacity only, no travel). */
export function reducedVariant(variant: Variants): Variants {
  const strip = (state: Record<string, unknown>) => {
    const next: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(state)) {
      if (key === "x" || key === "y" || key === "scale" || key === "rotate" || key === "rotateX" || key === "rotateY") continue;
      if (key === "transition" && value && typeof value === "object") {
        next[key] = { ...(value as Record<string, unknown>), duration: 0.01 };
      } else {
        next[key] = value;
      }
    }
    return next;
  };
  const out: Variants = {};
  for (const [key, value] of Object.entries(variant)) {
    out[key] = (typeof value === "object" && value !== null
      ? strip(value as Record<string, unknown>)
      : value) as Variant;
  }
  return out;
}

/** Pick the right variant object based on the user's motion preference. */
export function safeVariant(variant: Variants, reduced?: boolean | null): Variants {
  return reduced ? reducedVariant(variant) : variant;
}
