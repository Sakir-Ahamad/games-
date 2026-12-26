const fs = require("fs");
const path = require("path");
const { loadEnvFile } = require("../src/env");
const { createPool } = require("../src/db");
const { buildSeedData } = require("../src/seedData");

loadEnvFile();

async function initDatabase() {
  const pool = createPool();
  if (!pool) {
    console.error("DATABASE_URL is missing in backend/.env");
    process.exit(1);
  }

  try {
    const schemaSql = fs.readFileSync(path.join(__dirname, "schema.sql"), "utf8");
    const seedSql = fs.readFileSync(path.join(__dirname, "seed.sql"), "utf8");

    console.log("Applying PostgreSQL schema...");
    await pool.query(schemaSql);

    console.log("Applying base SQL seed (grades & events)...");
    await pool.query(seedSql);

    const data = buildSeedData();

    console.log("Seeding users...");
    for (const u of data.users) {
      await pool.query(
        `INSERT INTO users (role, username, password_hash, display_name, email, linked_ref_id, status)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         ON CONFLICT (username) DO NOTHING`,
        [u.role, u.username, u.passwordHash, u.displayName, u.email, u.linkedRefId, u.status]
      );
    }

    console.log("Seeding teachers...");
    for (const t of data.teachers) {
      await pool.query(
        `INSERT INTO teachers (teacher_code, full_name, dob, nic_number, phone, emergency_contact, emergency_phone, address, subjects, assigned_grade, assigned_section, is_class_teacher, qualification, joined_year, status)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)
         ON CONFLICT (teacher_code) DO NOTHING`,
        [
          t.teacherCode, t.fullName, t.dob || null, t.nicNumber || null, t.phone,
          t.emergencyContact, t.emergencyPhone, t.address, t.subjects, t.assignedGrade,
          t.assignedSection, t.isClassTeacher, t.qualification, t.joinedYear, t.status,
        ]
      );
    }

    console.log("Linking class teachers to Grades 1–13...");
    for (const gc of data.gradesClasses) {
      if (gc.classTeacherCode) {
        const res = await pool.query("SELECT id FROM teachers WHERE teacher_code = $1", [gc.classTeacherCode]);
        if (res.rows[0]) {
          await pool.query(
            `UPDATE grades_classes SET class_teacher_id = $1 WHERE grade = $2 AND section = $3`,
            [res.rows[0].id, gc.grade, gc.section]
          );
        }
      }
    }

    console.log("Seeding students...");
    for (const s of data.students) {
      const clsRes = await pool.query("SELECT id FROM grades_classes WHERE grade = $1 AND section = $2", [s.grade, s.section]);
      await pool.query(
        `INSERT INTO students (student_code, full_name, dob, nic_number, gender, parent_name, parent_phone, parent_relationship, address, grade, section, class_id, class_teacher_name, house, status)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)
         ON CONFLICT (student_code) DO NOTHING`,
        [
          s.studentCode, s.fullName, s.dob || null, s.nicNumber || null, s.gender,
          s.parentName, s.parentPhone, s.parentRelationship, s.address, s.grade,
          s.section, clsRes.rows[0]?.id || null, s.classTeacherName, s.house, s.status,
        ]
      );
    }

    console.log("Seeding attendance records...");
    for (const a of data.attendanceRecords) {
      await pool.query(
        `INSERT INTO attendance_records (user_type, person_code, person_name, grade, section, date, status, remarks, marked_by)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
         ON CONFLICT (user_type, person_code, date) DO NOTHING`,
        [a.userType, a.personCode, a.personName, a.grade, a.section, a.date, a.status, a.remarks, a.markedBy]
      );
    }

    console.log("Seeding term exam marks...");
    for (const e of data.termExams) {
      await pool.query(
        `INSERT INTO term_exams (student_code, grade, term, academic_year, subject, marks, remarks, entered_by)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
         ON CONFLICT (student_code, term, academic_year, subject) DO NOTHING`,
        [e.studentCode, e.grade, e.term, e.academicYear, e.subject, e.marks, e.remarks, e.enteredBy]
      );
    }

    console.log("Database initialization complete!");
  } catch (err) {
    console.error("Database initialization failed:", err.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

initDatabase();
