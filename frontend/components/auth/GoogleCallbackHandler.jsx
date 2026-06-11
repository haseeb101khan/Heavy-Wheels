"use client";

import { useEffect, useRef } from "react";
import { useSearchParams } from "next/navigation";
import { authApi, setStoredToken } from "@/lib/api";

/**
 * Google OAuth Callback Handler
 * Receives ?accessToken=… from the backend redirect, stores it under the SAME
 * key the rest of the app reads (hw_access_token), then HARD-navigates so the
 * AuthProvider re-bootstraps with the new token. New Google users (no phone yet)
 * are sent to complete their profile; everyone else goes to the dashboard.
 */
export default function GoogleCallbackHandler() {
  const searchParams = useSearchParams();
  const ran = useRef(false);

  useEffect(() => {
    if (ran.current) return; // guard React's double-invoke in dev
    ran.current = true;

    const accessToken = searchParams.get("accessToken");
    if (!accessToken) {
      window.location.href = "/auth/login?error=google_failed";
      return;
    }

    setStoredToken(accessToken);

    authApi
      .me()
      .then((res) => {
        const hasPhone = Boolean(res?.data?.phone);
        // Full page load so AuthProvider picks up the stored token.
        window.location.href = hasPhone ? "/dashboard" : "/auth/complete-profile";
      })
      .catch(() => {
        window.location.href = "/auth/complete-profile";
      });
  }, [searchParams]);

  return (
    <section className="w-full max-w-md text-center">
      <div className="rounded-lg border border-[var(--hw-border-default)] bg-[var(--hw-bg-card)] p-6">
        <div className="mb-4 flex justify-center">
          <div className="h-12 w-12 animate-spin rounded-full border-4 border-[var(--hw-border-default)] border-t-[var(--hw-orange)]"></div>
        </div>
        <h2 className="text-xl font-black text-[var(--hw-text-primary)]">Completing Login…</h2>
        <p className="mt-2 text-sm text-[var(--hw-text-secondary)]">Please wait while we set up your account</p>
      </div>
    </section>
  );
}
