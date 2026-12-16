"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  CalendarCheck,
  CalendarDays,
  Home,
  Menu,
  X,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
} from "lucide-react";
import GroupName from "@/components/assets/images/Name.png";
import { ThemePicker } from "@/components/theme-picker";
import styles from "./sidebar.module.css";

const links = [
  { href: "/dashboard", label: "Dashboard", icon: Home },
  { href: "/events", label: "Events", icon: CalendarDays },
  { href: "/bookings", label: "Bookings", icon: CalendarCheck },
  { href: "/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function MobileMenu() {
  const menu = useRef<HTMLDialogElement>(null);

  async function close() {
    const dialog = menu.current;
    if (!dialog?.open || dialog.hasAttribute("data-closing")) return;
    dialog.setAttribute("data-closing", "");
    // Keep the native modal and its backdrop in place until the exit finishes.
    await Promise.allSettled(dialog.getAnimations().map((animation) => animation.finished));
    if (dialog.hasAttribute("data-closing")) {
      dialog.close();
      dialog.removeAttribute("data-closing");
    }
  }

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 64rem)");
    const reset = () => {
      menu.current?.close();
      menu.current?.removeAttribute("data-closing");
    };
    desktop.addEventListener("change", reset);
    return () => desktop.removeEventListener("change", reset);
  }, []);

  return (
    <>
      <button type="button" aria-label="Open navigation" aria-haspopup="dialog"
        onClick={() => menu.current?.showModal()}
        className="grid size-11 shrink-0 place-items-center rounded-lg text-foreground active:bg-cards lg:hidden">
        <Menu size={23} />
      </button>
      {/* biome-ignore lint/a11y/useKeyWithClickEvents: backdrop clicks mirror native Escape via onCancel and the keyboard-accessible close button. */}
      <dialog ref={menu} aria-label="Main navigation"
        className={`${styles.drawer} m-0 h-dvh max-h-dvh w-72 max-w-[86vw] bg-sidebar-background p-0`}
        onCancel={(e) => { e.preventDefault(); void close(); }}
        onClick={(e) => { if (e.target === e.currentTarget) void close(); }}>
        <Sidebar onDismiss={close} />
      </dialog>
    </>
  );
}

export function Sidebar({ onDismiss }: { onDismiss?: () => void }) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);

  // labels stay in the DOM for screen readers, just visually hidden when collapsed
  const label = (text: string) => (
    <span
      className={`whitespace-nowrap transition-opacity duration-200 ${
        collapsed ? "opacity-0" : "opacity-100"
      }`}
    >
      {text}
    </span>
  );

  return (
    <aside
      className={`shrink-0 flex-col overflow-x-hidden overflow-y-auto bg-sidebar-background px-3 py-6 transition-[width] duration-300 ease-out motion-reduce:transition-none ${
        onDismiss ? "flex h-full w-full" : collapsed ? "hidden w-18 lg:flex" : "hidden w-60 lg:flex"
      }`}
    >
      {/* top row: Name + toggle */}
      <div
        className={`mb-8 flex items-center ${
          collapsed ? "justify-center" : "justify-between pl-1"
        }`}
      >
        {!collapsed && (
          <Link
            href="/dashboard"
            onClick={onDismiss}
            tabIndex={collapsed ? -1 : 0}
            aria-hidden={collapsed}
            className={`transition-opacity duration-200 ${
              collapsed ? "pointer-events-none w-0 opacity-0" : "opacity-100"
            }`}
          >
            <Image
              src={GroupName}
              alt="PartyLink"
              className="h-auto w-32"
              priority
            />
          </Link>
        )}
        <button
          type="button"
          onClick={onDismiss ?? (() => setCollapsed((c) => !c))}
          aria-label={onDismiss ? "Close navigation" : collapsed ? "Open sidebar" : "Close sidebar"}
          aria-expanded={onDismiss ? undefined : !collapsed}
          className="grid size-11 place-items-center rounded-lg text-neutral-400 hover:cursor-pointer hover:bg-white/5 hover:text-white lg:size-9"
        >
          {onDismiss ? <X size={22} /> : collapsed ? (
            <PanelLeftOpen className="size-5" />
          ) : (
            <PanelLeftClose className="size-5" />
          )}
        </button>
      </div>

      <nav className="flex flex-col gap-2">
        {links.map(({ href, label: text, icon: Icon }) => {
          const active = pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              onClick={onDismiss}
              title={collapsed ? text : undefined}
              aria-current={active ? "page" : undefined}
              className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors max-lg:min-h-12 max-lg:text-base ${
                active
                  ? "bg-active text-white"
                  : "text-neutral-400 hover:bg-white/5 hover:text-white"
              }`}
            >
              <Icon className="size-5 shrink-0" />
              {label(text)}
            </Link>
          );
        })}
      </nav>

      <ThemePicker collapsed={collapsed} />
    </aside>
  );
}
