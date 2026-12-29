<div align="center">

# CompareX

**A Centralized Banking & Financial Product Comparison Platform**

Compare Fixed Deposits, Loans, and Credit Cards across banks — calculate real returns, EMIs, and net card rewards in one place.

<p>
  <img src="https://img.shields.io/badge/NestJS-E0234E?style=flat-square&logo=nestjs&logoColor=white" alt="NestJS" />
  <img src="https://img.shields.io/badge/React-18-10B981?style=flat-square&logo=react&logoColor=white" alt="React" />
  <img src="https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS" />
  <img src="https://img.shields.io/badge/PostgreSQL-16-4169E1?style=flat-square&logo=postgresql&logoColor=white" alt="PostgreSQL" />
  <img src="https://img.shields.io/badge/TypeORM-FE0803?style=flat-square&logo=typeorm&logoColor=white" alt="TypeORM" />
</p>

<p>
  <a href="#overview">Overview</a> •
  <a href="#module-roadmap">Roadmap</a> •
  <a href="#architecture">Architecture</a> •
  <a href="#getting-started">Getting Started</a> •
  <a href="#api-reference">API Reference</a> •
  <a href="#team">Team</a>
</p>

</div>

---

## Overview

Comparing banking products manually requires jumping across multiple bank websites to decode scattered interest rates, compounding rules, processing fees, and credit card reward caps.

**CompareX** brings these products into a single full-stack web platform where users can:
- Browse and compare **Fixed Deposits (FDs)**, **Loans**, and **Credit Cards** without mandatory signup.
- Calculate **FD maturity amounts**, **monthly EMIs & total borrowing cost**, and **net annual credit card benefits** based on personal spending.
- Get interactive explanations via an integrated **AI FAQ & Card Assistant** and jump straight to official bank pages.
- Keep rates accurate and verifiable through a role-protected **Admin Dashboard**.

---

## Module Roadmap

| ID | Module | Scope | Status |
| :--- | :--- | :--- | :---: |
| **M1** | **Auth & Role Management** | Registration, login/logout, `httpOnly` JWT cookies, `bcrypt` hashing, `USER`/`ADMIN` route guards | ![Completed](https://img.shields.io/badge/Completed-10B981?style=flat-square) |
| **M2** | **FD Comparison** | Compound maturity & interest engine, Regular/Senior Citizen rates, ranked results | ![In Progress](https://img.shields.io/badge/In_Progress-F59E0B?style=flat-square) |
| **M3** | **Loan & EMI Comparison** | Home/Personal/Vehicle EMI calculator, processing fees, total repayment ranking | ![Planned](https://img.shields.io/badge/Planned-64748B?style=flat-square) |
| **M4** | **Credit Card Matcher + AI FAQ** | Spending-based net reward matcher & grounded FAQ chatbot | ![Planned](https://img.shields.io/badge/Planned-64748B?style=flat-square) |
| **M5** | **Results & Data Visualization** | Side-by-side comparison tables, interactive bar charts, metric labels & update dates | ![Planned](https://img.shields.io/badge/Planned-64748B?style=flat-square) |
| **M6** | **Admin Data Management** | Protected CRUD panel for banks, FD/loan rates, card benefits & verification dates | ![Planned](https://img.shields.io/badge/Planned-64748B?style=flat-square) |

---

## Architecture

```mermaid
flowchart LR
    A["React + Vite Frontend<br/>(Port 5173)"] -- "Axios (httpOnly Cookie)" --> B["NestJS API & Guards<br/>(Port 3000)"]
    B -- "TypeORM" --> C[("PostgreSQL<br/>(comparex DB)")]
```

### Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend (`/frontend`)** | React, TypeScript (Vite), Tailwind CSS, React Router, Axios |
| **Backend (`/backend`)** | Node.js, NestJS (TypeScript), TypeORM, `class-validator`, Jest |
| **Database & Auth** | PostgreSQL, JWT in `httpOnly` cookies (`SameSite=Lax`), `bcrypt` |

### Project Structure

```text
comparex/
├── backend/                     # NestJS REST API (Port 3000)
│   ├── src/
│   │   ├── auth/                # Auth controller, service, DTOs, JWT & Role guards
│   │   ├── users/               # User entity & service
│   │   ├── banks/               # Bank entity & data models
│   │   ├── admin/               # Hidden admin auth, guard, CRUD, CSV & audit log
│   │   ├── fd/                  # Fixed Deposit module
│   │   └── database/seed.ts     # Environment-driven admin seeding script
│   └── .env.example             # Environment variable template
│
└── frontend/                    # React + Tailwind UI (Port 5173)
    └── src/
        ├── api/                 # Configured Axios client (withCredentials)
        ├── components/          # ProtectedRoute, AuthLayout & shared UI
        ├── context/             # AuthContext (session state)
        ├── pages/               # Login, Register, Dashboard & comparison views
        ├── types/               # TypeScript interfaces
        └── utils/               # Client-side validation helpers
```

---

## Getting Started

### Prerequisites
- **Node.js** `v20+` (tested on `v22.14.0`)
- **PostgreSQL** `v16+` running locally on port `5432`

### 1. Database & Environment Setup

Create the `comparex` database in PostgreSQL:

```powershell
psql -U postgres -c "CREATE DATABASE comparex;"
```

Copy the environment template and update your local database credentials if needed:

```powershell
Copy-Item backend\.env.example backend\.env
```

<details>
<summary><strong>View required environment variables (<code>backend/.env</code>)</strong></summary>

```env
DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASS=your_password
DB_NAME=comparex
JWT_SECRET=your_super_secret_key

# Email OTP (Gmail SMTP)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your_gmail@gmail.com
SMTP_PASS=your_16_char_gmail_app_password
MAIL_FROM=CompareX <your_gmail@gmail.com>

# Phone OTP (Firebase Authentication)
FIREBASE_PROJECT_ID=your_firebase_project_id
FIREBASE_CLIENT_EMAIL=
FIREBASE_PRIVATE_KEY=

# OTP Rules
OTP_EXPIRY_MINUTES=5
OTP_RESEND_COOLDOWN_SECONDS=45
OTP_MAX_PER_HOUR=5

# Hidden Admin Portal & Seeding (keep private)
ADMIN_BASE_PATH=
ADMIN1_EMAIL=
ADMIN1_PASSWORD=
ADMIN1_NAME=
ADMIN2_EMAIL=
ADMIN2_PASSWORD=
ADMIN2_NAME=
FRONTEND_ORIGIN=http://localhost:5173
FRONTEND_ORIGIN=http://localhost:5173
```

</details>

### 2. Configuring Gmail App Password & Firebase Phone Authentication (Real OTP Delivery)

CompareX never prints or displays OTPs in the UI, API responses, or server logs. Configure Email OTP in `backend/.env` and Phone OTP with Firebase Authentication:

#### A. Gmail App Password (Email OTPs)
1. Enable **2-Step Verification** on the Google account you want to send emails from (**Google Account -> Security -> 2-Step Verification**).
2. Create an App Password (**Google Account -> Security -> App passwords** or `https://myaccount.google.com/apppasswords`), choose **Mail** and **Windows Computer / Other**, and copy the 16-character code.
3. Add these values to `backend/.env` (no quotes needed; remove spaces from the App Password if preferred):
   ```env
   SMTP_HOST=smtp.gmail.com
   SMTP_PORT=587
   SMTP_USER=your_gmail@gmail.com
   SMTP_PASS=your_16_char_app_password
   MAIL_FROM=CompareX <your_gmail@gmail.com>
   ```

#### B. Firebase Authentication (Phone SMS OTPs in E.164 Format)
1. Open the **Firebase Console** (`https://console.firebase.google.com`) and create or select a project.
2. Go to **Authentication -> Get started -> Sign-in method** and enable **Phone**.
3. Under **Authentication -> Settings -> Authorized domains**, confirm `localhost` (and your production domain when deployed) is listed.
4. Go to **Project settings -> Your apps -> Add app (`Web`)**, copy your Firebase SDK keys into `frontend/.env` (template at `frontend/.env.example`):
   ```env
   VITE_FIREBASE_API_KEY=your_web_api_key
   VITE_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
   VITE_FIREBASE_PROJECT_ID=your-project-id
   VITE_FIREBASE_STORAGE_BUCKET=your-project.firebasestorage.app
   VITE_FIREBASE_MESSAGING_SENDER_ID=1234567890
   VITE_FIREBASE_APP_ID=1:1234567890:web:abcdef
   ```
5. Set the same `FIREBASE_PROJECT_ID` in `backend/.env` so the NestJS backend can verify Firebase Phone ID tokens via `firebase-admin` (optionally add `FIREBASE_CLIENT_EMAIL` and `FIREBASE_PRIVATE_KEY` from a Firebase Service Account JSON).
6. For automated local QA without consuming real SMS quota, you can also register test phone numbers under **Authentication -> Sign-in method -> Phone -> Phone numbers for testing** in Firebase Console.

### 3. Run the Backend (Port 3000)

Configure `ADMIN1_EMAIL`, `ADMIN1_PASSWORD`, `ADMIN2_EMAIL`, and `ADMIN2_PASSWORD` in `backend/.env` first (exactly two team admins; no hardcoded credentials exist in source), then seed the admin accounts and product tables:

```powershell
cd backend
npm install
npm run seed:admin  # Reads ADMIN1_* & ADMIN2_* from .env
npm run seed:fd     # Seeds FD banks & rate slabs
npm run seed:loans  # Seeds loan products
npm run seed:cards  # Seeds credit cards
npm run start:dev   # Starts API at http://localhost:3000
```

Run backend unit tests:

```powershell
cd backend
npm test
```

### 4. Creating the Two Team Admins & Opening the Operations Panel

The public site contains **no links, buttons, or references** to the admin panel, and the private route path is never documented publicly.
1. Set `ADMIN_BASE_PATH`, `ADMIN1_EMAIL`, `ADMIN1_PASSWORD`, `ADMIN2_EMAIL`, and `ADMIN2_PASSWORD` in `backend/.env`, along with Gmail SMTP settings (`SMTP_*`) for Email OTP verification.
2. Seed the two admin accounts from `.env` (no hardcoded credentials exist; passwords use `bcrypt` cost 12):
   ```powershell
   cd backend
   npm run seed:admin
   ```
3. Start or restart the frontend (`cd frontend && npm run dev`) so Vite picks up `ADMIN_BASE_PATH`.
4. Navigate to your configured private `ADMIN_BASE_PATH` route directly in the browser address bar when signed out from any standard `USER` account:
   - Either of the two team admins can sign in with their email (`ADMIN1_EMAIL` or `ADMIN2_EMAIL`) and password, then enter the 6-digit Email OTP sent to that email.
   - Repeated failed attempts lock for 15 minutes, and admin sessions time out after 30 minutes of inactivity.
   - Normal signed-in `USER` accounts visiting the private path and non-admin requests to `/api/admin/*` receive a plain `404`.

### 5. Run the Frontend (Port 5173)

Open a new terminal window:

```powershell
cd frontend
npm install
npm run dev         # Starts app at http://localhost:5173
```

---

## API Reference

### Authentication (`M1`)

| Method | Endpoint | Access | Description |
| :---: | :--- | :---: | :--- |
| `POST` | `/auth/register/request-otp` | Public | Validate signup details and send 6-digit OTP to chosen email or phone |
| `POST` | `/auth/register` | Public | Verify signup OTP, create `USER` account, and set `access_token` cookie |
| `POST` | `/auth/login` | Public | Verify credentials and issue `httpOnly` `access_token` cookie (optional 30-day session) |
| `POST` | `/auth/password/request-otp` | Public | Send password-reset OTP to email or phone (generic response regardless of existence) |
| `POST` | `/auth/password/verify-otp` | Public | Verify password-reset OTP before changing password |
| `POST` | `/auth/password/reset` | Public | Consume reset OTP and update password |
| `POST` | `/auth/verify/request-otp` | Protected | Send account verification OTP to email or E.164 phone |
| `POST` | `/auth/verify/confirm` | Protected | Verify OTP and mark email or phone verified on account |
| `POST` | `/auth/logout` | Public | Clear the `access_token` authentication cookie |
| `GET` | `/auth/me` | Protected | Return the currently authenticated user profile |

<details>
<summary><strong>Seeded Local Admin Setup</strong></summary>

Admin credentials are never hardcoded. Set `ADMIN1_EMAIL`, `ADMIN1_PASSWORD`, `ADMIN2_EMAIL`, and `ADMIN2_PASSWORD` in `backend/.env` and run `npm run seed:admin` inside `backend/`.

</details>

---

## Team

**Team Carestrip (Group 26)** — FY MCA Capstone Project, **MES's Institute of Management and Career Courses (IMCC), Pune**

| Role | Member |
| :--- | :--- |
| **Team Lead** | Aayush Gavasne |
| **Core Team Member** | Gauravsingh Bisen |
| **Internal Faculty Guide** | Dr. Shweta Meshram |
| **External Industry Guide** | Hrishikesh Shinde |
