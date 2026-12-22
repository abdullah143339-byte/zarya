"use client";

import { type ReactNode } from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { ZARYA_EASE } from "@/lib/motion";

interface GlassCardProps {
  children: ReactNode;
  className?: string;
  hover?: boolean;
  padding?: "sm" | "md" | "lg";
}

export default function GlassCard({
  children,
  className,
  hover = true,
  padding = "md",
}: GlassCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.1 }}
      transition={{ duration: 0.45, ease: ZARYA_EASE }}
      whileHover={hover ? { y: -3, transition: { duration: 0.25, ease: ZARYA_EASE } } : undefined}
      className={cn(
        "zarya-lux-panel glass rounded-2xl transition-shadow duration-300",
        hover && "hover-glow zarya-hover-lift",
        {
          "p-3": padding === "sm",
          "p-5": padding === "md",
          "p-8": padding === "lg",
        },
        className
      )}
    >
      {children}
    </motion.div>
  );
}
