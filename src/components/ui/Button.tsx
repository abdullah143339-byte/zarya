"use client";

import { forwardRef } from "react";
import { motion, type HTMLMotionProps } from "framer-motion";
import { cn } from "@/lib/utils";
import { ZARYA_EASE } from "@/lib/motion";

interface ButtonProps extends Omit<HTMLMotionProps<"button">, "ref"> {
  variant?: "primary" | "secondary" | "ghost" | "accent" | "danger";
  size?: "sm" | "md" | "lg" | "icon";
}

const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "primary", size = "md", children, disabled, ...props }, ref) => {
    return (
      <motion.button
        ref={ref}
        disabled={disabled}
        whileHover={disabled ? undefined : { y: -1.5, transition: { duration: 0.2, ease: ZARYA_EASE } }}
        whileTap={disabled ? undefined : { scale: 0.97, transition: { duration: 0.12 } }}
        className={cn(
          "btn-premium zarya-focus-ring relative inline-flex items-center justify-center font-medium rounded-xl transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed",
          {
            "bg-gradient-primary text-white hover:shadow-lg hover:shadow-primary/25 focus:ring-primary":
              variant === "primary",
            "glass border border-border hover:bg-surface text-foreground hover:shadow-lg":
              variant === "secondary",
            "hover:bg-surface text-foreground hover:text-primary":
              variant === "ghost",
            "bg-gradient-to-r from-accent to-primary text-white hover:shadow-lg hover:shadow-accent/25":
              variant === "accent",
            "bg-red-500/10 text-red-500 border border-red-500/20 hover:bg-red-500/20":
              variant === "danger",
          },
          {
            "h-8 px-3 text-xs gap-1.5": size === "sm",
            "h-10 px-5 text-sm gap-2": size === "md",
            "h-12 px-8 text-base gap-2.5": size === "lg",
            "h-10 w-10": size === "icon",
          },
          className
        )}
        {...props}
      >
        {children}
      </motion.button>
    );
  }
);

Button.displayName = "Button";
export default Button;
