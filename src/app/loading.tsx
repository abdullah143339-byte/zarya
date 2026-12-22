import OrbitLoader from "@/components/ui/OrbitLoader";

export default function Loading() {
  return (
    <div className="min-h-dvh flex items-center justify-center bg-[#0F1115] text-[#A78BFA]">
      <OrbitLoader size={64} label="Loading ZARYA..." tone="gold" />
    </div>
  );
}
