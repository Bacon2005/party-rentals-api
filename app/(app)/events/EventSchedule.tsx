import { formatEventDateTime } from "./format";

export function EventSchedule({ start, end }: { start: string; end: string }) {
  return (
    <div className="space-y-1">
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
