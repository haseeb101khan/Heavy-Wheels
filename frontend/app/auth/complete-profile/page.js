import { Suspense } from "react";
import CompleteProfileForm from "@/components/auth/CompleteProfileForm";

// Shown right after a new Google sign-up: we need the seller's phone number
// (Google never provides one) before they can be contacted or post listings.
export default function CompleteProfilePage() {
  return (
    <main className="hw-container grid min-h-[calc(100vh-220px)] place-items-center py-12">
      <Suspense fallback={<div className="text-[var(--hw-text-secondary)]">Loading…</div>}>
        <CompleteProfileForm />
      </Suspense>
    </main>
  );
}
