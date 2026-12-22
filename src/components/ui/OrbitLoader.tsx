"use client";

import { useReducedMotion } from "framer-motion";

export interface OrbitLoaderProps {
  /** Rendered size in pixels. Responsive via CSS: pass e.g. 48 for inline, 96 for standalone. */
  size?: number;
  className?: string;
  /** Optional text below the orbit. */
  label?: string;
  /** Optional 0-100 progress indicator below the orbit. */
  progress?: number;
  tone?: "violet" | "cyan" | "emerald" | "gold";
}

/**
 * ZARYA premium orbital loader.
 * Multiple independently rotating, tilted rings with glowing particles and a
 * luminous core. Pure transform/opacity animations keep it GPU friendly.
 */
export default function OrbitLoader({
  size = 48,
  className = "",
  label,
  progress,
  tone = "violet",
}: OrbitLoaderProps) {
  const reduced = useReducedMotion();

  return (
    <div
      className={`zarya-orbit-loader ${reduced ? "zarya-orbit-reduced" : ""} ${className}`}
      data-tone={tone}
      style={{ "--zarya-orbit-size": `${size}px` } as React.CSSProperties}
      role="status"
      aria-live="polite"
      aria-label={label ? `${label} loading` : "Loading"}
    >
      <div className="zarya-orbit-stage">
        {/* Outer ring — wide, tilted galaxy plane */}
        <div className="zarya-orbit-tilt-a">
          <div className="zarya-orbit-ring zarya-orbit-spin-a">
            <span className="zarya-orbit-particle zarya-orbit-particle-a" />
          </div>
        </div>

        {/* Middle ring — counter-rotating at a different inclination */}
        <div className="zarya-orbit-tilt-b">
          <div className="zarya-orbit-ring zarya-orbit-spin-b">
            <span className="zarya-orbit-particle zarya-orbit-particle-b" />
            <span className="zarya-orbit-particle zarya-orbit-particle-b2" />
          </div>
        </div>

        {/* Inner ring — fast, near-face-on orbit */}
        <div className="zarya-orbit-tilt-c">
          <div className="zarya-orbit-ring zarya-orbit-spin-c">
            <span className="zarya-orbit-particle zarya-orbit-particle-c" />
          </div>
        </div>

        {/* Luminous core */}
        <span className="zarya-orbit-core" />
        <span className="zarya-orbit-core-glow" />
      </div>

      {(label || progress !== undefined) && (
        <div className="zarya-orbit-meta">
          {label && <span className="zarya-orbit-label">{label}</span>}
          {progress !== undefined && (
            <div className="zarya-orbit-progress">
              <span style={{ width: `${Math.max(0, Math.min(100, progress))}%` }} />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
