"use client";

import Link from "next/link";
import { ArrowRight, CalendarDays, Lock, Mail, User } from "lucide-react";
import { useActionState } from "react";
import { DataCollectionConsent } from "@/components/data-collection-consent";
import { AuthInput } from "../auth-input";
import { signUp } from "./actions";
import styles from "../auth.module.css";

export function SignUpForm() {
  const [state, action, pending] = useActionState(signUp, {
    message: "",
    name: "",
    email: "",
    dateOfBirth: "",
  });

  return (
    <>
      <h1 className={styles.title}>Create an account</h1>
      <p className={styles.intro}>Use your email address to get started.</p>

      <form action={action} className={styles.form} aria-busy={pending}>
        <div className={styles.fieldPair}>
          <div className={styles.field}>
            <label htmlFor="signup-name">Name</label>
            <AuthInput
              icon={User}
              id="signup-name"
              name="name"
              type="text"
              autoComplete="name"
              defaultValue={state.name}
              required
            />
          </div>
          <div className={styles.field}>
            <label htmlFor="signup-email">Email address</label>
            <AuthInput
              icon={Mail}
              id="signup-email"
              name="email"
              type="email"
              autoComplete="email"
              defaultValue={state.email}
              required
            />
          </div>
        </div>

        <div className={styles.field}>
          <label htmlFor="dateOfBirth">Date of birth</label>
          <AuthInput
            icon={CalendarDays}
            id="dateOfBirth"
            name="dateOfBirth"
            type="date"
            autoComplete="bday"
            aria-describedby="signup-age"
            defaultValue={state.dateOfBirth}
            required
          />
          <p id="signup-age" className={styles.hint}>You must be 18 or older.</p>
        </div>

        <div className={styles.field}>
          <label htmlFor="signup-password">Password</label>
          <AuthInput
            icon={Lock}
            id="signup-password"
            name="password"
            type="password"
            autoComplete="new-password"
            aria-describedby="signup-password-hint"
            minLength={8}
            required
          />
          <p id="signup-password-hint" className={styles.hint}>At least 8 characters.</p>
        </div>

        <div className={styles.field}>
          <label htmlFor="signup-confirm-password">Confirm password</label>
          <AuthInput
            icon={Lock}
            id="signup-confirm-password"
            name="confirmPassword"
            type="password"
            autoComplete="new-password"
            minLength={8}
            required
          />
        </div>

        <div className={styles.consent}><DataCollectionConsent /></div>

        {state.message && <p role="alert" className={styles.error}>{state.message}</p>}

        <button
          type="submit"
          name="intent"
          value="signup"
          disabled={pending}
          className={styles.submit}
        >
          {pending ? "Creating account…" : "Create account"}
          <ArrowRight size={18} aria-hidden="true" />
        </button>
      </form>

      <p className={styles.switchPrompt}>
        Already have an account? <Link href="/login">Sign in</Link>
      </p>
    </>
  );
}
