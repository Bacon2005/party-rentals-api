"use client";
import Image from "next/image";
import Link from "next/link";
import { Lock, Mail, Ticket } from "lucide-react";
import { useActionState } from "react";
import { authenticate } from "./actions";
import PARTYLINK_LOGO from "@/components/assets/images/Name.png";
import LOGIN_IMG from "@/components/assets/images/login_image.png";

export function LoginForm() {
  const [state, action, pending] = useActionState(authenticate, {
    message: "",
    email: "",
  });

  return (
    <div className="flex w-full max-w-md flex-col">
      <div className="mt-16">
        <h1 className="text-4xl font-bold text-[#0a1f4d]">Welcome back!</h1>
        <p className="mt-2 text-neutral-700">
          Please log in to your account to continue.
        </p>
      </div>

      <form action={action} className="mt-8 flex w-full flex-col gap-5">
        <div className="flex flex-col gap-2">
          <label htmlFor="login-email" className="text-sm font-bold">
            Email
          </label>
          <div className="flex h-12 items-center gap-3 rounded-xl border border-neutral-700 bg-white/60 px-4 transition focus-within:border-[#6d2ef5] focus-within:ring-2 focus-within:ring-[#6d2ef5]/30">
            <Mail
              aria-hidden="true"
              className="h-5 w-5 shrink-0 text-neutral-400"
            />
            <input
              id="login-email"
              name="email"
              type="email"
              defaultValue={state.email}
              placeholder="Enter your email address"
              required
              className="w-full bg-transparent text-sm outline-none placeholder:text-neutral-400"
            />
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <label htmlFor="login-password" className="text-sm font-bold">
            Password
          </label>
          <div className="flex h-12 items-center gap-3 rounded-xl border border-neutral-700 bg-white/60 px-4 transition focus-within:border-[#6d2ef5] focus-within:ring-2 focus-within:ring-[#6d2ef5]/30">
            <Lock
              aria-hidden="true"
              className="h-5 w-5 shrink-0 text-neutral-400"
            />
            <input
              id="login-password"
              name="password"
              type="password"
              placeholder="Enter your password"
              required
              className="w-full bg-transparent text-sm outline-none placeholder:text-neutral-400"
            />
          </div>
          <Link
            href="/forgot-password"
            className="w-fit text-xs font-medium text-[#6d2ef5] hover:underline"
          >
            Forgot Password?
          </Link>
        </div>

        {state.message && (
          <p className="text-sm text-red-700 dark:text-red-300">
            {state.message}
          </p>
        )}

        <button
          type="submit"
          name="intent"
          value="signin"
          disabled={pending}
          className="h-12 rounded-lg bg-[#6d2ef5] px-4 text-sm font-semibold text-white transition hover:cursor-pointer hover:bg-[#5b22d9] disabled:opacity-50"
        >
          {pending ? "Please wait" : "Sign In"}
        </button>
      </form>

      <p className="mt-10 text-center text-sm">
        Don&apos;t have an account?{" "}
        <Link
          href="/sign-up"
          scroll={false}
          className="font-semibold text-[#6d2ef5] hover:underline"
        >
          Sign Up
        </Link>
      </p>
    </div>
  );
}

export function LoginHero() {
  return (
    <aside className="relative hidden w-1/2 shrink-0 overflow-hidden rounded-r-[2.5rem] bg-gradient-to-br from-[#1a0b3d] via-[#4b1fa8] to-[#0b0420] lg:flex lg:flex-col lg:justify-end lg:p-10">
      <Image src={LOGIN_IMG} alt="" fill priority className="object-cover" />

      <div className="absolute left-10 top-16 w-72 rotate-[-8deg] rounded-2xl bg-white p-5 shadow-xl">
        <p className="text-sm font-medium text-neutral-500">Ticket Booked</p>
        <p className="text-2xl font-bold">Early Birds</p>
        <p className="text-sm font-medium text-neutral-500">
          1 guest - Sat 9:30 PM
        </p>
        <span className="mt-2 inline-block rounded-full bg-green-200 px-6 py-0.5 text-xs font-bold text-green-800">
          Completed
        </span>
      </div>

      <div className="absolute left-48 top-44 w-80 rotate-10 rounded-2xl bg-white p-5 shadow-2xl">
        <p className="text-sm font-medium text-neutral-500">Table Booked</p>
        <p className="text-3xl font-extrabold">VIP TABLE 4</p>
        <p className="text-sm font-medium text-neutral-500">
          6 guests - Sat 9:30 PM
        </p>
        <span className="mt-2 inline-block rounded-full bg-green-200 px-6 py-0.5 text-xs font-bold text-green-800">
          Completed
        </span>
      </div>

      <div className="absolute left-10 top-96 flex w-80 rotate-[-4deg] items-center gap-4 rounded-2xl bg-white p-5 shadow-xl">
        <div className="flex h-16 w-16 items-center justify-center rounded-xl bg-violet-100 text-[#6d2ef5]">
          <Ticket aria-hidden="true" className="h-8 w-8" />
        </div>
        <div>
          <p className="text-3xl font-bold">12</p>
          <p className="text-sm font-medium text-neutral-500">Total Bookings</p>
        </div>
      </div>

      <div className="relative text-white">
        <h2 className="text-5xl font-bold leading-tight">
          Find your people.
          <br />
          Own the night.
        </h2>
        <p className="mt-3 font-semibold">Get ready to party and link up</p>
      </div>
    </aside>
  );
}
