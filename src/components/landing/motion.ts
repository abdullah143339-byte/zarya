import { ZARYA_EASE } from "@/lib/motion";

/** Shared with the global ZARYA motion tokens so every surface uses one easing curve. */
export const EASE = ZARYA_EASE as [number, number, number, number];

export const fadeUp = (delay = 0, duration = 0.9) => ({
  initial: { opacity: 0, y: 24, filter: "blur(8px)" },
  whileInView: { opacity: 1, y: 0, filter: "blur(0px)" },
  transition: { duration, delay, ease: EASE },
});

export const staggerChildren = (step = 0.08) => ({
  hidden: {},
  visible: { transition: { staggerChildren: step } },
});

export const childReveal = {
  hidden: { opacity: 0, y: 28, filter: "blur(10px)" },
  visible: { opacity: 1, y: 0, filter: "blur(0px)", transition: { duration: 0.8, ease: EASE } },
};
