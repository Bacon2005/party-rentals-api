import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { getProfile } from "@/lib/auth";
import { getLatestSubmission } from "@/lib/id-storage";
import { isAdult } from "@/lib/age";
import { VERIFIED_MEANING } from "@/lib/kyc-copy";
import { IdentityBadge, IdentityHeading } from "@/components/identity";
import styles from "@/components/identity.module.css";
import { RefreshStatus } from "@/components/refresh-status";
import { UploadForm, DiscardUploadForm } from "./upload-form";

async function Content() {
  await connection();
  const profile = await getProfile();
  if (!profile) redirect("/login");
  const latest = await getLatestSubmission(profile.id);
  const status = profile.identityStatus;
  const canBecomeHost = status === "verified" && profile.tier === "verified_guest";
  return (
    <>
      <header className="space-y-4 border-b border-[var(--line)] pb-5">
        <IdentityHeading status={status} />
        <p className="text-[var(--muted)]">{VERIFIED_MEANING}</p>
      </header>
      <div className="space-y-3 py-5">
        <div role="status" className="flex items-center gap-2 font-semibold">
          Status: <IdentityBadge status={status} />
        </div>
        {status === "verified" ? (
          <p>Your ID review is complete.</p>
        ) : status === "pending" ? (
          latest && !latest.uploaded_at ? (
            <DiscardUploadForm id={latest.id} />
          ) : (
            <p>Our team is reviewing your ID. Refresh your status to check for a decision.</p>
          )
        ) : !profile.dateOfBirth || !isAdult(profile.dateOfBirth) ? (
          <p>
            You must be at least 18 to verify your ID. Contact the administrator
            if your date of birth is missing or incorrect.
          </p>
        ) : (
          <>
            {status === "failed" && (
              <p className="text-[var(--danger)]">
                {latest?.reject_reason
                  ? `Reason for rejection: ${latest.reject_reason}.`
                  : "Your previous submission was rejected."}{" "}
                You can submit another photo below.
              </p>
            )}
            <UploadForm />
          </>
        )}
      </div>
      <footer className="flex flex-wrap justify-center gap-3 pt-1 max-[30rem]:flex-col sm:gap-5">
        {canBecomeHost && <Link href="/become-host" className={`${styles.primary} w-full`}>Become a Host</Link>}
        <Link href="/dashboard" className={status === "verified" && !canBecomeHost ? styles.primary : styles.secondary}>
          Back to Dashboard
        </Link>
        <RefreshStatus />
      </footer>
    </>
  );
}

export default function Page() {
  return (
    <main className="grid min-h-dvh place-items-center p-3 sm:p-6">
      <section className={`${styles.surface} w-full min-w-0 max-w-lg rounded-3xl p-5 sm:p-7`}>
        <Suspense fallback={<p role="status">Loading status…</p>}>
          <Content />
        </Suspense>
      </section>
    </main>
  );
}
