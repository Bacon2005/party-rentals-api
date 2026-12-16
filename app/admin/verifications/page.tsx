import { Suspense } from "react";
import { CheckCircle2, ImageIcon, Info, LockKeyhole, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { connection } from "next/server";
import { getReviewQueue } from "@/lib/admin-review";
import { IdentityHeading } from "@/components/identity";
import styles from "@/components/identity.module.css";
import { RefreshStatus } from "@/components/refresh-status";
import { ReviewForm, CleanupForm } from "./review-form";

const dateTime = new Intl.DateTimeFormat("en-PH", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Manila",
});

async function Content() {
  await connection();
  const { rows, cleanup } = await getReviewQueue();
  return (
    <>
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--line)] pb-5">
        <IdentityHeading status="queue" />
        <RefreshStatus label="Refresh Queue" />
      </header>
      {cleanup.length > 0 && (
        <section className="space-y-3 rounded-2xl border border-[var(--line)] p-4">
          <h2 className="flex items-center gap-2 text-lg font-bold">
            <TriangleAlert className="shrink-0 text-[var(--danger)]" size={20} aria-hidden="true" />
            Image deletion needs attention
          </h2>
          <p>These decisions were saved. Retry deletion to remove the ID photos.</p>
          {cleanup.map((s) => (
            <div key={s.id} className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--line)] pt-3">
              <p>
                <strong className="capitalize">{s.status}</strong>
                {s.reviewedAt && <time className="ml-2 text-[var(--muted)]" dateTime={s.reviewedAt}>{dateTime.format(new Date(s.reviewedAt))}</time>}
              </p>
              <CleanupForm id={s.id} />
            </div>
          ))}
        </section>
      )}
      {rows.length === 0 ? (
        <div className="grid justify-items-center gap-3 py-12 text-center">
          <CheckCircle2 size={40} className="text-primary" aria-hidden="true" />
          <h2 className="text-xl font-bold">No pending submissions</h2>
          <p className="text-[var(--muted)]">New ID submissions will appear here for review.</p>
        </div>
      ) : (
        <div className="space-y-3">
          <p className="flex gap-2 rounded-lg bg-[var(--tint)] px-3 py-2.5 text-sm font-medium text-violet-900 dark:text-violet-200">
            <Info size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
            Compare the name and birth date with the account and check that the photo is clear.
            For student IDs without a birth date, use the account date of birth.
          </p>
          <p className="flex gap-2 text-sm text-[var(--muted)]">
            <LockKeyhole size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
            Do not copy or download IDs. Image links expire after 60 seconds. Refresh the queue for new links.
            This review does not include a selfie or liveness check.
          </p>
        </div>
      )}
      {rows.map((row, index) => {
        const details = (
          <>
            <h2 className="text-lg font-bold">Submission #{String(index + 1).padStart(3, "0")}</h2>
            <dl className="mt-3 grid gap-x-4 gap-y-3 border-b border-[var(--line)] pb-4 text-sm sm:grid-cols-3">
              <div>
                <dt className="text-[var(--muted)]">Account name</dt>
                <dd className="mt-1 font-semibold">{row.name}</dd>
              </div>
              <div>
                <dt className="text-[var(--muted)]">Date of birth</dt>
                <dd className="mt-1 font-semibold tabular-nums">{row.dob}</dd>
              </div>
              <div>
                <dt className="text-[var(--muted)]">Submitted (PHT)</dt>
                <dd className="mt-1 font-semibold"><time dateTime={row.createdAt}>{dateTime.format(new Date(row.createdAt))}</time></dd>
              </div>
            </dl>
            <p className="mt-4 flex items-center gap-2 text-sm font-semibold">
              <ImageIcon size={18} className="shrink-0 text-primary" aria-hidden="true" />
              {row.idType === "government" ? "Government ID" : "Student ID"} photo
            </p>
          </>
        );
        return (
          <article key={row.id} className="rounded-2xl border border-[var(--line)] p-4 sm:p-5">
            {row.signedUrl ? (
              <ReviewForm id={row.id} imageUrl={row.signedUrl}>
                {details}
              </ReviewForm>
            ) : (
              <div>
                {details}
                <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-background p-4">
                  {row.uploaded ? (
                    <>
                      <p role="alert">The image link is unavailable. Refresh before reviewing this ID.</p>
                      <RefreshStatus label="Refresh Queue" />
                    </>
                  ) : (
                    <>
                      <p>This upload is incomplete. Review is unavailable until it finishes.</p>
                      <CleanupForm id={row.id} incomplete />
                    </>
                  )}
                </div>
              </div>
            )}
          </article>
        );
      })}
      <footer className="flex flex-wrap items-center justify-between gap-4">
        <Link href="/dashboard" className={styles.primary}>Back to Dashboard</Link>
        {(rows.length > 0 || cleanup.length > 0) && (
          <p className="max-w-lg text-sm text-[var(--muted)]">
            Showing up to 50 pending submissions and 50 deletion retries, oldest first.
            Refresh after review to load the next batch.
          </p>
        )}
      </footer>
    </>
  );
}

export default function Page() {
  return (
    <main className="mx-auto max-w-6xl p-3 sm:p-6 lg:py-10">
      <div className={`${styles.surface} space-y-5 rounded-3xl p-3 sm:p-6 lg:p-8`}>
        <Suspense fallback={<p role="status">Loading review queue…</p>}>
          <Content />
        </Suspense>
      </div>
    </main>
  );
}
