"use client";

import { useState } from "react";
import { useToast } from "@/Context/ToastContext";
import { API_BASE_URL } from "@/lib/api";

/**
 * Google Login Button
 * Redirects to backend Google OAuth endpoint
 */
export default function GoogleLoginButton({ className = "" }) {
  const [loading, setLoading] = useState(false);
  const toast = useToast();

  function handleGoogleLogin() {
    try {
      setLoading(true);
      // Start the OAuth flow on the backend. API_BASE_URL already includes the
      // /api prefix (same base the rest of the app uses), so this is correct in
      // both dev and production.
      window.location.href = `${API_BASE_URL}/auth/google`;
    } catch (error) {
      toast.error("Failed to initiate Google login");
      setLoading(false);
    }
  }

  return (
    <button
      onClick={handleGoogleLogin}
      disabled={loading}
      type="button"
      className={`flex items-center justify-center gap-3 h-12 rounded-lg border border-[var(--hw-border-default)] bg-[var(--hw-bg-input)] px-4 text-sm font-bold text-[var(--hw-text-primary)] hover:bg-[var(--hw-bg-input)]/80 disabled:opacity-60 transition ${className}`}
    >
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M12 2C6.48 2 2 6.48 2 12C2 17.52 6.48 22 12 22C17.52 22 22 17.52 22 12C22 6.48 17.52 2 12 2ZM12 20C7.59 20 4 16.41 4 12C4 7.59 7.59 4 12 4C14.08 4 16.02 4.85 17.34 6.26L15.69 7.91C15.02 7.25 14.15 6.84 13.2 6.84C11.1 6.84 9.4 8.54 9.4 10.64C9.4 12.74 11.1 14.44 13.2 14.44C15.0657 14.44 16.5779 13.3371 16.9904 11.84H13.2V10.04H19.0451C19.0962 10.2667 19.1221 10.4986 19.1221 10.735C19.1221 14.25 16.6221 17 13.2 17C10.23 17 7.8 14.58 7.8 11.6" fill="currentColor" />
      </svg>
      {loading ? "Connecting..." : "Login with Google"}
    </button>
  );
}
