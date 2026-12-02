import Link from "next/link";

export function DataCollectionConsent() {
  return (
    <label className="flex items-start gap-2 text-sm">
      <input type="checkbox" name="acceptTerms" required className="mt-1" />
      <span>
        I agree to the{" "}
        <Link href="/privacy#data-collection" target="_blank" rel="noopener noreferrer" className="underline">
          data collection notice
        </Link>
        ,{" "}
        <Link href="/terms" target="_blank" rel="noopener noreferrer" className="underline">
          terms
        </Link>
        , and{" "}
        <Link href="/privacy" target="_blank" rel="noopener noreferrer" className="underline">
          privacy notice
        </Link>{" "}
        (2026-01).
      </span>
    </label>
  );
}
