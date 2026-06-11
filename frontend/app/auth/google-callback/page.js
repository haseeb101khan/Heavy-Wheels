import { Suspense } from "react";
import GoogleCallbackHandler from "@/components/auth/GoogleCallbackHandler";

export default function GoogleCallbackPage() {
  return (
    <main className="hw-container grid min-h-[calc(100vh-220px)] place-items-center py-12">
      <Suspense fallback={<div className="text-[var(--hw-text-secondary)]">Completing login...</div>}>
        <GoogleCallbackHandler />
      </Suspense>
    </main>
  );
}
