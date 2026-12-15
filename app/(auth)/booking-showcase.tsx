import Image from "next/image";
import { Ticket } from "lucide-react";
import signUpPhoto from "@/components/assets/images/signup_image.png";
import loginPhoto from "@/components/assets/images/loginImage.jpg";
import styles from "./auth.module.css";

export function BookingShowcase() {
  return (
    <aside className={styles.showcase} aria-hidden="true">
      <div className={styles.bookingScene}>
        <div className={styles.loginPhoto}>
          <Image src={loginPhoto} alt="" fill sizes="(min-width: 960px) 50vw, 1px" />
        </div>
        <div className={`ss-stage ${styles.bookingStage}`}>
          <div className={styles.bookingCard}>
            <div>
              <p className={styles.bookingLabel}>Ticket booked</p>
              <p className={styles.bookingName}>Early Birds</p>
              <p className={styles.bookingLabel}>1 guest · Sat, 9:30 PM</p>
            </div>
            <span className={styles.bookingStatus}>Completed</span>
          </div>
          <div className={styles.bookingCard}>
            <div>
              <p className={styles.bookingLabel}>Table booked</p>
              <p className={styles.bookingName}>VIP TABLE 4</p>
              <p className={styles.bookingLabel}>6 guests · Sat, 9:30 PM</p>
            </div>
            <span className={styles.bookingStatus}>Completed</span>
          </div>
          <div className={`${styles.bookingCard} ${styles.bookingTotal}`}>
            <span className={styles.bookingIcon}>
              <Ticket />
            </span>
            <div>
              <p className={styles.bookingName}>12</p>
              <p className={styles.bookingLabel}>Total Bookings</p>
            </div>
          </div>
        </div>
        <div className={styles.showcaseCopy}>
          <p>
            Find your people.
            <br />
            Own the night.
          </p>
          <p>Get ready to party and link up.</p>
        </div>
      </div>
      <div className={styles.signUpPhoto}>
        <Image
          src={signUpPhoto}
          alt=""
          fill
          sizes="(min-width: 960px) 50vw, 1px"
        />
      </div>
    </aside>
  );
}
