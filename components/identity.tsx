import { IdCard, ShieldAlert, ShieldCheck, ShieldEllipsis, Shield } from "lucide-react";
import Link from "next/link";
import styles from "./identity.module.css";

export function IdentityIcon({ status }: { status: string }) {
  const Icon = status === "verified" ? ShieldCheck
    : status === "failed" ? ShieldAlert
    : status === "pending" ? ShieldEllipsis
    : status === "queue" ? IdCard : Shield;
  return (
    <span className={styles.icon}>
      <Icon size={32} strokeWidth={2.4} aria-hidden="true" />
    </span>
  );
}

export function IdentityBadge({ status }: { status: string }) {
  const [label, color] = status === "verified"
    ? ["Verified", "bg-[var(--tint)] text-primary"]
    : status === "pending"
      ? ["Pending", "bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200"]
      : status === "failed"
        ? ["Rejected", "bg-rose-50 text-rose-800 dark:bg-rose-950 dark:text-rose-200"]
        : ["Not verified", "bg-background text-[var(--muted)]"];
  return (
    <span className={`inline-flex rounded-full px-3 py-0.5 text-[0.8125rem] font-semibold leading-5 ${color}`}>
      {label}
    </span>
  );
}

export function IdentityHeading({ status }: { status: string }) {
  return (
    <div className="flex items-center gap-4">
      <IdentityIcon status={status} />
      <div>
        <Link href="/dashboard" className="text-sm font-semibold text-primary hover:underline">
          Party Link
        </Link>
        <h1 className="text-[1.375rem] leading-tight font-bold tracking-tight sm:text-2xl">
          {status === "queue" ? "ID Review Queue" : "ID Verification"}
        </h1>
      </div>
    </div>
  );
}
