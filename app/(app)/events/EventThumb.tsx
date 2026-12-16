// EventThumb.tsx
import { CalendarDays } from "lucide-react";

interface Props {
  src: string | null;
  alt: string;
  className?: string;
}

export default function EventThumb({ src, alt, className = "" }: Props) {
  return src ? (
    <img
      src={src}
      alt={alt}
      width={96}
      height={96}
      className={`${className} object-cover`}
    />
  ) : (
    <div className={`${className} grid place-items-center bg-slate-300`} aria-hidden="true">
      <CalendarDays className="text-primary lg:hidden" />
    </div>
  );
}
