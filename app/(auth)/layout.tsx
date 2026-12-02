import { AuthShell } from "./auth-shell";
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";

async function RedirectIfLoggedIn() {
  await connection();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (user) redirect("/dashboard");
  return null;
}

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <main className="h-dvh overflow-hidden bg-white">
      <Suspense fallback={null}>
        <RedirectIfLoggedIn />
      </Suspense>
      <AuthShell>{children}</AuthShell>
    </main>
  );
}
