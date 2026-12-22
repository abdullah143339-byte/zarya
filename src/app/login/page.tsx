"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Logo from "@/components/ui/Logo";
import OrbitLoader from "@/components/ui/OrbitLoader";
import CharacterTrio from "@/components/ui/CharacterTrio";
import { useAuth } from "@/providers/AuthProvider";
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  CheckCircle2,
  ShieldQuestion,
  X,
} from "lucide-react";

// ZARYA production backend (Railway). Hard-coded so a stale
// NEXT_PUBLIC_API_URL in the host environment cannot send OAuth to Blitz.
const API_URL = process.env.NODE_ENV === "production"
  ? "https://backend-production-67cbdab8.up.railway.app/api/v1"
  : "http://localhost:8080/api/v1";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface AuthError extends Error {
  tempToken?: string;
}

const FIELD_CLASS =
  "!h-[50px] !rounded-[9px] !bg-white !border-[#D1D5DB] !text-[#111827] " +
  "placeholder:!text-[#9CA3AF] focus:!border-[#111827] focus:!ring-[#111827]/15 " +
  "hover:!border-[#9CA3AF] !text-[15px]";

// Keep shared Input labels/icons dark on the pure-white panel even in dark theme.
const LIGHT_SURFACE_VARS = {
  "--foreground": "#111827",
  "--muted-foreground": "#6B7280",
  "--muted": "#FFFFFF",
  "--border": "#D1D5DB",
  "--primary": "#111827",
} as React.CSSProperties;

function GoogleIcon() {
  return (
    <svg className="w-[18px] h-[18px]" viewBox="0 0 24 24">
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
      <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47a5.57 5.57 0 0 1-2.4 3.58v2.98h3.89c2.26-2.09 3.53-5.17 3.53-8.8z" />
      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18A11.86 11.86 0 0 0 1 12c0 1.77.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.89-2.98c-1.08.72-2.45 1.16-3.39 1.16-2.86 0-5.29-1.93-6.16-4.53l-3.66 2.84C3.99 20.53 7.7 23 12 23z" />
    </svg>
  );
}

export default function LoginPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [identifier, setIdentifier] = useState(
      () => (typeof window !== "undefined" ? localStorage.getItem("novax_remembered_identifier") || "" : "")
  );
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  const [fieldErrors, setFieldErrors] = useState<{ identifier?: string; password?: string }>({});
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [twoFactorStep, setTwoFactorStep] = useState(false);
  const [twoFactorCode, setTwoFactorCode] = useState("");
  const [twoFactorError, setTwoFactorError] = useState("");
  const [tempToken, setTempToken] = useState("");
  const [shakeKey, setShakeKey] = useState(0);
  const { login, complete2FALogin } = useAuth();
  const router = useRouter();
  const identifierRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    identifierRef.current?.focus();
  }, []);

  const validate = useCallback((): boolean => {
    const errors: { identifier?: string; password?: string } = {};
    const id = identifier.trim();
    if (!id) {
      errors.identifier = "Email or username is required";
    } else if (id.includes("@") && !EMAIL_RE.test(id)) {
      errors.identifier = "Please enter a valid email address";
    }
    if (!password) {
      errors.password = "Password is required";
    } else if (password.length < 8) {
      errors.password = "Password must be at least 8 characters";
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  }, [identifier, password]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!validate()) {
      setShakeKey((k) => k + 1);
      return;
    }
    setLoading(true);
    try {
      await login(identifier.trim(), password);
      if (rememberMe) {
        localStorage.setItem("novax_remembered_identifier", identifier.trim());
      } else {
        localStorage.removeItem("novax_remembered_identifier");
      }
      setSuccess(true);
      setTimeout(() => router.push("/dashboard"), 1100);
    } catch (err) {
      const e = err as AuthError;
      if (e?.tempToken) {
        setTempToken(e.tempToken);
        setTwoFactorStep(true);
        setTwoFactorError("");
      } else {
        setError(e?.message || "Invalid credentials. Please try again.");
        setShakeKey((k) => k + 1);
      }
    } finally {
      setLoading(false);
    }
  };

  const handle2FA = async (e: React.FormEvent) => {
    e.preventDefault();
    setTwoFactorError("");
    if (!twoFactorCode.trim()) {
      setTwoFactorError("Verification code is required");
      return;
    }
    setLoading(true);
    try {
      await complete2FALogin(tempToken, twoFactorCode.trim());
      setSuccess(true);
      setTimeout(() => router.push("/dashboard"), 900);
    } catch (err) {
      setTwoFactorError((err as Error)?.message || "Invalid verification code");
    } finally {
      setLoading(false);
    }
  };

  const oauth = (provider: string) => {
    window.location.href = `${API_URL}/auth/${provider}`;
  };

  return (
    <div className="flex min-h-dvh w-full flex-col bg-white lg:h-dvh lg:flex-row lg:overflow-hidden">
      {/* Left panel — deep navy with three animated characters */}
      <section
        aria-label="ZARYA characters"
        className="relative order-2 flex h-[190px] w-full shrink-0 items-end justify-start overflow-hidden lg:order-1 lg:h-full lg:w-1/2"
        style={{
          background: "linear-gradient(160deg, #101B27 0%, #0C141E 58%, #0E1A26 100%)",
        }}
      >
        <div className="absolute bottom-4 left-5 sm:bottom-8 sm:left-10 lg:bottom-12 lg:left-12">
          <CharacterTrio />
        </div>
      </section>

      {/* Right panel — clean white login form */}
      <main
        className="order-1 flex w-full flex-1 items-center justify-center bg-white px-6 py-10 text-[#111827] lg:order-2 lg:h-full lg:w-1/2 lg:overflow-y-auto lg:py-8"
        style={LIGHT_SURFACE_VARS}
      >
        <div className="w-full max-w-[400px]">
          {/* Brand */}
          <div className="mb-8 flex flex-col items-center text-center">
            <Link href="/" className="mb-5 inline-flex items-center gap-2.5" aria-label="ZARYA home">
              <Logo size={38} rounded="rounded-xl" />
              <span className="text-xl font-bold tracking-tight text-[#111827]">ZARYA</span>
            </Link>
            <h1 className="text-[32px] font-bold leading-tight tracking-tight text-[#111827]">
              {twoFactorStep ? "Two-factor verification" : "Welcome Back"}
            </h1>
            <p className="mt-2 text-[14.5px] leading-relaxed text-[#6B7280]">
              {twoFactorStep
                ? "Enter the 6-digit code from your authenticator app"
                : "Sign in to continue to your ZARYA account."}
            </p>
          </div>

          <AnimatePresence mode="wait">
            {error && (
              <motion.div
                key="form-error"
                initial={{ opacity: 0, y: -8, height: 0 }}
                animate={{ opacity: 1, y: 0, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                role="alert"
                className="mb-4 overflow-hidden"
              >
                <div className="flex items-start gap-2.5 rounded-[9px] border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                  <ShieldQuestion className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <AnimatePresence>
            {success && (
              <motion.div
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                className="mb-4 flex items-center gap-2.5 rounded-[9px] border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700"
                role="status"
              >
                <motion.span
                  initial={{ scale: 0, rotate: -90 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ type: "spring", stiffness: 420, damping: 18 }}
                  className="shrink-0"
                >
                  <CheckCircle2 className="h-4 w-4" />
                </motion.span>
                <span>Signed in successfully! Redirecting...</span>
              </motion.div>
            )}
          </AnimatePresence>

          <motion.div
            key={shakeKey}
            animate={shakeKey ? { x: [0, -8, 8, -6, 6, -3, 3, 0] } : undefined}
            transition={{ duration: 0.4 }}
          >
            {twoFactorStep ? (
              <form className="space-y-4" onSubmit={handle2FA} noValidate>
                <div className="rounded-[9px] border border-[#E5E7EB] bg-[#F9FAFB] p-3 text-center text-sm text-[#4B5563]">
                  A verification code was required for this account.
                </div>
                <Input
                  label="Verification Code"
                  type="text"
                  placeholder="000000"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  className={FIELD_CLASS}
                  aria-label="Verification code"
                  aria-invalid={!!twoFactorError}
                  aria-describedby={twoFactorError ? "2fa-error" : undefined}
                  value={twoFactorCode}
                  onChange={(e) => setTwoFactorCode(e.target.value.replace(/\D/g, ""))}
                  error={twoFactorError}
                />
                {twoFactorError && (
                  <p id="2fa-error" className="sr-only">
                    {twoFactorError}
                  </p>
                )}
                <Button
                  className="!h-[50px] !rounded-[9px] !bg-[#111827] !text-[15px] font-semibold hover:!bg-[#1F2937] hover:!shadow-lg hover:!shadow-black/15 focus:!ring-[#111827]/30"
                  size="lg"
                  type="submit"
                  disabled={loading}
                >
                  {loading ? (
                    <>
                      <OrbitLoader size={16} tone="gold" />
                      Verifying...
                    </>
                  ) : (
                    <>
                      Verify &amp; Sign In
                      <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </Button>
                <button
                  type="button"
                  onClick={() => {
                    setTwoFactorStep(false);
                    setTwoFactorCode("");
                    setTwoFactorError("");
                  }}
                  className="w-full py-1 text-sm text-[#6B7280] transition-colors hover:text-[#111827]"
                >
                  Back to login
                </button>
              </form>
            ) : (
              <form className="space-y-5" onSubmit={handleSubmit} noValidate>
                <div>
                  <div className="relative">
                    <Input
                      ref={identifierRef}
                      label="Email or Username"
                      type="text"
                      placeholder="you@example.com or username"
                      autoComplete="username"
                      icon={<Mail className="h-4 w-4" />}
                      className={`${FIELD_CLASS} !pr-10`}
                      aria-invalid={!!fieldErrors.identifier}
                      aria-describedby={fieldErrors.identifier ? "identifier-error" : undefined}
                      value={identifier}
                      onChange={(e) => {
                        setIdentifier(e.target.value);
                        if (fieldErrors.identifier) setFieldErrors((p) => ({ ...p, identifier: undefined }));
                      }}
                      error={fieldErrors.identifier}
                    />
                    <button
                      type="button"
                      onClick={() => setIdentifier("")}
                      aria-label="Clear identifier"
                      className={`absolute right-3 top-[39px] rounded-md p-1 text-[#9CA3AF] transition-colors hover:text-[#111827] focus:outline-none focus:ring-2 focus:ring-[#111827]/25 ${
                        identifier ? "" : "invisible"
                      }`}
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                  {fieldErrors.identifier && (
                    <p id="identifier-error" className="sr-only">
                      {fieldErrors.identifier}
                    </p>
                  )}
                </div>

                <div>
                  <div className="relative">
                    <Input
                      label="Password"
                      type={showPassword ? "text" : "password"}
                      placeholder="Enter your password"
                      autoComplete="current-password"
                      icon={<Lock className="h-4 w-4" />}
                      className={`${FIELD_CLASS} !pr-11`}
                      aria-invalid={!!fieldErrors.password}
                      aria-describedby={fieldErrors.password ? "password-error" : undefined}
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        if (fieldErrors.password) setFieldErrors((p) => ({ ...p, password: undefined }));
                      }}
                      error={fieldErrors.password}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((s) => !s)}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      aria-pressed={showPassword}
                      className="absolute right-2 top-[34px] z-10 flex h-8 w-8 items-center justify-center rounded-lg text-[#6B7280] transition-colors hover:bg-[#F3F4F6] hover:text-[#111827] focus:outline-none focus:ring-2 focus:ring-[#111827]/25"
                    >
                      <AnimatePresence mode="wait" initial={false}>
                        <motion.span
                          key={showPassword ? "off" : "on"}
                          initial={{ opacity: 0, rotate: -20, scale: 0.85 }}
                          animate={{ opacity: 1, rotate: 0, scale: 1 }}
                          exit={{ opacity: 0, rotate: 20, scale: 0.85 }}
                          transition={{ duration: 0.18 }}
                          className="flex items-center justify-center"
                        >
                          {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </motion.span>
                      </AnimatePresence>
                    </button>
                  </div>
                  {fieldErrors.password && (
                    <p id="password-error" className="sr-only">
                      {fieldErrors.password}
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-between">
                  <label className="flex cursor-pointer select-none items-center gap-2.5 text-[14px] text-[#4B5563]">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="h-4 w-4 cursor-pointer rounded border-[#D1D5DB] accent-[#111827]"
                    />
                    Remember me
                  </label>
                  <Link
                    href="/forgot-password"
                    className="text-[14px] font-medium text-[#111827] transition-colors hover:text-[#4B5563] hover:underline"
                  >
                    Forgot password?
                  </Link>
                </div>

                <Button
                  className="group !h-[50px] !w-full !rounded-[9px] !bg-[#111827] !text-[15px] font-semibold text-white hover:!bg-[#1F2937] hover:!shadow-lg hover:!shadow-black/15 active:!scale-[0.99] focus:!ring-[#111827]/30"
                  size="lg"
                  type="submit"
                  disabled={loading}
                >
                  {loading ? (
                    <>
                      <OrbitLoader size={16} tone="gold" />
                      Signing in...
                    </>
                  ) : (
                    <>
                      Sign In
                      <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
                    </>
                  )}
                </Button>
              </form>
            )}
          </motion.div>

          {!twoFactorStep && (
            <>
              <div className="relative mt-6" aria-hidden>
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-[#E5E7EB]" />
                </div>
                <div className="relative flex justify-center">
                  <span className="bg-white px-3 text-xs text-[#9CA3AF]">or continue with</span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => oauth("google")}
                className="mt-5 flex h-[50px] w-full items-center justify-center gap-2.5 rounded-[9px] border border-[#D1D5DB] bg-white text-[15px] font-medium text-[#111827] transition-all duration-200 hover:border-[#9CA3AF] hover:bg-[#F9FAFB] active:scale-[0.99] focus:outline-none focus:ring-2 focus:ring-[#111827]/15"
                aria-label="Continue with Google"
              >
                <GoogleIcon />
                Continue with Google
              </button>

              <p className="mt-6 text-center text-[14px] text-[#6B7280]">
                Don&apos;t have an account?{" "}
                <Link href="/signup" className="font-semibold text-[#111827] transition-colors hover:underline">
                  Create account
                </Link>
              </p>
            </>
          )}
        </div>
      </main>
    </div>
  );
}
