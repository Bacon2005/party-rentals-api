import { SignUpForm } from "./sign-up-form";
import styles from "../auth.module.css";

export const metadata = { title: "Create an account | Party Link" };

export default function Page() {
  return <div className={styles.formView}><SignUpForm /></div>;
}
