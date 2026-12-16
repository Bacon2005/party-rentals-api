"use client";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import styles from "./identity.module.css";

export function RefreshStatus({ label = "Refresh Status" }: { label?: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      className={styles.secondary}
      onClick={() => start(() => router.refresh())}
    >
      {pending ? "Refreshing…" : label}
    </button>
  );
}
