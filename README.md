# CompareX

A centralized financial comparison platform for banking products like fixed deposits (FDs), loans, and credit cards.

Currently implemented: **Module M1 — User Authentication and Role Management**.

---

## Tech Stack

- **Backend (`/backend`)**: Node.js, NestJS (TypeScript), TypeORM, PostgreSQL, JWT (`httpOnly` cookies), `bcrypt`, `class-validator`
- **Frontend (`/frontend`)**: React, TypeScript (Vite), Tailwind CSS, React Router, Axios

---

## 1. PostgreSQL Setup

Make sure PostgreSQL is installed and running on `localhost:5432`, then create the `comparex` database:

```sql
CREATE DATABASE comparex;
```

Or from the terminal using `psql`:

```powershell
psql -U postgres -c "CREATE DATABASE comparex;"
```

Update `backend/.env` (copied from `backend/.env.example`) if your PostgreSQL username, password, host, or port differ:

```powershell
Copy-Item backend\.env.example backend\.env
```

---

## 2. Backend Setup (Port 3000)

```powershell
cd backend
npm install
```

Seed the default admin user (`admin@comparex.com` / `Admin@123`):

```powershell
npm run seed
```

Start the NestJS development server:

```powershell
npm run start:dev
```

The backend API will run at `http://localhost:3000`.

### Run Backend Unit Tests

```powershell
cd backend
npm test
```

---

## 3. Frontend Setup (Port 5173)

Open a new terminal window:

```powershell
cd frontend
npm install
npm run dev
```

The frontend app will run at `http://localhost:5173`.

---

## Auth Endpoints (M1)

| Method | Endpoint         | Access    | Description                                  |
| ------ | ---------------- | --------- | -------------------------------------------- |
| POST   | `/auth/register` | Public    | Register user (`USER` role) & set cookie     |
| POST   | `/auth/login`    | Public    | Authenticate user & set `access_token` cookie|
| POST   | `/auth/logout`   | Public    | Clear `access_token` cookie                  |
| GET    | `/auth/me`       | Protected | Return current authenticated user            |

## Seeded Admin Credentials

- **Email**: `admin@comparex.com`
- **Password**: `Admin@123`
