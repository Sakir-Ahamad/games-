# A/ Balaluwewa Muslim Maha Vidhyalayam — School Portal & MIS

A full-stack, responsive school portal and database management system built with **React.js (Vite)** on the frontend and **Node.js + Express.js + PostgreSQL** (with JWT role-based authentication and a zero-setup demo store fallback) on the backend.

> Everything lives inside `balaluwewa_school_project/`.

---

## Key Features

- **Public School Portal**: Sticky Navbar with school crest, quick links (`Home`, `Grades 1–13`, `Directory`, `Events & Sports`, `Forms`, `Login`), and live Role badge. Showcases **Special Functions**, **Annual Sports Meet**, **Announcements**, and **School Gallery** cards.
- **Directory & Profile Drawer**: Searchable, grade-filterable (Grades 1–13) Student & Teacher explorers. Click any row to open a slide-over detail drawer showing DOB, NIC, Parent/Emergency details, Address, Class Teacher, daily attendance register, and term test marks.
- **Grades 1–13 Class Manager**: Every grade from 1 to 13 supports assigning and displaying its **Class Teacher Name**, room, stream, student count, and clickable class rosters.
- **Google-Form-Style Data Entry Wizards**:
  - **Add Student Wizard (4 steps)**: Identity & DOB/NIC (optional for younger grades) → Parent Details → Address & House → Grade 1–13, Section & Class Teacher.
  - **Add Teacher Wizard (4 steps)**: Identity & DOB/NIC → Contact & Emergency Details → Address, Qualification & Subjects → Grade 1–13 & Class Teacher Assignment.
- **JWT Role-Based Dashboards**:
  - **Principal**: Full analytics, Grade 1–13 enrollment chart, approve/manage students & teachers, publish/delete events & announcements, assign class teachers.
  - **Teacher**: Assigned class roster, mark/view teacher daily attendance, mark/view student daily attendance, enter/update term test marks.
  - **Student**: Own profile, daily attendance register, term test marks & average.
  - **Parent**: Read-only view of linked child's profile, daily attendance register, term test marks, Class Teacher name, and school events.
- **PostgreSQL Schema & Seed SQL**: Ready-to-run `backend/database/schema.sql`, `backend/database/seed.sql`, and `backend/database/init.js`.

---

## Demo Login Accounts

| Role | Username | Password | Access |
| --- | --- | --- | --- |
| **Principal** | `principal` | `principal123` | Full school overview, approvals, events, Grades 1–13 |
| **Teacher** | `teacher.nazeer` | `teacher123` | Grade 11-A Class Teacher, attendance & term marks entry |
| **Student** | `stu.aamina` | `student123` | Own profile, attendance register & term marks |
| **Parent** | `parent.rameez` | `parent123` | Read-only view of linked child (Fathima Aamina) |

---

## Folder Structure

```text
balaluwewa_school_project/
├── .gitignore
├── README.md
├── backend/
│   ├── .env.example
│   ├── .env
│   ├── package.json
│   ├── database/
│   │   ├── schema.sql      # PostgreSQL tables & indexes
│   │   ├── seed.sql        # Base SQL seed (Grades 1–13 & events)
│   │   └── init.js         # Applies schema + full hashed seed to PostgreSQL
│   └── src/
│       ├── env.js          # Zero-dependency .env loader
│       ├── auth.js         # Salted scrypt + HS256 JWT + RBAC middleware
│       ├── db.js           # pg.Pool connection helper
│       ├── seedData.js     # Grades 1–13 realistic sample dataset
│       ├── store.js        # Unified PostgreSQL / JSON demo repository
│       └── server.js       # Express.js REST API + static dist serving
└── frontend/
    ├── index.html
    ├── package.json
    ├── vite.config.js      # Proxies /api -> http://localhost:5000
    └── src/
        ├── api.js
        ├── App.jsx
        ├── index.css
        ├── main.jsx
        ├── context/AuthContext.jsx
        ├── components/ (Navbar, LoginModal, ProfileModal, StatusBadge, Toast)
        └── pages/ (HomePage, DirectoryPage, GradesManagerPage, EventsPage, FormsPage, DashboardPage)
```

---

## Quick Start

### 1. Start the Backend (Instant Demo Mode — No PostgreSQL Required)

```bash
cd "backend"
copy .env.example .env   # Skip if .env already exists
npm install
npm start
```

API runs at **http://localhost:5000** (`USE_DEMO_STORE=true` uses a JSON-persisted store pre-seeded with Grades 1–13).

### 2. Switch to Real PostgreSQL (Optional / Production)

1. Create a PostgreSQL database named `bmmv_school`.
2. Edit `backend/.env`:
   ```env
   DATABASE_URL=postgresql://postgres:YOUR_PASSWORD@localhost:5432/bmmv_school
   USE_DEMO_STORE=false
   ```
3. Initialize schema and seed data:
   ```bash
   cd "backend"
   npm run db:init
   npm start
   ```

### 3. Start the React Frontend

In a second terminal:

```bash
cd "frontend"
npm install
npm run dev
```

Open **http://localhost:5173** in your browser.

### 4. Production Build (Single Server)

```bash
cd "frontend"
npm run build
cd "../backend"
npm start
```

Open **http://localhost:5000**.

---

## REST API Summary

- `GET /api/health` — Server status & active data mode
- `POST /api/auth/login`, `GET /api/auth/me` — JWT role-based auth
- `GET /api/analytics` — School-wide metrics & Grades 1–13 distribution
- `GET /api/grades`, `GET /api/grades/:grade`, `PUT /api/grades/:grade/class-teacher`
- `GET /api/students`, `GET /api/students/:code`, `POST /api/students`, `PATCH /api/students/:code/status`, `DELETE /api/students/:code`
- `GET /api/teachers`, `GET /api/teachers/:code`, `POST /api/teachers`, `PATCH /api/teachers/:code/status`, `DELETE /api/teachers/:code`
- `GET /api/attendance`, `POST /api/attendance` — Student & Teacher daily attendance
- `GET /api/term-exams`, `POST /api/term-exams` — Term test marks & letter grades
- `GET /api/events`, `POST /api/events`, `DELETE /api/events/:id` — Functions, Sports Meet & Announcements
