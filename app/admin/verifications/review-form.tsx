"use client";

import { CircleAlert, ShieldCheck } from "lucide-react";
import { useActionState, useCallback, useState } from "react";
import styles from "@/components/identity.module.css";
import { RefreshStatus } from "@/components/refresh-status";
import { REJECT_REASONS } from "@/lib/id-validation";
import {
  reviewSubmission,
  retryImageDeletion,
  discardAdminUpload,
} from "./actions";

const checks = [
  "ID name matches the account",
  "Photo is readable",
  "Birth date matches the account (if shown)",
];

export function ReviewForm({
  id,
  imageUrl,
  children,
}: {
  id: string;
  imageUrl: string;
  children: React.ReactNode;
}) {
  const [state, action, pending] = useActionState(reviewSubmission, { message: "" });
  const [checked, setChecked] = useState<string[]>([]);
  const [reason, setReason] = useState("");
  const [image, setImage] = useState<{ url: string; loaded: boolean }>();
  // A fast image can finish loading before React attaches the event handlers.
  const checkImage = useCallback((node: HTMLImageElement | null) => {
    if (node?.complete) setImage({ url: imageUrl, loaded: node.naturalWidth > 0 });
  }, [imageUrl]);
  const loaded = image?.url === imageUrl && image.loaded;
  const failed = image?.url === imageUrl && !image.loaded;
  const confirmed = checked.length === checks.length && !reason;

  return (
    <form action={action} className="grid gap-5 lg:grid-cols-[minmax(0,1.75fr)_minmax(19rem,1fr)]">
      <div className="min-w-0">
        {children}
        <div className="mt-3 grid min-h-44 place-items-center overflow-hidden rounded-xl border border-[var(--line)] bg-background sm:min-h-64">
          {failed ? (
            <div className="space-y-3 p-4 text-center">
              <p role="alert">The ID image couldn’t load. Refresh the queue to try again.</p>
              <RefreshStatus label="Refresh Queue" />
            </div>
          ) : (
            /* biome-ignore lint/performance/noImgElement: private ID images must bypass Next image optimization and its persistent cache. */
            <img
              ref={checkImage}
              key={imageUrl}
              src={imageUrl}
              alt="Submitted ID for manual review"
              referrerPolicy="no-referrer"
              className="max-h-96 w-full object-contain"
              onLoad={() => setImage({ url: imageUrl, loaded: true })}
              onError={() => setImage({ url: imageUrl, loaded: false })}
            />
          )}
        </div>
      </div>
      <div className="flex min-w-0 flex-col gap-5 border-t border-[var(--line)] pt-5 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-5">
        <input type="hidden" name="submissionId" value={id} />
        {confirmed && <input type="hidden" name="confirmReview" value="on" />}
        <fieldset className="min-w-0" disabled={pending || !loaded}>
          <legend className="flex items-center gap-2 text-base font-bold">
            <ShieldCheck size={23} className="shrink-0 text-primary" aria-hidden="true" />
            Verification Checklist
          </legend>
          <p className="mt-2 mb-1 text-sm text-[var(--muted)]">Confirm all three before approving.</p>
          {checks.map((check) => (
            <label key={check} className="flex min-h-10 cursor-pointer items-start gap-2.5 py-2.5 text-sm">
              <input
                type="checkbox"
                className="mt-px size-[1.125rem] shrink-0 cursor-pointer accent-form-button"
                checked={checked.includes(check)}
                onChange={(event) => setChecked(event.target.checked
                  ? [...checked, check]
                  : checked.filter((item) => item !== check))}
              />
              {check}
            </label>
          ))}
        </fieldset>
        <div className="border-t border-[var(--line)] pt-4">
          <h3 className="flex items-center gap-2 text-base font-bold">
            <CircleAlert className="shrink-0 text-[var(--danger)]" size={20} aria-hidden="true" />
            Reject Submission
          </h3>
          <label className="mt-3 block text-sm text-[var(--muted)]">
            Rejection reason
            <select
              value={reason}
              disabled={pending || !loaded}
              onChange={(event) => setReason(event.target.value)}
              name={reason ? "reason" : undefined}
              className={`${styles.field} text-foreground`}
            >
              <option value="">Select a reason</option>
              {REJECT_REASONS.map((r) => <option key={r} value={r}>{r}</option>)}
            </select>
          </label>
        </div>
        <div className="mt-auto space-y-3">
          {state.message && <p role="status" className="text-sm">{state.message}</p>}
          <div className="grid grid-cols-2 gap-3">
            <button
              type="submit"
              name="decision"
              value="rejected"
              disabled={pending || !loaded || !reason}
              className={styles.secondary}
            >
              {pending && reason ? "Saving…" : "Reject"}
            </button>
            <button
              type="submit"
              name="decision"
              value="approved"
              disabled={pending || !loaded || !confirmed}
              className={styles.primary}
            >
              {pending && !reason ? "Saving…" : "Approve"}
            </button>
          </div>
        </div>
      </div>
    </form>
  );
}

export function CleanupForm({
  id,
  incomplete = false,
}: {
  id: string;
  incomplete?: boolean;
}) {
  const [state, action, pending] = useActionState(
    incomplete ? discardAdminUpload : retryImageDeletion,
    { message: "" },
  );
  return (
    <form action={action} className="space-y-2">
      <input type="hidden" name="submissionId" value={id} />
      <button
        type="submit"
        disabled={pending}
        className={styles.secondary}
      >
        {pending ? "Working…" : incomplete
          ? "Discard interrupted upload (after 10 min)"
          : "Retry image deletion"}
      </button>
      {state.message && <p role="status">{state.message}</p>}
    </form>
  );
}
