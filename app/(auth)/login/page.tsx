import { LoginForm } from "./login-form";
import styles from "../auth.module.css";

export const metadata = { title: "Sign in | Party Link" };

export default function Page() {
  return <div className={styles.formView}><LoginForm /></div>;
}
