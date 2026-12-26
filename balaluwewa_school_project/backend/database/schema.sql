-- =====================================================================
-- A/ Balaluwewa Muslim Maha Vidhyalayam — PostgreSQL Database Schema
-- =====================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Users & Role-Based Authentication
CREATE TABLE IF NOT EXISTS users (
  id             SERIAL PRIMARY KEY,
  role           VARCHAR(20) NOT NULL CHECK (role IN ('principal', 'teacher', 'student', 'parent')),
  username       VARCHAR(80) UNIQUE NOT NULL,
  password_hash  TEXT NOT NULL,
  display_name   VARCHAR(140) NOT NULL,
  email          VARCHAR(160),
  linked_ref_id  VARCHAR(40), -- Links teacher_code / student_code (for student or parent)
  status         VARCHAR(20) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'pending', 'inactive')),
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Teachers
CREATE TABLE IF NOT EXISTS teachers (
  id                SERIAL PRIMARY KEY,
  teacher_code      VARCHAR(32) UNIQUE NOT NULL,
  full_name         VARCHAR(150) NOT NULL,
  dob               DATE,
  nic_number        VARCHAR(32),
  phone             VARCHAR(32),
  emergency_contact VARCHAR(150),
  emergency_phone   VARCHAR(32),
  address           TEXT,
  subjects          TEXT[] NOT NULL DEFAULT '{}',
  assigned_grade    SMALLINT CHECK (assigned_grade BETWEEN 1 AND 13),
  assigned_section  VARCHAR(10) DEFAULT 'A',
  is_class_teacher  BOOLEAN NOT NULL DEFAULT FALSE,
  qualification     VARCHAR(120),
  joined_year       SMALLINT,
  status            VARCHAR(20) NOT NULL DEFAULT 'approved' CHECK (status IN ('approved', 'pending', 'inactive')),
  user_id           INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Grades & Classes (Grades 1 to 13)
CREATE TABLE IF NOT EXISTS grades_classes (
  id                SERIAL PRIMARY KEY,
  grade             SMALLINT NOT NULL CHECK (grade BETWEEN 1 AND 13),
  section           VARCHAR(10) NOT NULL DEFAULT 'A',
  stream            VARCHAR(40), -- e.g. Primary, Junior Secondary, O/L, A/L Science, A/L Commerce, A/L Arts
  room_number       VARCHAR(24),
  class_teacher_id  INTEGER REFERENCES teachers(id) ON DELETE SET NULL,
  UNIQUE (grade, section)
);

-- 4. Students
CREATE TABLE IF NOT EXISTS students (
  id                  SERIAL PRIMARY KEY,
  student_code        VARCHAR(32) UNIQUE NOT NULL,
  full_name           VARCHAR(150) NOT NULL,
  dob                 DATE,
  nic_number          VARCHAR(32), -- Optional for younger grades
  gender              VARCHAR(16),
  parent_name         VARCHAR(150) NOT NULL,
  parent_phone        VARCHAR(32) NOT NULL,
  parent_relationship VARCHAR(40) NOT NULL DEFAULT 'Father',
  address             TEXT,
  grade               SMALLINT NOT NULL CHECK (grade BETWEEN 1 AND 13),
  section             VARCHAR(10) NOT NULL DEFAULT 'A',
  class_id            INTEGER REFERENCES grades_classes(id) ON DELETE SET NULL,
  class_teacher_name  VARCHAR(150),
  house               VARCHAR(40), -- Sports house
  status              VARCHAR(20) NOT NULL DEFAULT 'approved' CHECK (status IN ('approved', 'pending', 'inactive')),
  user_id             INTEGER REFERENCES users(id) ON DELETE SET NULL,
  parent_user_id      INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Daily Attendance Records (Students & Teachers)
CREATE TABLE IF NOT EXISTS attendance_records (
  id           SERIAL PRIMARY KEY,
  user_type    VARCHAR(16) NOT NULL CHECK (user_type IN ('student', 'teacher')),
  person_code  VARCHAR(32) NOT NULL, -- student_code or teacher_code
  person_name  VARCHAR(150) NOT NULL,
  grade        SMALLINT CHECK (grade BETWEEN 1 AND 13),
  section      VARCHAR(10),
  date         DATE NOT NULL,
  status       VARCHAR(16) NOT NULL CHECK (status IN ('present', 'absent', 'late', 'excused')),
  remarks      TEXT,
  marked_by    VARCHAR(120),
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_type, person_code, date)
);

-- 6. Term Test Exams & Marks
CREATE TABLE IF NOT EXISTS term_exams (
  id            SERIAL PRIMARY KEY,
  student_code  VARCHAR(32) NOT NULL REFERENCES students(student_code) ON DELETE CASCADE,
  grade         SMALLINT NOT NULL CHECK (grade BETWEEN 1 AND 13),
  term          VARCHAR(20) NOT NULL CHECK (term IN ('Term 1', 'Term 2', 'Term 3')),
  academic_year SMALLINT NOT NULL DEFAULT 2026,
  subject       VARCHAR(80) NOT NULL,
  marks         NUMERIC(5, 2) NOT NULL CHECK (marks BETWEEN 0 AND 100),
  remarks       TEXT,
  entered_by    VARCHAR(120),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (student_code, term, academic_year, subject)
);

-- 7. Events, Special Functions, Sports Meet & Announcements
CREATE TABLE IF NOT EXISTS events (
  id          SERIAL PRIMARY KEY,
  title       VARCHAR(180) NOT NULL,
  category    VARCHAR(24) NOT NULL CHECK (category IN ('function', 'sports', 'announcement')),
  event_date  DATE NOT NULL,
  venue       VARCHAR(120),
  description TEXT NOT NULL,
  featured    BOOLEAN NOT NULL DEFAULT FALSE,
  created_by  VARCHAR(120),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Helpful Indexes
CREATE INDEX IF NOT EXISTS idx_students_grade ON students(grade, section);
CREATE INDEX IF NOT EXISTS idx_teachers_grade ON teachers(assigned_grade);
CREATE INDEX IF NOT EXISTS idx_attendance_date ON attendance_records(date DESC, user_type);
CREATE INDEX IF NOT EXISTS idx_attendance_person ON attendance_records(person_code, date DESC);
CREATE INDEX IF NOT EXISTS idx_term_exams_student ON term_exams(student_code, term);
CREATE INDEX IF NOT EXISTS idx_events_date ON events(event_date DESC, category);
