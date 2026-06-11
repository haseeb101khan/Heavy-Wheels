"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/Context/AuthContext";
import { userApi } from "@/lib/api";

/**
 * ProfileContact
 * ──────────────
 * Contact controls on a public seller profile. The seller's phone is gated to
 * signed-in viewers (the backend only returns it for authenticated requests),
 * so this client component re-fetches the profile with credentials and reveals
 * Call / WhatsApp. Guests get a "log in to see contact" prompt instead. There's
 * no in-app chat button here — chat is started from a specific listing.
 */
export default function ProfileContact({ sellerId }) {
  const { isAuthenticated, loading, user } = useAuth();
  const [phone, setPhone] = useState("");
  const [fetching, setFetching] = useState(false);

  const isSelf = isAuthenticated && String(user?._id) === String(sellerId);

  useEffect(() => {
    let active = true;
    async function loadPhone() {
      if (!isAuthenticated || isSelf || phone) return;
      setFetching(true);
      try {
        const res = await userApi.publicProfile(sellerId);
        if (active) setPhone(res?.data?.profile?.phone || "");
      } catch {
        // Leave contact hidden on error.
      } finally {
        if (active) setFetching(false);
      }
    }
    loadPhone();
    return () => { active = false; };
  }, [isAuthenticated, isSelf, sellerId, phone]);

  if (loading || fetching) {
    return <div className="h-12 animate-pulse rounded-lg bg-[var(--hw-bg-elevated)]" />;
  }

  if (isSelf) {
    return (
      <Link
        href="/dashboard/profile"
        className="inline-flex h-11 w-full items-center justify-center rounded-lg border border-[var(--hw-border-strong)] text-sm font-bold text-[var(--hw-text-primary)] hover:border-[var(--hw-orange)]"
      >
        Edit your profile
      </Link>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="grid gap-2">
        <Link
          href={`/auth/login?redirect=${encodeURIComponent(`/sellers/${sellerId}`)}`}
          className="inline-flex h-12 items-center justify-center rounded-lg bg-[var(--hw-green)] text-sm font-black text-[var(--hw-text-inverse)]"
        >
          Log in to see contact
        </Link>
        <p className="text-center text-xs text-[var(--hw-text-muted)]">
          Sign in to view this seller's phone &amp; WhatsApp.
        </p>
      </div>
    );
  }

  if (!phone) {
    return (
      <p className="rounded-lg border border-dashed border-[var(--hw-border-default)] p-3 text-center text-xs text-[var(--hw-text-muted)]">
        This seller hasn't shared a contact number.
      </p>
    );
  }

  const waNumber = phone.replace(/[^0-9]/g, "");

  return (
    <div className="grid grid-cols-2 gap-2">
      <a
        href={`tel:${phone}`}
        className="hw-ltr inline-flex h-11 items-center justify-center rounded-lg bg-[var(--hw-green)] text-sm font-black text-[var(--hw-text-inverse)]"
      >
        Call
      </a>
      <a
        href={`https://wa.me/${waNumber}`}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex h-11 items-center justify-center rounded-lg border border-[var(--hw-border-strong)] text-sm font-bold text-[var(--hw-text-primary)] hover:border-[var(--hw-orange)]"
      >
        WhatsApp
      </a>
    </div>
  );
}
