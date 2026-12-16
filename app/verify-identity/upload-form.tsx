"use client";

import { LockKeyhole, Upload } from "lucide-react";
import { useActionState } from "react";
import styles from "@/components/identity.module.css";
import { uploadId, discardInterruptedUpload } from "./actions";

export function UploadForm() {
  const [state, action, pending] = useActionState(uploadId, { message: "" });
  return (
    <form action={action} className="flex flex-col gap-4">
      <p className="text-[var(--muted)]">
        Send a clear photo of the front of your ID. Keep your name and photo
        visible. You can cover your ID number.
      </p>
      <label className="text-sm font-semibold">
        ID type
        <select name="idType" required className={styles.field}>
          <option value="government">Government ID</option>
          <option value="student">Student ID</option>
        </select>
      </label>
      <div>
        <label htmlFor="image" className="text-sm font-semibold">Front of ID</label>
        <input
          id="image"
          name="image"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          required
          aria-describedby="image-format"
          className={`${styles.field} file:mr-3 file:cursor-pointer file:rounded-md file:bg-[var(--tint)] file:px-3 file:py-1 file:text-sm file:font-semibold file:text-primary`}
        />
        <p id="image-format" className="mt-1.5 text-sm text-[var(--muted)]">
          JPEG, PNG or WebP up to 5 MB
        </p>
      </div>
      <p className="flex gap-2 text-sm text-[var(--muted)]">
        <LockKeyhole size={17} className="mt-0.5 shrink-0 text-primary" aria-hidden="true" />
        Only the admin team reviews your photo. We delete it right after review.
      </p>
      {state.message && <p role="alert" className="text-[var(--danger)]">{state.message}</p>}
      <button type="submit" disabled={pending} className={styles.primary}>
        <Upload size={17} aria-hidden="true" />
        {pending ? "Uploading…" : "Submit ID for Review"}
      </button>
    </form>
  );
}

export function DiscardUploadForm({ id }: { id: string }) {
  const [state, action, pending] = useActionState(discardInterruptedUpload, {
    message: "",
  });
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="submissionId" value={id} />
      <p>Your upload didn’t finish. After 10 minutes you can discard it and try again.</p>
      <button type="submit" disabled={pending} className={styles.secondary}>
        {pending ? "Discarding…" : "Discard Interrupted Upload"}
      </button>
      {state.message && <p role="status">{state.message}</p>}
    </form>
  );
}
