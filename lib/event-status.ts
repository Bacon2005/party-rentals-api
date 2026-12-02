export type EventStatus = "Upcoming" | "Ongoing" | "Completed";

export function getEventStatus(
  start: Date,
  end: Date,
  now: Date,
): EventStatus {
  if (now < start) return "Upcoming";
  if (now > end) return "Completed";
  return "Ongoing";
}
