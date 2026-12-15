"use client";

import { usePathname } from "next/navigation";
import { useLayoutEffect, useRef, useState } from "react";
import styles from "./auth.module.css";

function readDuration(styles: CSSStyleDeclaration, property: string) {
  const value = styles.getPropertyValue(property).trim();
  return Number.parseFloat(value) * (value.endsWith("ms") ? 1 : 1000);
}

export function AuthTransition({ children }: { children: React.ReactNode }) {
  const mode = usePathname() === "/sign-up" ? "sign-up" : "sign-in";
  const [navigation, setNavigation] = useState({ mode, hasSwitched: false });
  const shellRef = useRef<HTMLDivElement>(null);
  const wordmarkTop = useRef<number | null>(null);
  const wordmarkMotion = useRef<Animation | null>(null);
  const wordmarkFade = useRef<Animation | null>(null);

  if (navigation.mode !== mode) {
    setNavigation({ mode, hasSwitched: true });
  }

  useLayoutEffect(() => {
    const shell = shellRef.current;
    const wordmark = shell?.querySelector<HTMLElement>("[data-auth-wordmark]");
    if (!shell || !wordmark) return;

    const previousTop = wordmarkTop.current;
    const nextTop = wordmark.offsetTop;
    wordmarkTop.current = nextTop;
    if (previousTop === null) return;

    // The account already slides horizontally. Offset just the wordmark's
    // vertical layout change when switching between forms of different heights.
    const currentStyle = getComputedStyle(wordmark);
    const transform = currentStyle.transform;
    const opacity = Number(currentStyle.opacity);
    const currentOffset = transform === "none" ? 0 : new DOMMatrixReadOnly(transform).m42;
    wordmarkMotion.current?.cancel();
    wordmarkFade.current?.cancel();
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const timing = getComputedStyle(shell);
    const revealDelay = readDuration(timing, "--auth-reveal-delay");
    const revealDuration = readDuration(timing, "--auth-reveal-duration");
    const fadeDuration = revealDelay + revealDuration;
    wordmarkFade.current = wordmark.animate(
      [
        { opacity, offset: 0, easing: "ease-in-out" },
        { opacity: 0, offset: Math.min(100, revealDelay) / fadeDuration },
        { opacity: 0, offset: revealDelay / fadeDuration, easing: "ease-in-out" },
        { opacity: 1, offset: 1 },
      ],
      { duration: fadeDuration },
    );
    wordmarkMotion.current = wordmark.animate(
      [
        { transform: `translateY(${previousTop - nextTop + currentOffset}px)` },
        { transform: "translateY(0)" },
      ],
      {
        duration: readDuration(timing, "--wordmark-duration"),
        easing: timing.getPropertyValue("--swap-easing").trim(),
      },
    );
  }, [mode]);

  useLayoutEffect(() => {
    const wordmark = shellRef.current?.querySelector<HTMLElement>("[data-auth-wordmark]");
    if (!wordmark?.parentElement || !wordmark.offsetParent) return;

    const observer = new ResizeObserver(() => {
      wordmarkTop.current = wordmark.offsetTop;
    });
    observer.observe(wordmark.parentElement);
    observer.observe(wordmark.offsetParent);
    return () => {
      observer.disconnect();
      wordmarkMotion.current?.cancel();
      wordmarkFade.current?.cancel();
    };
  }, []);

  return (
    <div
      ref={shellRef}
      className={styles.shell}
      data-auth-mode={mode}
      data-auth-motion={navigation.hasSwitched || undefined}
    >
      {children}
    </div>
  );
}
