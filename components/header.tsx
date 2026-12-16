import { Suspense } from "react";
import { Bell } from "lucide-react";
import { connection } from "next/server";
import { verifyUser } from "@/lib/auth";
import { TopBarSkeleton } from "@/components/Skeletons";
import { UserDropdown } from "@/components/UserDropdown";
import { PageTitle } from "./PageTitle";
import { MobileMenu } from "./sidebar";

async function UserMenu() {
  await connection();

  const profile = await verifyUser();
  const name = profile.hostName || profile.name;
  const role = profile.role ?? "User";

  return <UserDropdown name={name} role={role} avatarUrl={profile.avatarUrl} />;
}

export function Header() {
  return (
    <header className="relative z-20 flex shrink-0 items-center justify-between gap-1 px-2 py-2 sm:px-4 lg:gap-6 lg:px-6 lg:py-4">
      <div className="flex min-w-0 items-center gap-1">
        <Suspense fallback={<div className="size-11 lg:hidden" />}>
          <MobileMenu />
        </Suspense>
        <Suspense fallback={<div className="h-7 w-32" />}>
          <PageTitle />
        </Suspense>
      </div>

      <div className="flex shrink-0 items-center sm:gap-3 lg:gap-6">
        {/* date range picker goes here later */}
        <button aria-label="Notifications" className="grid size-11 place-items-center lg:size-5">
          <span className="relative">
            <Bell className="size-5" />
            <span className="absolute -right-0.5 -top-0.5 size-2 rounded-full bg-red-500" />
          </span>
        </button>
        <Suspense fallback={<TopBarSkeleton />}>
          <UserMenu />
        </Suspense>
      </div>
    </header>
  );
}
