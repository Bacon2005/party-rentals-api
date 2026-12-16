"use client";

import { useEffect, useRef, useSyncExternalStore, type ReactNode } from "react";

const compact = "(width < 64rem)";
function subscribe(notify: () => void) {
  const media = window.matchMedia(compact);
  media.addEventListener("change", notify);
  return () => media.removeEventListener("change", notify);
}

// Keep the desktop preview, but only interrupt browsing on a phone after a
// selection or a direct link to a specific record.
export function DetailsPanel({ label, requested, onClose, children }: {
  label: string;
  requested: boolean;
  onClose: () => void;
  children: ReactNode;
}) {
  const small = useSyncExternalStore(subscribe, () => window.matchMedia(compact).matches, () => false);
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    dialog.showModal();
    return () => dialog.close();
  }, [small, requested]);

  if (!small) return <div className="hidden min-w-0 wrap-anywhere lg:block">{children}</div>;
  if (!requested) return null;
  return (
    <dialog
      ref={ref}
      aria-label={label}
      onCancel={(event) => { if (event.target === event.currentTarget) onClose(); }}
      onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}
      className="m-auto max-h-[92dvh] w-[calc(100%-1.5rem)] max-w-md overflow-y-auto overscroll-contain rounded-xl bg-cards p-0 text-dashboard wrap-anywhere backdrop:bg-black/50"
    >
      {children}
    </dialog>
  );
}
