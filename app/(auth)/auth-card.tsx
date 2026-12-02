"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import partyLinkLogo from "@/components/assets/images/Name.png";
import { LoginForm } from "./login/login-form";
import { SignUpForm } from "./sign-up/sign-up-form";

function useHeight<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [height, setHeight] = useState<number>();

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setHeight(el.offsetHeight));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return [ref, height] as const;
}

export function AuthCard({ isSignUp }: { isSignUp: boolean }) {
  const [loginRef, loginH] = useHeight<HTMLDivElement>();
  const [signUpRef, signUpH] = useHeight<HTMLDivElement>();
  const height = isSignUp ? signUpH : loginH;

  return (
    <section className="flex min-h-dvh flex-col justify-center">
      <div
        style={{ height }}
        className="relative grid overflow-hidden transition-[height] duration-300 ease-out motion-reduce:transition-none"
      >
        <Panel panelRef={loginRef} active={!isSignUp} side="right">
          <LoginForm />
        </Panel>
        <Panel panelRef={signUpRef} active={isSignUp} side="left">
          <SignUpForm />
        </Panel>
      </div>
    </section>
  );
}

function Panel({
  panelRef,
  active,
  side,
  children,
}: {
  panelRef: React.Ref<HTMLDivElement>;
  active: boolean;
  side: "left" | "right";
  children: React.ReactNode;
}) {
  return (
    <div
      ref={panelRef}
      inert={!active}
      aria-hidden={!active}
      className={`top-0 col-start-1 row-start-1 w-full self-start px-4 py-[clamp(1rem,3dvh,2rem)] transition-opacity duration-200 ease-out motion-reduce:transition-none sm:px-8 lg:w-1/2 ${
        side === "right" ? "right-0 justify-self-end" : "left-0 justify-self-start"
      } ${
        active
          ? "relative opacity-100 delay-150 lg:delay-[450ms]"
          : "pointer-events-none absolute opacity-0"
      }`}
    >
      <div className="mx-auto w-full max-w-md">
        <Image
          src={partyLinkLogo}
          alt="PartyLink"
          width={290}
          priority
          className="h-auto w-56 max-w-full sm:w-[290px]"
        />
        {children}
      </div>
    </div>
  );
}
