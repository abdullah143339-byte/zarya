"use client";

/**
 * Galaxy/orbit particles that circle the password field while it is active.
 * Inspired by the supplied login animation reference.
 */
export default function PasswordOrbit({ active, strong = false }: { active: boolean; strong?: boolean }) {
  if (!active) return null;

  const dot = strong ? "bg-emerald-400 shadow-[0_0_12px_3px_rgba(52,211,153,0.75)]" : "bg-[#A78BFA] shadow-[0_0_12px_3px_rgba(167,139,250,0.7)]";
  const dot2 = strong ? "bg-emerald-300 shadow-[0_0_10px_2px_rgba(110,231,183,0.7)]" : "bg-[#7C3AED] shadow-[0_0_10px_2px_rgba(124,58,237,0.7)]";
  const ring = strong ? "border-emerald-400/30" : "border-[#6C63FF]/30";

  return (
    <div className="pointer-events-none absolute -inset-1 z-10 overflow-visible" aria-hidden>
      {/* soft field halo */}
      <div className={`zarya-orbit-field absolute inset-0 rounded-2xl border border-dashed ${ring}`} />
      {/* wide elliptical orbits hugging the input */}
      <div className="zarya-orbit-slow absolute inset-0 scale-x-[1.25]">
        <span className={`absolute left-1/2 -top-[5px] h-2 w-2 -translate-x-1/2 rounded-full ${dot}`} />
      </div>
      <div className="zarya-orbit-slow-reverse absolute inset-0 scale-x-[1.12]">
        <span className={`absolute bottom-[-4px] left-1/2 h-1.5 w-1.5 -translate-x-1/2 rounded-full ${dot2}`} />
      </div>
    </div>
  );
}
