import type { ComponentProps } from "react";
import type { LucideIcon } from "lucide-react";
import styles from "./auth.module.css";

type AuthInputProps = ComponentProps<"input"> & { icon: LucideIcon };

export function AuthInput({ icon: Icon, ...props }: AuthInputProps) {
  return (
    <div className={styles.fieldControl}>
      <Icon size={18} aria-hidden="true" />
      <input {...props} />
    </div>
  );
}
