import type { BookingKind, BookingStatus } from "./types";

const base =
  "inline-flex items-center justify-center whitespace-nowrap rounded-md px-2.5 py-1 text-[11px] font-medium";

const kindStyles: Record<BookingKind, string> = {
  vip: "bg-violet-100 dark:bg-violet-950 text-violet-700 dark:text-violet-300 ",
  table: "bg-sky-100 dark:bg-sky-950 text-sky-700 dark:text-sky-300 ",
  general: "bg-orange-100 dark:bg-orange-950 text-orange-700 dark:text-orange-300 ",
};

const statusStyles: Record<BookingStatus, string> = {
  Confirmed: "bg-green-100 dark:bg-green-950 text-green-700 dark:text-green-300",
  Pending: "bg-orange-100 dark:bg-orange-950 text-orange-700 dark:text-orange-300 ",
  Denied: "bg-red-100 dark:bg-red-950 text-red-700 dark:text-red-300 ",
};
export function TypeBadge({
  kind,
  label,
}: {
  kind: BookingKind;
  label: string;
}) {
  return <span className={`${base} ${kindStyles[kind]}`}>{label}</span>;
}

export function StatusBadge({
  status,
  className = "",
}: {
  status: BookingStatus;
  className?: string;
}) {
  return (
    <span className={`${base} ${statusStyles[status]} ${className}`}>
      {status}
    </span>
  );
}
