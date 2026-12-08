<div align="center">

<img src="components/assets/images/Name.png" alt="Party Link logo" width="210" />

# Party Link

### Event Booking and Management System

**A web dashboard for event hosts and the shared backend for the Party Link mobile app.**

![Next.js](https://img.shields.io/badge/Next.js-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Expo](https://img.shields.io/badge/Expo-000020?style=for-the-badge&logo=expo&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-16875D?style=for-the-badge&logo=supabase&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?style=for-the-badge&logo=postgresql&logoColor=white)

[Mobile App Repository](https://github.com/jirstenchan/party-rentals-app)

</div>

---

## 📖 Overview

Party Link connects event hosts with guests who want to book tickets or reserve tables. Hosts use the web dashboard to review reservations and payment proofs, track attendance, and see booking and revenue totals. Guests use the mobile app to discover events, manage reservations, and show their confirmed ticket QR codes at the entrance.

## 👥 User Roles and Responsibilities

| Role                   | Responsibilities                                                                                                                                                                                                                          |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Guest**              | Confirm an email address, submit an ID for review, and browse published events. Verified guests can book tickets and tables, submit payment proof, and open a confirmed ticket's QR code in **My Tickets**.                               |
| **Host**               | Accept the host agreement after guest verification. Use the mobile app to create events and scan tickets. Use the web dashboard to review bookings, manage guest arrivals, export guest lists, and view sales and attendance information. |
| **Verification Admin** | Review government or student IDs, approve or reject submissions, and retry failed image deletions. An authorized operator grants review access through the separate `is_admin` flag.                                                      |

---

## 🏗️ System Architecture

The web dashboard and API run in the same Next.js project. The Expo app lives in a separate repository and calls the API for events, bookings, payments, and check-in. Supabase Auth provides the sessions used by both clients.

| Component                | Technology                              | Responsibility                                                           |
| ------------------------ | --------------------------------------- | ------------------------------------------------------------------------ |
| Web dashboard            | Next.js, React, Tailwind CSS            | Event and booking management, charts, guest lists, and ID review         |
| Mobile app               | Expo and React Native                   | Event discovery, reservations, ticket QR display, and host scanning      |
| API                      | Next.js Route Handlers, TypeScript, Zod | Request validation, access checks, and shared booking and check-in logic |
| Database                 | Supabase PostgreSQL and Drizzle ORM     | Profiles, events, reservations, payment proofs, and attendance records   |
| Authentication and files | Supabase Auth and Storage               | Email verification, sessions, image storage, and private ID submissions  |
| Booking notifications    | Expo Push Service                       | Sends hosts' approval or denial decisions to registered mobile devices   |

## 🛠️ Technology Stack

- The **web and API** use Next.js App Router, React, TypeScript, Tailwind CSS, and Zod.
- **Data and identity** use Supabase PostgreSQL, Drizzle ORM, and Supabase Auth.
- The **dashboard and exports** use Recharts for charts and ExcelJS for guest-list workbooks.
- The **mobile app** uses Expo, React Native, and Expo Camera.

---

## 📋 Business Rules

1. **Account verification.** Signup requires an adult date of birth, consent, and email confirmation. An approved ID promotes the account to `verified_guest`. Accepting the host agreement promotes a verified guest to `verified_host`.
2. **Event capacity and ticket sales.** Reservations are accepted for published events within the available capacity. Ticket sales also follow each ticket type's configured sale dates.
3. **Booking and payment.** Free tickets confirm immediately. Paid bookings start as pending. The guest pays the host directly and uploads proof for review. A paid table hold expires after 15 minutes if proof is still missing.
4. **Ticket check-in.** Each confirmed ticket's QR contains the UUID of the purchased reservation item. Only the host of the matching event can check it in. The first successful scan marks the guest **Arrived** on the web guest list. Repeat scans return the original scan time.
5. **Table attendance.** Guests can save names on confirmed table reservations. Hosts can mark a table **Not arrived**, **Partially arrived**, or **All guests arrived**.
6. **ID review.** ID images live in private Storage. An authorized reviewer sees them through a short-lived signed URL. Completed reviews trigger image deletion, with retries available for failed cleanup.

---

## 📐 Technical Diagrams

Save diagram images in `docs_images/` beside this README, then uncomment the image Markdown below each heading.

### Business Process Flowchart

<!-- ![Party Link business process flowchart](docs_images/flowchart.png) -->

### System Architecture Diagram

<!-- ![Party Link system architecture diagram](docs_images/systemarchitecture.png) -->

### Entity Relationship Diagram

<!-- ![Party Link entity relationship diagram](docs_images/image_erd.png) -->

---

## 🚀 Getting Started

Use Node.js 24, npm, and a Supabase project with the baseline Party Link database and Storage setup. The migrations in this repository extend that baseline.

```bash
git clone https://github.com/Bacon2005/party-rentals-api.git
cd party-rentals-api
npm ci
cp .env.example .env
```

Set the values in your local `.env` using [`.env.example`](.env.example).

| Variable                               | Purpose                                                   |
| -------------------------------------- | --------------------------------------------------------- |
| `NEXT_PUBLIC_SUPABASE_URL`             | Supabase project URL                                      |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase publishable key for Auth                         |
| `SUPABASE_SERVICE_ROLE_KEY`            | Server-only key used for ID review and Storage operations |
| `NEXT_PUBLIC_SITE_URL`                 | Web origin, such as `http://localhost:3000`               |
| `DATABASE_URL`                         | PostgreSQL connection string for Drizzle                  |

Apply the [Supabase SQL migrations](supabase/migrations) in timestamp order through your established migration workflow. The SQL files define Supabase Auth triggers, access policies, and private ID storage. Apply the ticket scan timestamp migration before deploying the QR check-in API.

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Set the mobile app's `EXPO_PUBLIC_API_URL` to the web API origin when testing both clients together.

<details>
<summary>Supabase Auth and ID review setup</summary>

1. Enable email confirmation in Supabase Auth. Configure an eight-character minimum password, six-digit email OTPs, a 600-second expiry, and a resend interval of at least 60 seconds. Keep Auth rate limits enabled.
2. In the **Confirm signup** email template, display `{{ .Token }}` so users can enter the code on `/verify-email`. Set the Auth Site URL to your web origin and configure custom SMTP for reliable email delivery.
3. Create and confirm the intended admin account, then set that profile's `is_admin` flag in the Supabase SQL Editor.

   ```sql
   select id, email from auth.users where email = 'replace-with-admin@example.com';
   update public.profiles
   set is_admin = true
   where id = 'REPLACE-WITH-CONFIRMED-USER-UUID'::uuid;
   ```

4. Submit a government or student ID at `/verify-identity`. The private `id-submissions` bucket accepts JPEG, PNG, or WebP images up to 5 MiB. Authorized admins review submissions at `/admin/verifications`.

The identity migrations check that existing profiles have matching Supabase Auth users. If the migration reports orphan profiles, reconcile those records before retrying.

Run the retention script daily from a trusted environment. It expires pending submissions older than 30 days and retries failed image deletions.

```bash
node --env-file=.env scripts/purge-id-submissions.mjs
```

</details>

### Development Checks

| Command                  | Purpose                                                          |
| ------------------------ | ---------------------------------------------------------------- |
| `npm run typecheck`      | Check TypeScript types                                           |
| `npm run lint`           | Run the repository's scoped Biome lint check                     |
| `npm run test:dashboard` | Test dashboard totals, booking decisions, and guest-list exports |
| `npm run test:kyc`       | Test signup, email verification, and ID-review flows             |
| `npm run build`          | Compile the production web app and API                           |

For local PostgreSQL migration and access-control tests, run `powershell -NoProfile -File scripts/test-kyc-db.ps1` with PostgreSQL CLI tools on PATH.

### Vercel Deployment

Set the environment variables above for the target Supabase project and use the public HTTPS origin for `NEXT_PUBLIC_SITE_URL`. Point the mobile app's `EXPO_PUBLIC_API_URL` at the Vercel deployment to test against the hosted backend.

---

## 👥 Development Team

| Role                | Member           |
| ------------------- | ---------------- |
| Project Manager     | Jirsten Chan     |
| Fullstack Developer | Tyrone Niere     |
| UI/UX Designer      | Christine Arenal |
