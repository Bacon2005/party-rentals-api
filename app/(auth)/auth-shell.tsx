import Image from "next/image";
import Link from "next/link";
import partyLinkLogo from "@/components/assets/images/Name.png";
import { AuthTransition } from "./auth-transition";
import { BookingShowcase } from "./booking-showcase";
import styles from "./auth.module.css";

export function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <AuthTransition>
      <div className={styles.account}>
        <div className={styles.accountContent}>
          <header className={styles.brand} data-auth-wordmark>
            <Image src={partyLinkLogo} alt="Party Link" width={290} />
          </header>
          <main>{children}</main>
        </div>
        <footer className={styles.footer}>
          <nav aria-label="Policies">
            <Link href="/terms">Terms</Link>
            <Link href="/privacy">Privacy</Link>
          </nav>
        </footer>
      </div>
      <BookingShowcase />
    </AuthTransition>
  );
}
