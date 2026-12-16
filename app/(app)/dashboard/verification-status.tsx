import { ChevronRight, ExternalLink, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { connection } from "next/server";
import { IdentityBadge, IdentityIcon } from "@/components/identity";
import styles from "@/components/identity.module.css";
import { getProfile } from "@/lib/auth";
import { VERIFIED_MEANING } from "@/lib/kyc-copy";

export async function VerificationStatus() {
  await connection();
  const profile = await getProfile();
  if (!profile) return null;
  const guest = profile.tier === "verified_guest";
  const verified = profile.identityStatus === "verified";
  return (
    <section
      aria-label="Account verification"
      className={`${styles.surface} @container rounded-xl p-4 sm:p-5 ${verified ? "max-lg:px-3 max-lg:py-1" : ""}`}
    >
      {verified && (
        <div className="flex flex-wrap items-center justify-between gap-x-3 text-sm lg:hidden">
          <Link href={guest ? "/become-host" : "/verify-identity"}
            aria-label={guest ? "Become a Host" : "View ID Verification"}
            className="flex items-center gap-2 font-semibold capitalize">
            <ShieldCheck size={20} className="text-primary" aria-hidden="true" />
            {guest ? "Become a Host" : profile.tier.replaceAll("_", " ")}
            <ChevronRight size={15} className="text-dashboard-text" aria-hidden="true" />
          </Link>
          {profile.isAdmin && (
            <Link href="/admin/verifications" className="flex items-center font-semibold text-primary">
              Review IDs
            </Link>
          )}
        </div>
      )}
      <div className={`flex flex-col gap-4 @[52rem]:flex-row @[52rem]:items-center @[52rem]:justify-between ${verified ? "max-lg:hidden" : ""}`}>
        <div className="flex items-center gap-4 max-sm:items-start">
          <IdentityIcon status={profile.identityStatus} />
          <div className="space-y-1.5 text-sm text-[var(--muted)]">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <span>Tier: <strong className="text-foreground capitalize">{profile.tier.replaceAll("_", " ")}</strong></span>
              <span className="flex basis-full items-center gap-1.5 @sm:basis-auto">
                <span aria-hidden="true" className="hidden @sm:inline">·</span>
                ID status: <IdentityBadge status={profile.identityStatus} />
              </span>
            </div>
            <p>{VERIFIED_MEANING}</p>
          </div>
        </div>
        <div className="flex shrink-0 flex-wrap gap-3 @sm:pl-18 @[52rem]:pl-0">
          <Link href={guest ? "/become-host" : "/verify-identity"} className={`${styles.primary} grow`}>
            {guest ? "Become a Host" : "View ID Verification"}
            <ExternalLink aria-hidden="true" size={16} />
          </Link>
          {profile.isAdmin && (
            <Link href="/admin/verifications" className={`${styles.secondary} grow`}>
              Review IDs
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}
