"use client";
import Image from "next/image";
import Link from "next/link";
import { Calendar, Lock, Mail, User } from "lucide-react";
import { useActionState } from "react";
import { signUp } from "./actions";
import { DataCollectionConsent } from "@/components/data-collection-consent";
// 🖼️ Put the neon "I didn't text you, tequila did" photo here
import SIGNUP_IMAGE from "@/components/assets/images/signup_image.png";

const fieldBox =
  "flex h-12 items-center gap-3 rounded-xl border border-neutral-700 bg-white/60 px-4 transition focus-within:border-[#6d2ef5] focus-within:ring-2 focus-within:ring-[#6d2ef5]/30";
const fieldInput =
  "w-full bg-transparent text-sm outline-none placeholder:text-neutral-400";
const fieldIcon = "h-5 w-5 shrink-0 text-neutral-400";

export function SignUpForm() {
  const [state, action, pending] = useActionState(signUp, {
    message: "",
    name: "",
    email: "",
    dateOfBirth: "",
  });

  return (
    <div className="flex w-full max-w-md flex-col">
      <div className="mt-8">
        <h1 className="text-4xl font-bold text-[#0a1f4d]">Create Account</h1>
        <p className="mt-2 text-neutral-700">
          Create your own account to get started.
        </p>
      </div>

      <form action={action} className="mt-8 flex w-full flex-col gap-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-2">
            <label htmlFor="signup-name" className="text-sm font-bold">
              Name
            </label>
            <div className={fieldBox}>
              <User aria-hidden="true" className={fieldIcon} />
              <input
                id="signup-name"
                name="name"
                type="text"
                defaultValue={state.name}
                placeholder="Enter Your Name"
                autoComplete="off"
                required
                className={fieldInput}
              />
            </div>
          </div>
          <div className="flex flex-col gap-2">
            <label htmlFor="signup-email" className="text-sm font-bold">
              Email
            </label>
            <div className={fieldBox}>
              <Mail aria-hidden="true" className={fieldIcon} />
              <input
                id="signup-email"
                name="email"
                type="email"
                defaultValue={state.email}
                placeholder="Enter Your Email"
                autoComplete="off"
                required
                className={fieldInput}
              />
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <label htmlFor="dateOfBirth" className="text-sm font-bold">
            Date of Birth
          </label>
          <div className={fieldBox}>
            <Calendar aria-hidden="true" className={fieldIcon} />
            <input
              id="dateOfBirth"
              name="dateOfBirth"
              type="date"
              required
              autoComplete="bday"
              defaultValue={state.dateOfBirth}
              className={`${fieldInput} [&::-webkit-calendar-picker-indicator]:cursor-pointer`}
            />
          </div>
          <p className="text-xs text-neutral-500">You must be 18 or older.</p>
        </div>

        <div className="flex flex-col gap-2">
          <label htmlFor="signup-password" className="text-sm font-bold">
            Password
          </label>
          <div className={fieldBox}>
            <Lock aria-hidden="true" className={fieldIcon} />
            <input
              id="signup-password"
              name="password"
              type="password"
              placeholder="Password 8 or more Characters"
              autoComplete="new-password"
              minLength={8}
              required
              className={fieldInput}
            />
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <label
            htmlFor="signup-confirm-password"
            className="text-sm font-bold"
          >
            Confirm Password
          </label>
          <div className={fieldBox}>
            <Lock aria-hidden="true" className={fieldIcon} />
            <input
              id="signup-confirm-password"
              name="confirmPassword"
              type="password"
              placeholder="Confirm Password"
              autoComplete="new-password"
              minLength={8}
              required
              className={fieldInput}
            />
          </div>
        </div>

        <DataCollectionConsent />

        {state.message && (
          <p role="alert" className="text-sm text-red-700 dark:text-red-300">
            {state.message}
          </p>
        )}

        <button
          type="submit"
          name="intent"
          value="signup"
          disabled={pending}
          className="h-12 rounded-lg bg-[#6d2ef5] px-4 text-sm font-semibold text-white transition hover:cursor-pointer hover:bg-[#5b22d9] disabled:opacity-50"
        >
          {pending ? "Please wait" : "Sign Up"}
        </button>
      </form>

      <p className="mt-8 text-center text-sm">
        Already have an account?{" "}
        <Link
          href="/login"
          scroll={false}
          className="font-semibold text-[#6d2ef5] hover:underline"
        >
          Log in
        </Link>
      </p>
    </div>
  );
}

/** Right-hand photo panel for the sign-up page (hidden below lg). */
export function SignUpHero() {
  return (
    <aside className="relative hidden w-1/2 shrink-0 overflow-hidden rounded-l-[2.5rem] lg:block">
      <Image src={SIGNUP_IMAGE} alt="" fill priority className="object-cover" />
    </aside>
  );
}
