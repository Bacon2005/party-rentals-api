"use client";

import {
  Calendar,
  CreditCard,
  Copy,
  Mail,
  Banknote,
  Ticket,
  Trash2,
  Users,
  Hash,
  X,
} from "lucide-react";
import { useRef, type ReactNode } from "react";
import type { Booking } from "./types";
import { formatBookingGuests } from "./toBookings";
import { StatusBadge } from "./Badges";
import Image from "next/image";
import noProfile from "@/components/assets/images/no-profile.jpg";

interface Props {
  booking: Booking;
  busy?: boolean;
  onClose: () => void;
  onSendConfirmation?: (b: Booking) => void;
  onCancel?: (b: Booking) => void;
}

function Row({
  icon,
  label,
  value,
}: {
  icon: ReactNode;
  label: string;
  value: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 py-1.5 text-xs">
      <span className="flex shrink-0 items-center gap-2 text-slate-500 ">
        {icon}
        {label}
      </span>
      <span className="min-w-0 flex-[1_1_6rem] text-right font-medium text-slate-900">{value}</span>
    </div>
  );
}

function ReferenceNumber({ reference }: { reference: Booking["paymentReference"] }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 py-1.5">
      <span className="flex items-center gap-2 text-slate-500">
        <Hash size={14} aria-hidden="true" />
        Reference Number
      </span>
      {reference ? (
        <bdi className="min-w-0 select-all font-mono font-semibold text-dashboard wrap-anywhere">
          {reference}
        </bdi>
      ) : (
        <span className="text-slate-500">Not provided</span>
      )}
    </div>
  );
}

export default function BookingDetails({
  booking: b,
  busy = false,
  onClose,
  onSendConfirmation,
  onCancel,
}: Props) {
  const ic = 14;
  const locked = busy || b.status !== "Pending";
  const payment = useRef<HTMLDialogElement>(null);

  return (
    <>
      <aside className="rounded-xl bg-white p-5 shadow-lg border-border-color border ">
        <div className="detail-heading flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900 max-lg:text-lg">
            Booking Details
          </h2>
          <button
            onClick={onClose}
            aria-label="Close details"
            className="text-violet-600 dark:text-violet-300"
          >
            <X size={18} />
          </button>
        </div>

        <div className="my-4 flex gap-3 border-b border-slate-200 pb-4 ">
          <div className="h-10 w-10 shrink-0 rounded-full bg-slate-300">
            {b.profileUrl ? (
              <Image
                src={b.profileUrl}
                width={96}
                height={96}
                alt={b.name}
                className="h-10 w-10 rounded-full object-cover"
              />
            ) : (
              <Image
                src={noProfile}
                width={96}
                height={96}
                alt={b.name}
                className="h-10 w-10 rounded-full object-cover"
              />
            )}
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-bold text-slate-900 ">
                {b.name}
              </span>
              <StatusBadge status={b.status} className="px-2 py-1" />
            </div>
            <p className="mt-1 text-[11px] leading-snug text-slate-500">
              {b.email}
              <span className={b.phone === "—" ? "max-lg:hidden" : ""}><br />{b.phone}</span>
            </p>
          </div>
        </div>

        <h3 className="mb-2 text-xs font-bold text-slate-900 ">
          Booking Information
        </h3>
        <Row icon={<Calendar size={ic} />} label="Event" value={b.event} />
        <Row icon={<Ticket size={ic} />} label="Booking Type" value={b.type} />
        <Row
          icon={<Users size={ic} />}
          label="Number of Guests"
          value={formatBookingGuests(b)}
        />
        <Row
          icon={<CreditCard size={ic} />}
          label="Amount Paid"
          value={`₱${b.amount.toLocaleString()}`}
        />
        <Row
          icon={<Calendar size={ic} />}
          label="Booking Date"
          value={`${b.bookingDate} · ${b.bookingTime}`}
        />
        <div className="text-xs">
          <ReferenceNumber reference={b.paymentReference} />
        </div>

        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="flex items-center gap-2 text-slate-500 ">
            <Ticket size={ic} />
            Booking ID
          </span>
          <span className="flex min-w-0 max-w-full items-center justify-between gap-2 rounded-md bg-slate-100 px-2.5 py-2 font-medium text-slate-900 ">
            <span>#{b.id}</span>
            <button
              aria-label="Copy booking ID"
              onClick={() => navigator.clipboard?.writeText(`#${b.id}`)}
            >
              <Copy size={14} />
            </button>
          </span>
        </div>

        <hr className="my-4 border-slate-200 " />
        <h3 className="mb-2 text-xs font-bold text-slate-900 ">Actions</h3>
        <div className="flex flex-col gap-2">
          <button
            onClick={() => payment.current?.showModal()}
            className="flex items-center justify-center gap-2 rounded-lg bg-violet-600 py-2.5 text-xs font-semibold text-white hover:bg-violet-700"
          >
            <Banknote size={14} /> See Payment
          </button>
          <button
            onClick={() => onSendConfirmation?.(b)}
            disabled={locked}
            className="flex items-center justify-center gap-2 rounded-lg border border-violet-500 bg-violet-50 dark:bg-violet-950 py-2.5 text-xs font-semibold text-violet-600 dark:text-violet-300 hover:bg-violet-100 dark:hover:bg-violet-900 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Mail size={14} /> {busy ? "Sending..." : "Send Confirmation"}
          </button>
          <button
            onClick={() => onCancel?.(b)}
            disabled={locked}
            className="flex items-center justify-center gap-2 rounded-lg border border-red-500 bg-red-50 dark:bg-red-950 py-2.5 text-xs font-semibold text-red-600 dark:text-red-300 hover:bg-red-100 dark:hover:bg-red-900 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Trash2 size={14} /> Deny Booking
          </button>
        </div>
      </aside>
      <dialog
        ref={payment}
        aria-labelledby="payment-proof-title"
        className="m-auto max-h-[92dvh] w-[calc(100%-1.5rem)] max-w-2xl overflow-y-auto overscroll-contain rounded-xl bg-white p-0 text-dashboard backdrop:bg-black/60"
        onClick={(e) => { if (e.currentTarget === e.target) e.currentTarget.close(); }}
      >
        <section className="relative p-5">
          <button
            onClick={() => payment.current?.close()}
            aria-label="Close payment proof"
            className="absolute right-3 top-3 rounded-full p-1 text-slate-500 hover:bg-slate-100"
          >
            <X size={18} />
          </button>
          <h2
            id="payment-proof-title"
            className="mb-4 pr-8 text-base font-semibold text-slate-900"
          >
            {b.name}&apos;s Payment Screenshot
          </h2>
          <div className="mb-4 rounded-lg bg-background px-3 py-1 text-sm">
            <ReferenceNumber reference={b.paymentReference} />
          </div>
          {b.screenshotUrl ? (
            <img
              src={b.screenshotUrl}
              loading="lazy"
              alt={`${b.name}'s payment screenshot`}
              className="mx-auto max-h-[75vh] w-full rounded-lg border border-slate-200 object-contain"
            />
          ) : (
            <p className="py-12 text-center text-sm text-slate-500">
              No payment screenshot has been submitted.
            </p>
          )}
          <dl className="grid grid-cols-2 gap-2 text-sm">
            <dt className="text-zinc-500">Item</dt>
            <dd className="font-medium capitalize">
              {b.event} (₱{b.amount})
            </dd>
            <dt className="text-zinc-500">Guests</dt>
            <dd className="font-medium">{formatBookingGuests(b)}</dd>
            <dt className="text-zinc-500">Status</dt>
            <dd className="font-medium capitalize">{b.status}</dd>
          </dl>
        </section>
      </dialog>
    </>
  );
}
