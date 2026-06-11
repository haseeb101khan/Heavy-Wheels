"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/Context/AuthContext";
import { useToast } from "@/Context/ToastContext";
import { userApi, normalizeApiError } from "@/lib/api";

/**
 * Forces a phone number after Google sign-up. Gates itself:
 *  - not logged in  → bounce to login
 *  - already has a phone → bounce to dashboard (nothing to complete)
 */
export default function CompleteProfileForm() {
  const router = useRouter();
  const toast = useToast();
  const { user, loading, isAuthenticated, setUser } = useAuth();

  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (loading) return;
    if (!isAuthenticated) {
      router.replace("/auth/login");
      return;
    }
    if (user?.phone) {
      router.replace("/dashboard");
    }
  }, [loading, isAuthenticated, user, router]);

  async function submit(event) {
    event.preventDefault();
    setError("");

    const ph = phone.trim();
    if (!/^(\+92|0092|0)?[3][0-9]{9}$/.test(ph)) {
      setError("Enter a valid Pakistani mobile number, e.g. 03XXXXXXXXX.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await userApi.completeProfile({ phone: ph, city: city.trim() });
      if (res?.data && setUser) {
        setUser((prev) => ({ ...(prev || {}), ...res.data }));
      }
      toast.success("Profile completed. Welcome to HeavyWheels!");
      router.push("/dashboard");
    } catch (err) {
      setError(normalizeApiError(err.payload || err));
    } finally {
      setSubmitting(false);
    }
  }

  // While auth is resolving or we're about to bounce, show a light placeholder.
  if (loading || !isAuthenticated || user?.phone) {
    return <p className="text-[var(--hw-text-secondary)]">Loading…</p>;
  }

  return (
    <section className="w-full max-w-md rounded-lg border border-[var(--hw-border-default)] bg-[var(--hw-bg-card)] p-6">
      <p className="text-xs font-black uppercase text-[var(--hw-orange)]">One last step</p>
      <h1 className="mt-2 text-3xl font-black text-[var(--hw-text-primary)]">Add your phone number</h1>
      <p className="mt-2 text-sm text-[var(--hw-text-secondary)]">
        Buyers contact sellers by phone on HeavyWheels, so we need a number for your account before you can post or be reached.
      </p>

      {error ? (
        <div className="mt-5 rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm font-bold text-red-200">
          {error}
        </div>
      ) : null}

      <form onSubmit={submit} className="mt-6 grid gap-4">
        <label className="text-sm font-bold text-[var(--hw-text-secondary)]">
          Mobile number
          <input
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            type="tel"
            inputMode="tel"
            required
            placeholder="03XXXXXXXXX"
            className="mt-2 h-12 w-full rounded-lg border border-[var(--hw-border-default)] bg-[var(--hw-bg-input)] px-4 text-[var(--hw-text-primary)] outline-none focus:border-[var(--hw-orange)]"
          />
        </label>
        <label className="text-sm font-bold text-[var(--hw-text-secondary)]">
          City <span className="font-normal text-[var(--hw-text-muted)]">(optional)</span>
          <input
            value={city}
            onChange={(e) => setCity(e.target.value)}
            type="text"
            placeholder="e.g. Karachi"
            className="mt-2 h-12 w-full rounded-lg border border-[var(--hw-border-default)] bg-[var(--hw-bg-input)] px-4 text-[var(--hw-text-primary)] outline-none focus:border-[var(--hw-orange)]"
          />
        </label>
        <button
          disabled={submitting}
          className="mt-2 h-12 rounded-lg bg-[var(--hw-orange)] text-sm font-black text-[var(--hw-text-inverse)] disabled:opacity-60"
        >
          {submitting ? "Saving…" : "Save and continue"}
        </button>
      </form>
    </section>
  );
}
