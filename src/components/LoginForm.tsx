"use client";

import { Eye, EyeOff } from "lucide-react";
import { useState } from "react";
import { BrandLogo } from "@/components/BrandLogo";
import { clearCachedAuthToken } from "@/lib/api";

export function LoginForm({
  nextPath,
  initialError,
}: {
  nextPath: string;
  initialError?: string;
}) {
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(initialError ?? null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!password) {
      setError("Please enter your password.");
      return;
    }
    setError(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ password }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Invalid password");
        return;
      }

      clearCachedAuthToken();
      window.location.assign(nextPath);
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-[100dvh] bg-[#f4f4f5] flex items-center justify-center px-4 py-8">
      <div className="cf-card w-full max-w-[380px] p-7 sm:p-9">
        <BrandLogo href="/" size="md" />

        <h1 className="mt-[22px] mb-1.5 text-[28px] font-extrabold tracking-tight leading-tight">
          Welcome back
        </h1>
        <p className="mb-[22px] text-[15px] text-[#52525b]">
          Enter your password to continue.
        </p>

        <form action="/api/auth/login" method="POST" onSubmit={handleSubmit}>
          <input type="hidden" name="next" value={nextPath} />
          <label
            htmlFor="password"
            className="block text-[14px] font-semibold text-[#111111]"
          >
            Password
          </label>
          <div className="relative mt-1.5 mb-[18px]">
            <input
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              required
              autoFocus
              autoComplete="current-password"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full min-h-[44px] pl-3.5 pr-11 py-3 border border-[#d4d4d8] rounded-[10px] text-[15px] bg-white text-[#111111] focus:outline-none focus:ring-2 focus:ring-[#6D4AFF]"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute right-1.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-lg flex items-center justify-center text-[#52525b] hover:text-[#111111] cursor-pointer"
            >
              {showPassword ? (
                <EyeOff className="w-4 h-4" />
              ) : (
                <Eye className="w-4 h-4" />
              )}
            </button>
          </div>

          {error && (
            <p
              role="alert"
              className="mb-4 text-[14px] font-medium text-[#dc2626]"
            >
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="cf-btn-primary w-full min-h-[46px] cursor-pointer"
          >
            {submitting ? "Logging in..." : "Log in"}
          </button>
        </form>
      </div>
    </div>
  );
}
