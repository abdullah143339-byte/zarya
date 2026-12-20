"use client";

export const dynamic = "force-dynamic";

import { Suspense, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import OrbitLoader from "@/components/ui/OrbitLoader";

function CallbackHandler() {
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    const accessToken = searchParams.get("accessToken");
    const error = searchParams.get("error");

    if (error) {
      router.replace("/login?error=" + error);
      return;
    }

    if (accessToken) {
      localStorage.setItem("novax_token", accessToken);
      router.replace("/dashboard");
    } else {
      router.replace("/login?error=no_tokens");
    }
  }, [searchParams, router]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <OrbitLoader size={56} label="Completing sign in..." />
    </div>
  );
}

export default function AuthCallbackPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-background">
          <OrbitLoader size={48} />
        </div>
      }
    >
      <CallbackHandler />
    </Suspense>
  );
}
