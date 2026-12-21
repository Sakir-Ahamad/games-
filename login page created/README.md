# Aetheris — Full-Stack Dark Glassmorphism Login App

A responsive full-stack web application built with **React.js (Vite)** on the frontend and **Node.js + Express.js** on the backend, featuring a modern dark glassmorphism UI, role-based authentication (`member` vs `admin`), `.env`-configured admin credentials, persistent server-side login audit logging, a protected **Admin Dashboard**, smooth post-login welcome transition, and animated navigation across pages.

> Everything in this project lives strictly inside the `login page created` folder (with ignore rules also configured in the root `.gitignore`).

---

## Features

- **Dark Glassmorphism Login Page**
  - Clean, mobile- & desktop-friendly glass card over animated ambient gradient orbs
  - Username **or** Email input + Password field with **show/hide toggle**
  - Non-empty validation on both frontend and backend with clear inline error feedback and shake animation
  - No demo credentials box or auto-fill helper on the login screen
- **Role-Based Authentication**
  - **Standard Members (`role: "member"`)**: Sign in with any non-empty username/email (other than the configured admin username) and any non-empty password. Opens the animated **"Welcome to Your Home Page"** transition and unlocks **Home**, **About Us**, **Services**, and **Contact Us**. Members cannot view the Admin Dashboard or call `/api/admin/*`.
  - **Admin (`role: "admin"`)**: Configured via `backend/.env` (`ADMIN_USERNAME` and `ADMIN_PASSWORD`) and verified against a salted `scrypt` hash using `crypto.timingSafeEqual`. Opens the **Admin Dashboard** directly and unlocks the **Admin Dashboard** tab in the navbar alongside the regular pages.
- **Persistent Login Audit Log**
  - Every login attempt (success & failure) is persisted to `backend/data/login-logs.json` (up to 500 recent events).
  - Stores: `id`, `timestamp`, `identifier`, `role`, `status`, `ip`, `userAgent`, and optional failure `reason`.
  - **Plaintext passwords are never logged or stored.**
- **Admin Dashboard**
  - Summary cards for total login events, unique users (plus active sessions), admin attempts, and member logins
  - Filter tabs (`All`, `Success`, `Failed`, `Admin`, `Member`), live search bar (user/email, IP, device), and **Refresh Logs** button
  - Responsive audit table with parsed browser/OS labels and full user-agent tooltips
- **Responsive Navbar & Animated Pages**
  - Sticky glassmorphic top navigation bar with active state pill, user badge, mobile slide-down menu, and **Logout** button
  - Tailored entrance animations on each view: **Home**, **About Us**, **Services**, **Contact Us**, and (admin only) **Admin Dashboard**

---

## Environment Configuration (`.env`)

Admin credentials and server port are configured in `backend/.env` (ignored by git so secrets stay local). A template is provided at `backend/.env.example`:

```env
ADMIN_USERNAME=Sakir
ADMIN_PASSWORD=Sakir2159
PORT=5000
```

When setting up a fresh clone:

```bash
cd "backend"
copy .env.example .env   # Windows (PowerShell / CMD)
# cp .env.example .env   # macOS / Linux
```

Update `ADMIN_USERNAME` and `ADMIN_PASSWORD` inside `backend/.env` before deploying. The backend automatically loads `backend/.env` on `npm start` and `npm run dev` (real environment variables set in your shell/host take precedence).

> Both `.gitignore` files exclude `node_modules/`, `frontend/dist/`, `backend/data/login-logs.json`, `.env`, and `.env.*` (while keeping `.env.example` tracked).

---

## Authentication Guide

| Account Type | Username / Email | Password | Access |
| --- | --- | --- | --- |
| **Member** | Any non-empty username or email *(except `ADMIN_USERNAME`)* | Any non-empty password | Home, About Us, Services, Contact Us |
| **Admin** | Value of `ADMIN_USERNAME` *(default: `Sakir`, exact case)* | Value of `ADMIN_PASSWORD` *(set in `backend/.env`)* | All member pages **plus** Admin Dashboard & `/api/admin/*` |

> Submitting the admin username with an incorrect password returns `401 Unauthorized` and records a `failed` admin login attempt in `backend/data/login-logs.json`.

---

## Folder Structure

```text
login page created/
├── .gitignore
├── backend/
│   ├── .env               # Local secrets (gitignored)
│   ├── .env.example       # Template committed to git
│   ├── data/
│   │   └── login-logs.json  # Created automatically on first login (gitignored)
│   ├── package.json
│   └── server.js          # Express.js API, .env loader, RBAC & audit logger
├── frontend/
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js     # Dev server proxy (/api -> http://localhost:5000)
│   └── src/
│       ├── api.js
│       ├── App.jsx
│       ├── index.css
│       ├── main.jsx
│       ├── components/
│       │   ├── AmbientBackground.jsx
│       │   ├── LoginPage.jsx
│       │   ├── Navbar.jsx
│       │   └── WelcomeOverlay.jsx
│       └── pages/
│           ├── AdminDashboardPage.jsx
│           ├── HomePage.jsx
│           ├── AboutPage.jsx
│           ├── ServicesPage.jsx
│           └── ContactPage.jsx
└── README.md
```

---

## Quick Start (Step-by-Step)

Make sure **Node.js** (v18+ recommended) and **npm** are installed.

### 1. Configure & Run the Node.js + Express Backend

Open a terminal inside `login page created` and run:

```bash
cd "backend"
copy .env.example .env   # Skip if backend/.env already exists
npm install
npm start
```

The backend API will start at: **http://localhost:5000**

*(Optional: use `npm run dev` to auto-restart on code changes using Node's `--watch` mode.)*

### 2. Run the React.js (Vite) Frontend

Open a **second terminal** inside `login page created` and run:

```bash
cd "frontend"
npm install
npm run dev
```

Open the URL shown in your terminal (by default: **http://localhost:5173**).  
Vite automatically proxies all `/api` requests to `http://localhost:5000`.

### 3. Production Build (Optional Single Server)

To build the React frontend and serve everything directly from Express on port 5000:

```bash
cd "frontend"
npm run build
cd "../backend"
npm start
```

Then open **http://localhost:5000**.

---

## API Endpoints

| Method | Endpoint | Auth / Role | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Server health check |
| `POST` | `/api/auth/login` | Public | Role-based login (`ADMIN_USERNAME` verified via salted `scrypt`; other non-empty inputs log in as `member`). Logs every attempt |
| `GET` | `/api/auth/me` | Bearer (any) | Returns the currently logged-in user |
| `POST` | `/api/auth/logout` | Public / Bearer | Revokes the active session token |
| `GET` | `/api/services` | Bearer (any) | Returns the list of service cards |
| `POST` | `/api/contact` | Bearer (any) | Validates and records a contact message with a reference ID |
| `GET` | `/api/admin/login-logs` | Bearer (`admin` only) | Returns persisted audit log entries and summary stats (`401` if unauthenticated, `403` if `member`) |
| `GET` | `/api/admin/stats` | Bearer (`admin` only) | Returns login totals, unique users, admin/member counts, and active sessions |
