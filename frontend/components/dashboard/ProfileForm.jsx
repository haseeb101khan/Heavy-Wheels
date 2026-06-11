"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/Context/AuthContext";
import { useToast } from "@/Context/ToastContext";
import { useLanguage } from "@/Context/LanguageContext";
import { normalizeApiError, userApi } from "@/lib/api";

const BIO_MAX = 300;

export default function ProfileForm() {
  const { isAuthenticated, loading, setUser } = useAuth();
  const toast = useToast();
  const { t } = useLanguage();
  const [profile, setProfile] = useState(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [bio, setBio] = useState("");
  const [avatarFile, setAvatarFile] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState("");
  const [welcome, setWelcome] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) return;
    userApi.profile().then((res) => {
      setProfile(res.data);
      setBio(res.data?.bio || "");
    }).catch(() => {});
  }, [isAuthenticated]);

  // Onboarding banner: shown right after registration (?welcome=1).
  useEffect(() => {
    if (typeof window !== "undefined") {
      setWelcome(new URLSearchParams(window.location.search).get("welcome") === "1");
    }
  }, []);

  function onAvatarChange(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    setAvatarFile(file);
    setAvatarPreview(URL.createObjectURL(file));
  }

  async function submit(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    const formData = new FormData(event.currentTarget);

    // Build a multipart payload so the avatar file rides along with the text fields.
    const payload = new FormData();
    payload.append("name", String(formData.get("name") || ""));
    payload.append("city", String(formData.get("city") || ""));
    payload.append("address", String(formData.get("address") || ""));
    payload.append("bio", String(formData.get("bio") || ""));
    if (avatarFile) payload.append("image", avatarFile);

    try {
      const response = await userApi.updateProfileForm(payload);
      setProfile(response.data);
      setBio(response.data?.bio || "");
      setAvatarFile(null);
      setUser((current) => ({ ...current, ...response.data }));
      toast.success(t("dash.profileSettings"));
    } catch (err) {
      setError(normalizeApiError(err.payload || err));
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <p className="text-[var(--hw-text-secondary)]">{t("common.loading")}</p>;
  if (!isAuthenticated) {
    return (
      <div className="rounded-lg border border-[var(--hw-border-default)] bg-[var(--hw-bg-card)] p-8 text-center">
        <h2 className="text-xl font-black text-[var(--hw-text-primary)]">{t("dash.loginRequired")}</h2>
        <Link href="/auth/login?redirect=/dashboard/profile" className="mt-5 inline-flex h-11 items-center rounded-lg bg-[var(--hw-orange)] px-5 text-sm font-black text-[var(--hw-text-inverse)]">{t("nav.login")}</Link>
      </div>
    );
  }

  const shownAvatar = avatarPreview || profile?.avatar?.url || "";

  return (
    <section className="max-w-2xl rounded-lg border border-[var(--hw-border-default)] bg-[var(--hw-bg-card)] p-5">
      {welcome ? (
        <div className="mb-5 flex flex-col gap-2 rounded-lg border border-[var(--hw-orange)] bg-[var(--hw-soft-panel)] p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-black text-[var(--hw-text-primary)]">👋 Welcome to HeavyWheels!</p>
            <p className="mt-1 text-sm text-[var(--hw-text-secondary)]">Add a photo and a short intro so buyers trust you. You can skip and do this later.</p>
          </div>
          <Link href="/dashboard" className="shrink-0 text-center text-xs font-bold text-[var(--hw-text-muted)] hover:text-[var(--hw-orange)]">Skip for now →</Link>
        </div>
      ) : null}

      {error ? <div className="mb-5 rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm font-bold text-red-200">{error}</div> : null}

      <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
        {/* Avatar */}
        <div className="flex items-center gap-4 sm:col-span-2">
          <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[var(--hw-orange)] text-2xl font-black text-[var(--hw-text-inverse)]">
            {shownAvatar ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={shownAvatar} alt="" className="h-full w-full object-cover" />
            ) : (
              (profile?.name || "?").slice(0, 1).toUpperCase()
            )}
          </div>
          <label className="text-sm font-bold text-[var(--hw-text-secondary)]">
            Profile photo
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={onAvatarChange}
              className="mt-2 block w-full text-sm text-[var(--hw-text-secondary)] file:mr-3 file:rounded-lg file:border-0 file:bg-[var(--hw-bg-elevated)] file:px-4 file:py-2 file:text-sm file:font-bold file:text-[var(--hw-text-primary)] hover:file:border-[var(--hw-orange)]"
            />
            <span className="mt-1 block text-xs text-[var(--hw-text-muted)]">JPG, PNG, or WebP. Square works best.</span>
          </label>
        </div>

        <label className="text-sm font-bold text-[var(--hw-text-secondary)]">
          {t("form.name")}
          <input name="name" defaultValue={profile?.name || ""} required className="mt-2 h-12 w-full rounded-lg border border-[var(--hw-border-default)] bg-[var(--hw-bg-input)] px-4 text-[var(--hw-text-primary)] outline-none focus:border-[var(--hw-orange)]" />
        </label>
        <label className="text-sm font-bold text-[var(--hw-text-secondary)]">
          {t("form.city")}
          <input name="city" defaultValue={profile?.city || ""} className="mt-2 h-12 w-full rounded-lg border border-[var(--hw-border-default)] bg-[var(--hw-bg-input)] px-4 text-[var(--hw-text-primary)] outline-none focus:border-[var(--hw-orange)]" />
        </label>

        {/* Bio / About */}
        <label className="text-sm font-bold text-[var(--hw-text-secondary)] sm:col-span-2">
          About you <span className="font-normal text-[var(--hw-text-muted)]">(shown on your public profile)</span>
          <textarea
            name="bio"
            value={bio}
            onChange={(e) => setBio(e.target.value.slice(0, BIO_MAX))}
            maxLength={BIO_MAX}
            rows={3}
            placeholder="e.g. Trusted heavy-vehicle seller in Lahore. 10+ years in the business."
            className="mt-2 w-full rounded-lg border border-[var(--hw-border-default)] bg-[var(--hw-bg-input)] px-4 py-3 text-[var(--hw-text-primary)] outline-none focus:border-[var(--hw-orange)]"
          />
          <span className="mt-1 block text-right text-xs text-[var(--hw-text-muted)]">{bio.length}/{BIO_MAX}</span>
        </label>

        <label className="text-sm font-bold text-[var(--hw-text-secondary)] sm:col-span-2">
          {t("auth.address")}
          <input name="address" defaultValue={profile?.address || ""} maxLength={200} className="mt-2 h-12 w-full rounded-lg border border-[var(--hw-border-default)] bg-[var(--hw-bg-input)] px-4 text-[var(--hw-text-primary)] outline-none focus:border-[var(--hw-orange)]" placeholder="Street / area, city" />
        </label>
        <label className="text-sm font-bold text-[var(--hw-text-secondary)]">
          {t("auth.email")}
          <input value={profile?.email || ""} disabled className="mt-2 h-12 w-full rounded-lg border border-[var(--hw-border-default)] bg-[var(--hw-bg-deep)] px-4 text-[var(--hw-text-muted)]" />
        </label>
        <label className="text-sm font-bold text-[var(--hw-text-secondary)]">
          {t("auth.phone")}
          <input value={profile?.phone || ""} disabled className="mt-2 h-12 w-full rounded-lg border border-[var(--hw-border-default)] bg-[var(--hw-bg-deep)] px-4 text-[var(--hw-text-muted)]" />
        </label>

        <div className="flex flex-col gap-3 sm:col-span-2 sm:flex-row sm:items-center">
          <button disabled={saving} className="h-12 grow rounded-lg bg-[var(--hw-orange)] text-sm font-black text-[var(--hw-text-inverse)] disabled:opacity-60">
            {saving ? t("form.saving") : t("form.save")}
          </button>
          {profile?._id ? (
            <Link href={`/sellers/${profile._id}`} className="inline-flex h-12 items-center justify-center rounded-lg border border-[var(--hw-border-strong)] px-5 text-sm font-bold text-[var(--hw-text-primary)] hover:border-[var(--hw-orange)]">
              View public profile
            </Link>
          ) : null}
        </div>
      </form>
    </section>
  );
}
