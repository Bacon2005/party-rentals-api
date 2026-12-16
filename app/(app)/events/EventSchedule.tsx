import { CalendarDays } from "lucide-react";
import { formatEventDateTime, formatEventRange } from "./format";

export function EventSchedule({ start, end }: { start: string; end: string }) {
  return (
    <div className="event-schedule space-y-1">
      <div className="event-range hidden items-start gap-1.5">
        <CalendarDays aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
        {formatEventRange(start, end)}
      </div>
      <div>
        <span className="font-medium">Starts</span>{" "}
        <time dateTime={start}>{formatEventDateTime(start)}</time>
      </div>
      <div>
        <span className="font-medium">Ends</span>{" "}
        <time dateTime={end}>{formatEventDateTime(end)}</time>
      </div>
    </div>
  );
}
