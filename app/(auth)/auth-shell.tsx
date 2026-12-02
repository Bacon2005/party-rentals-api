"use client";

import { usePathname } from "next/navigation";
import { AuthCard } from "./auth-card";
import { LoginHero } from "./login/login-form";
import { SignUpHero } from "./sign-up/sign-up-form";
import styles from "./auth-transition.module.css";

export function AuthShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isSignUp = pathname.startsWith("/sign-up");

  return (
    <div className="relative isolate min-h-dvh overflow-x-clip">
      <AuthCard isSignUp={isSignUp} />
      <aside
        aria-hidden="true"
        className={`pointer-events-none absolute inset-y-0 left-0 z-10 hidden w-1/2 overflow-hidden lg:block ${styles.hero} ${isSignUp ? styles.heroOnRight : ""}`}
      >
        <LoginHero />
        <div className={`absolute inset-0 ${styles.signUpImage}`}>
          <SignUpHero />
        </div>
      </aside>
      {children}
    </div>
  );
}
