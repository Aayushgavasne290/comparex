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
│   │   ├── fd/                  # Fixed Deposit module (M2)
│   │   └── seed.ts              # Default admin seeding script
│   └── .env.example             # Environment variable template
│
└── frontend/                    # React + Tailwind UI (Port 5173)
    └── src/
        ├── api/                 # Configured Axios client (withCredentials)
        ├── components/          # ProtectedRoute, AuthLayout & shared UI
        ├── context/             # AuthContext (session state)
        ├── pages/               # Login, Register, Dashboard, Admin views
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
```

</details>

### 2. Run the Backend (Port 3000)

```powershell
cd backend
npm install
npm run seed        # Creates the default admin account
npm run start:dev   # Starts API at http://localhost:3000
```

Run backend unit tests:

```powershell
cd backend
npm test
```

### 3. Run the Frontend (Port 5173)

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
| `POST` | `/auth/register` | Public | Register a new `USER` account and set `access_token` cookie |
| `POST` | `/auth/login` | Public | Verify credentials and issue `httpOnly` `access_token` cookie |
| `POST` | `/auth/logout` | Public | Clear the `access_token` authentication cookie |
| `GET` | `/auth/me` | Protected | Return the currently authenticated user profile |

<details>
<summary><strong>Seeded Local Admin Credentials (Development Only)</strong></summary>

| Role | Email | Password |
| :--- | :--- | :--- |
| `ADMIN` | `admin@comparex.com` | `Admin@123` |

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
