import OrbitLoader from "@/components/ui/OrbitLoader";

export default function DashboardLoading() {
  return (
    <div className="min-h-dvh flex items-center justify-center bg-background text-primary">
      <OrbitLoader size={64} label="Loading ZARYA..." />
    </div>
  );
}
