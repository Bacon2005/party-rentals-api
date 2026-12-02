"use client";

import Image from "next/image";
import { usePathname } from "next/navigation";
import { AuthCard } from "./auth-card";
import { LoginHero } from "./login/login-form";
import { SignUpHero } from "./sign-up/sign-up-form";
import PARTYLINK_LOGO from "@/components/assets/images/Name.png";

export function AuthShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isSignUp = pathname.startsWith("/sign-up");

  return (
    // login: photo on the left. sign-up: photo on the right.
    <div
      className={`flex min-h-dvh ${isSignUp ? "flex-row-reverse" : "flex-row"}`}
    >
      {isSignUp ? <SignUpHero /> : <LoginHero />}

      <section className="relative flex w-full items-center justify-center overflow-hidden p-4 lg:w-1/2">
        <div className="relative z-10 w-full max-w-md">
          <Image
            src={PARTYLINK_LOGO}
            alt="PartyLink"
            width={290}
            priority
            className="ml-8 h-auto"
          />
          <AuthCard />
          {/* pages render nothing; they exist so the routes (and URL) exist */}
          {children}
        </div>
      </section>
    </div>
  );
}
