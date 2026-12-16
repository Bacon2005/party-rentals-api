// format.ts
const TZ = "Asia/Manila";

const eventDateTime = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
  timeZone: TZ,
});

export const formatEventDateTime = (iso: string) =>
  eventDateTime.format(new Date(iso));

// Browser and server Intl versions use different spacing around the range dash and AM/PM.
export const formatEventRange = (start: string, end: string) =>
  eventDateTime.formatRange(new Date(start), new Date(end)).replace(/\s+/g, " ");

// ISO string -> "YYYY-MM-DDTHH:mm" in Manila time (for <input type="datetime-local">)
export function toInputValue(iso: string) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date(iso));
  const get = (t: string) => parts.find((p) => p.type === t)!.value;
  return `${get("year")}-${get("month")}-${get("day")}T${get("hour")}:${get("minute")}`;
}

// "YYYY-MM-DDTHH:mm" (Manila time) -> ISO string
export const fromInputValue = (v: string) =>
  new Date(`${v}:00+08:00`).toISOString();
