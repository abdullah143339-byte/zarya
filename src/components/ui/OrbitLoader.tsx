"use client";

/**
 * ZARYA galaxy/orbit loading icon.
 * Two counter-rotating rings with orbiting moons around a bright core.
 */
export default function OrbitLoader({ className = "w-5 h-5" }: { className?: string }) {
  return (
    <span className={`relative inline-flex shrink-0 items-center justify-center ${className}`} role="img" aria-label="Loading">
      {/* outer halo */}
      <span className="absolute inset-0 rounded-full border border-white/20" />
      {/* tilted galaxy ring */}
      <span className="zarya-orbit-spin absolute inset-[1px] rounded-full border border-dashed border-[#A78BFA]/80">
        <span className="absolute left-1/2 -top-[3px] h-1.5 w-1.5 -translate-x-1/2 rounded-full bg-[#A78BFA] shadow-[0_0_8px_2px_rgba(167,139,250,0.8)]" />
      </span>
      {/* inner counter ring */}
      <span className="zarya-orbit-spin-reverse absolute inset-[4px] rounded-full border border-dashed border-[#7C3AED]/80">
        <span className="absolute bottom-[-3px] left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-[#6C63FF] shadow-[0_0_6px_2px_rgba(108,99,255,0.8)]" />
      </span>
      {/* core */}
      <span className="relative h-1.5 w-1.5 rounded-full bg-white shadow-[0_0_8px_2px_rgba(255,255,255,0.7)]" />
    </span>
  );
}
