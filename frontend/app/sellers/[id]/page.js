import Link from "next/link";
import Image from "next/image";
import VehicleCard from "@/components/vehicles/VehicleCard";
import PartCard from "@/components/parts/PartCard";
import PlanBadge from "@/components/marketing/PlanBadge";
import ProfileContact from "@/components/vehicles/ProfileContact";
import { planBorderStyle } from "@/components/marketing/PlanAdornments";
import { getPlanMeta, isPaidPlan } from "@/lib/plans";
import { API_BASE_URL } from "@/lib/api";
import { cityLabel } from "@/lib/constants";
import { getT, getLang } from "@/lib/i18n-server";

export const revalidate = 60;

async function getSeller(id) {
  try {
    const response = await fetch(`${API_BASE_URL}/users/${id}`, { next: { revalidate: 60 } });
    if (!response.ok) throw new Error("Failed");
    return response.json();
  } catch {
    return { data: null };
  }
}

function Tick({ ok, label, okText, noText }) {
  return (
    <span className="flex items-center justify-between text-sm">
      <span className="text-[var(--hw-text-secondary)]">{label}</span>
      <span className={ok ? "font-black text-[var(--hw-green)]" : "text-[var(--hw-text-muted)]"}>
        {ok ? okText : noText}
      </span>
    </span>
  );
}

export default async function SellerProfilePage({ params }) {
  const { id } = await params;
  const result = await getSeller(id);
  const profile = result.data?.profile;
  const dealer = result.data?.dealer;
  const listings = result.data?.listings || [];
  const parts = result.data?.parts || [];
  const t = await getT();
  const lang = await getLang();

  if (!profile) {
    return (
      <main className="hw-container py-16">
        <div className="rounded-lg border border-dashed border-[var(--hw-border-default)] bg-[var(--hw-bg-card)] p-10 text-center">
          <h1 className="text-2xl font-black text-[var(--hw-text-primary)]">{t("sellerp.notFound")}</h1>
          <Link href="/vehicles" className="mt-5 inline-flex h-11 items-center rounded-lg bg-[var(--hw-orange)] px-5 text-sm font-black text-[var(--hw-text-inverse)]">{t("sellerp.browseListings")}</Link>
        </div>
      </main>
    );
  }

  const plan = profile.plan;
  const planMeta = getPlanMeta(plan);
  const roleLabel = profile.isVerifiedSeller ? t("listing.verifiedSeller") : profile.role === "dealer" ? t("sellerp.dealer") : t("sellerp.seller");
  const totalActive = listings.length + parts.length;

  return (
    <main className="hw-container py-10">
      <section style={planBorderStyle(plan)} className="overflow-hidden rounded-lg border border-[var(--hw-border-default)] bg-[var(--hw-bg-card)]">
        <div
          className="relative h-32 bg-[var(--hw-bg-elevated)]"
          style={isPaidPlan(plan) ? { background: `linear-gradient(120deg, color-mix(in srgb, ${planMeta.color} 35%, var(--hw-bg-elevated)), var(--hw-bg-elevated))` } : undefined}
        />
        <div className="p-6">
          <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
            <div className="flex items-center gap-4">
              <div
                className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-full text-3xl font-black text-[var(--hw-text-inverse)]"
                style={{ background: isPaidPlan(plan) ? planMeta.color : "var(--hw-orange)" }}
              >
                {profile.avatar?.url ? <Image src={profile.avatar.url} alt="" width={80} height={80} className="h-full w-full object-cover" /> : profile.name?.slice(0, 1)?.toUpperCase()}
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-xs font-black uppercase text-[var(--hw-orange)]">{roleLabel}</p>
                  <PlanBadge plan={plan} size="sm" hideFree />
                  {dealer ? (
                    <Link href={`/dealers/${dealer._id}`} className="text-xs font-bold text-[var(--hw-green)] hover:underline">
                      {dealer.isVerified ? t("sellerp.verifiedDealership") : t("sellerp.viewDealership")}
                    </Link>
                  ) : null}
                </div>
                <h1 className="mt-1 text-3xl font-black text-[var(--hw-text-primary)]">{profile.name}</h1>
                <p className="mt-1 text-sm text-[var(--hw-text-muted)]">
                  {profile.city ? `${cityLabel(profile.city, lang)} | ` : ""}{totalActive} {totalActive === 1 ? t("sellerp.activeListing") : t("sellerp.activeListings")}{profile.memberSince ? ` | ${t("sellerp.memberSince")} ${profile.memberSince}` : ""}
                </p>
              </div>
            </div>
            <div className="w-full md:w-56">
              <ProfileContact sellerId={profile._id} />
            </div>
          </div>

          {profile.bio ? (
            <p className="mt-5 max-w-2xl whitespace-pre-line text-sm text-[var(--hw-text-secondary)]">{profile.bio}</p>
          ) : null}
        </div>
      </section>

      <section className="mt-6 grid gap-5 lg:grid-cols-[1fr_320px]">
        <div className="grid gap-6">
          <div className="rounded-lg border border-[var(--hw-border-default)] bg-[var(--hw-bg-card)] p-5">
            <h2 className="text-xl font-black text-[var(--hw-text-primary)]">{t("sellerp.vehiclesForSale")}</h2>
            {listings.length ? (
              <div className="mt-5 grid gap-4 md:grid-cols-2">
                {listings.map((item) => <VehicleCard key={item._id} vehicle={item} />)}
              </div>
            ) : (
              <p className="mt-5 rounded-lg border border-dashed border-[var(--hw-border-default)] p-6 text-[var(--hw-text-secondary)]">{t("sellerp.noVehicles")}</p>
            )}
          </div>

          {parts.length ? (
            <div className="rounded-lg border border-[var(--hw-border-default)] bg-[var(--hw-bg-card)] p-5">
              <h2 className="text-xl font-black text-[var(--hw-text-primary)]">{t("sellerp.spareParts")}</h2>
              <div className="mt-5 grid gap-4 sm:grid-cols-2 md:grid-cols-3">
                {parts.map((item) => <PartCard key={item._id} part={item} />)}
              </div>
            </div>
          ) : null}
        </div>

        <aside className="h-fit rounded-lg border border-[var(--hw-border-default)] bg-[var(--hw-bg-card)] p-5">
          <h2 className="text-xl font-black text-[var(--hw-text-primary)]">{t("sellerp.trust")}</h2>
          <div className="mt-4 grid gap-3">
            <Tick ok={profile.isVerifiedSeller} label={t("listing.verifiedSeller")} okText={t("sellerp.verified")} noText={t("sellerp.notYet")} />
            <Tick ok={profile.isEmailVerified} label={t("sellerp.email")} okText={t("sellerp.verified")} noText={t("sellerp.notYet")} />
            <Tick ok={profile.isPhoneVerified} label={t("sellerp.phone")} okText={t("sellerp.verified")} noText={t("sellerp.notYet")} />
            <div className="my-1 border-t border-[var(--hw-border-default)]" />
            <span className="flex items-center justify-between text-sm">
              <span className="text-[var(--hw-text-secondary)]">{t("sellerp.plan")}</span>
              <PlanBadge plan={plan} size="sm" />
            </span>
            <span className="flex items-center justify-between text-sm">
              <span className="text-[var(--hw-text-secondary)]">{t("sellerp.totalAds")}</span>
              <span className="font-black text-[var(--hw-text-primary)]">{profile.totalAds || 0}</span>
            </span>
            {profile.memberSince ? (
              <span className="flex items-center justify-between text-sm">
                <span className="text-[var(--hw-text-secondary)]">{t("sellerp.memberSince")}</span>
                <span className="font-black text-[var(--hw-text-primary)]">{profile.memberSince}</span>
              </span>
            ) : null}
          </div>
        </aside>
      </section>
    </main>
  );
}
