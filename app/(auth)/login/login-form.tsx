"use client";

import Link from "next/link";
import { ArrowRight, Lock, Mail } from "lucide-react";
import { useActionState } from "react";
import { AuthInput } from "../auth-input";
import { authenticate } from "./actions";
import styles from "../auth.module.css";

export function LoginForm() {
  const [state, action, pending] = useActionState(authenticate, {
    message: "",
    email: "",
  });

  return (
    <>
      <h1 className={styles.title}>Welcome back!</h1>
      <p className={styles.intro}>Sign in to your Party Link account.</p>

      <form action={action} className={styles.form} aria-busy={pending}>
        <div className={styles.field}>
          <label htmlFor="login-email">Email address</label>
          <AuthInput
            icon={Mail}
            id="login-email"
            name="email"
            type="email"
            autoComplete="email"
            defaultValue={state.email}
            required
          />
        </div>
        <div className={styles.field}>
          <label htmlFor="login-password">Password</label>
          <AuthInput
            icon={Lock}
            id="login-password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
          />
        </div>

        {state.message && <p role="alert" className={styles.error}>{state.message}</p>}

        <button
          type="submit"
          name="intent"
          value="signin"
          disabled={pending}
          className={styles.submit}
        >
          {pending ? "Signing in…" : "Sign in"}
          <ArrowRight size={18} aria-hidden="true" />
        </button>
      </form>

      <p className={styles.switchPrompt}>
        New to Party Link? <Link href="/sign-up">Create an account</Link>
      </p>
    </>
  );
}
