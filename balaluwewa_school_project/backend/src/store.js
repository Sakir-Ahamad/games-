const fs = require("fs");
const path = require("path");
const { createPool, checkPostgresConnection } = require("./db");
const { buildSeedData } = require("./seedData");

const RUNTIME_FILE = path.join(__dirname, "data", "runtime-store.json");

let mode = "demo-store";
let pool = null;
let mem = null;

function ensureDataDir() {
  const dir = path.dirname(RUNTIME_FILE);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

function loadDemoStore() {
  try {
    if (fs.existsSync(RUNTIME_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(RUNTIME_FILE, "utf8"));
      if (parsed && Array.isArray(parsed.gradesClasses) && parsed.gradesClasses.length === 13) {
        return parsed;
      }
    }
  } catch (err) {
    console.warn("Runtime store reset due to read error:", err.message);
  }
  const seeded = buildSeedData();
  saveDemoStore(seeded);
  return seeded;
}

function saveDemoStore(data) {
  try {
    ensureDataDir();
    fs.writeFileSync(RUNTIME_FILE, JSON.stringify(data, null, 2), "utf8");
  } catch (err) {
    console.warn("Failed to persist runtime store:", err.message);
  }
}

async function initStore() {
  const forceDemo = String(process.env.USE_DEMO_STORE || "true").toLowerCase() === "true";
  if (!forceDemo) {
    const pgOk = await checkPostgresConnection();
    if (pgOk) {
      pool = createPool();
      mode = "postgresql";
      console.log("Connected to PostgreSQL database.");
      return mode;
    }
    console.warn("PostgreSQL unreachable; falling back to JSON demo store.");
  } else {
    console.log("Running with built-in JSON demo store (USE_DEMO_STORE=true).");
  }
  mem = loadDemoStore();
  mode = "demo-store";
  return mode;
}

function getMode() {
  return mode;
}

function nextId(list) {
  return list.reduce((max, item) => (item.id > max ? item.id : max), 0) + 1;
}

function computeLetterGrade(marks) {
  const m = Number(marks);
  if (m >= 75) return "A";
  if (m >= 65) return "B";
  if (m >= 50) return "C";
  if (m >= 35) return "S";
  return "W";
}

function syncStudentClassTeacher(grade, section, teacherName) {
  if (!mem) return;
  for (const s of mem.students) {
    if (Number(s.grade) === Number(grade) && (s.section || "A") === (section || "A")) {
      s.classTeacherName = teacherName || "Unassigned";
    }
  }
}

// ---------- USERS ----------
async function findUserByUsername(username) {
  if (mode === "postgresql") {
    const { rows } = await pool.query(
      `SELECT id, role, username, password_hash AS "passwordHash", display_name AS "displayName",
              email, linked_ref_id AS "linkedRefId", status
       FROM users WHERE LOWER(username) = LOWER($1) LIMIT 1`,
      [username]
    );
    return rows[0] || null;
  }
  return mem.users.find((u) => u.username.toLowerCase() === username.toLowerCase()) || null;
}

// ---------- EVENTS ----------
async function listEvents(category) {
  if (mode === "postgresql") {
    if (category && category !== "all") {
      const { rows } = await pool.query(
        `SELECT id, title, category, event_date AS "eventDate", venue, description, featured, created_by AS "createdBy"
         FROM events WHERE category = $1 ORDER BY event_date DESC, id DESC`,
        [category]
      );
      return rows;
    }
    const { rows } = await pool.query(
      `SELECT id, title, category, event_date AS "eventDate", venue, description, featured, created_by AS "createdBy"
       FROM events ORDER BY featured DESC, event_date DESC, id DESC`
    );
    return rows;
  }
  let rows = [...mem.events];
  if (category && category !== "all") {
    rows = rows.filter((e) => e.category === category);
  }
  return rows.sort((a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0) || b.eventDate.localeCompare(a.eventDate));
}

async function createEvent(payload, createdBy) {
  if (mode === "postgresql") {
    const { rows } = await pool.query(
      `INSERT INTO events (title, category, event_date, venue, description, featured, created_by)
       VALUES ($1,$2,$3,$4,$5,$6,$7)
       RETURNING id, title, category, event_date AS "eventDate", venue, description, featured, created_by AS "createdBy"`,
      [
        payload.title,
        payload.category,
        payload.eventDate,
        payload.venue || "Main Campus",
        payload.description,
        Boolean(payload.featured),
        createdBy,
      ]
    );
    return rows[0];
  }
  const entry = {
    id: nextId(mem.events),
    title: payload.title,
    category: payload.category,
    eventDate: payload.eventDate,
    venue: payload.venue || "Main Campus",
    description: payload.description,
    featured: Boolean(payload.featured),
    createdBy,
  };
  mem.events.unshift(entry);
  saveDemoStore(mem);
  return entry;
}

async function deleteEvent(id) {
  const numId = Number(id);
  if (mode === "postgresql") {
    const { rowCount } = await pool.query("DELETE FROM events WHERE id = $1", [numId]);
    return rowCount > 0;
  }
  const idx = mem.events.findIndex((e) => e.id === numId);
  if (idx === -1) return false;
  mem.events.splice(idx, 1);
  saveDemoStore(mem);
  return true;
}

// ---------- GRADES & CLASSES (1-13) ----------
async function listGradesClasses() {
  if (mode === "postgresql") {
    const { rows } = await pool.query(
      `SELECT gc.id, gc.grade, gc.section, gc.stream, gc.room_number AS "roomNumber",
              gc.class_teacher_id AS "classTeacherId",
              t.teacher_code AS "classTeacherCode",
              COALESCE(t.full_name, 'Unassigned') AS "classTeacherName",
              (SELECT COUNT(*)::int FROM students s WHERE s.grade = gc.grade AND s.section = gc.section) AS "studentCount",
              (SELECT COUNT(*)::int FROM teachers t2 WHERE t2.assigned_grade = gc.grade) AS "teacherCount"
       FROM grades_classes gc
       LEFT JOIN teachers t ON t.id = gc.class_teacher_id
       ORDER BY gc.grade ASC, gc.section ASC`
    );
    return rows;
  }
  return mem.gradesClasses
    .slice()
    .sort((a, b) => a.grade - b.grade)
    .map((gc) => {
      const ct = mem.teachers.find((t) => t.id === gc.classTeacherId || (gc.classTeacherCode && t.teacherCode === gc.classTeacherCode));
      return {
        ...gc,
        classTeacherId: ct ? ct.id : gc.classTeacherId || null,
        classTeacherCode: ct ? ct.teacherCode : gc.classTeacherCode || null,
        classTeacherName: ct ? ct.fullName : gc.classTeacherName || "Unassigned",
        studentCount: mem.students.filter((s) => Number(s.grade) === gc.grade && (s.section || "A") === gc.section).length,
        teacherCount: mem.teachers.filter((t) => Number(t.assignedGrade) === gc.grade).length,
      };
    });
}

async function getGradeDetails(gradeNum) {
  const grade = Number(gradeNum);
  const allGrades = await listGradesClasses();
  const classInfo = allGrades.find((g) => g.grade === grade);
  if (!classInfo) return null;

  const students = await listStudents({ grade });
  const teachers = await listTeachers({ grade });
  return { classInfo, students, teachers };
}

async function assignClassTeacher(gradeNum, section = "A", teacherCodeOrName) {
  const grade = Number(gradeNum);
  const normalized = String(teacherCodeOrName || "").trim();

  if (mode === "postgresql") {
    const tRes = await pool.query(
      `SELECT id, teacher_code, full_name FROM teachers
       WHERE teacher_code = $1 OR LOWER(full_name) = LOWER($1) LIMIT 1`,
      [normalized]
    );
    const teacher = tRes.rows[0] || null;
    if (!teacher) return null;

    await pool.query(
      `UPDATE teachers SET is_class_teacher = FALSE
       WHERE assigned_grade = $1 AND assigned_section = $2`,
      [grade, section]
    );
    await pool.query(
      `UPDATE teachers SET assigned_grade = $1, assigned_section = $2, is_class_teacher = TRUE
       WHERE id = $3`,
      [grade, section, teacher.id]
    );
    await pool.query(
      `UPDATE grades_classes SET class_teacher_id = $1 WHERE grade = $2 AND section = $3`,
      [teacher.id, grade, section]
    );
    await pool.query(
      `UPDATE students SET class_teacher_name = $1 WHERE grade = $2 AND section = $3`,
      [teacher.full_name, grade, section]
    );
    return getGradeDetails(grade);
  }

  const gc = mem.gradesClasses.find((g) => g.grade === grade && g.section === section);
  if (!gc) return null;

  const teacher = mem.teachers.find(
    (t) =>
      t.teacherCode.toLowerCase() === normalized.toLowerCase() ||
      t.fullName.toLowerCase() === normalized.toLowerCase()
  );

  if (teacher) {
    for (const t of mem.teachers) {
      if (Number(t.assignedGrade) === grade && (t.assignedSection || "A") === section) {
        t.isClassTeacher = false;
      }
    }
    teacher.assignedGrade = grade;
    teacher.assignedSection = section;
    teacher.isClassTeacher = true;
    gc.classTeacherId = teacher.id;
    gc.classTeacherCode = teacher.teacherCode;
    gc.classTeacherName = teacher.fullName;
    syncStudentClassTeacher(grade, section, teacher.fullName);
  } else if (normalized) {
    gc.classTeacherId = null;
    gc.classTeacherCode = null;
    gc.classTeacherName = normalized;
    syncStudentClassTeacher(grade, section, normalized);
  }

  saveDemoStore(mem);
  return getGradeDetails(grade);
}

// ---------- STUDENTS ----------
async function listStudents({ q, grade, status } = {}) {
  if (mode === "postgresql") {
    const conds = [];
    const params = [];
    if (grade) {
      params.push(Number(grade));
      conds.push(`grade = $${params.length}`);
    }
    if (status && status !== "all") {
      params.push(status);
      conds.push(`status = $${params.length}`);
    }
    if (q) {
      params.push(`%${q.toLowerCase()}%`);
      conds.push(
        `(LOWER(full_name) LIKE $${params.length} OR LOWER(student_code) LIKE $${params.length} OR LOWER(parent_name) LIKE $${params.length})`
      );
    }
    const where = conds.length ? `WHERE ${conds.join(" AND ")}` : "";
    const { rows } = await pool.query(
      `SELECT id, student_code AS "studentCode", full_name AS "fullName", dob, nic_number AS "nicNumber",
              gender, parent_name AS "parentName", parent_phone AS "parentPhone",
              parent_relationship AS "parentRelationship", address, grade, section,
              class_teacher_name AS "classTeacherName", house, status
       FROM students ${where} ORDER BY grade ASC, full_name ASC`,
      params
    );
    return rows;
  }

  let rows = [...mem.students];
  if (grade) {
    rows = rows.filter((s) => Number(s.grade) === Number(grade));
  }
  if (status && status !== "all") {
    rows = rows.filter((s) => s.status === status);
  }
  if (q) {
    const needle = q.toLowerCase();
    rows = rows.filter(
      (s) =>
        s.fullName.toLowerCase().includes(needle) ||
        s.studentCode.toLowerCase().includes(needle) ||
        (s.parentName || "").toLowerCase().includes(needle) ||
        (s.classTeacherName || "").toLowerCase().includes(needle)
    );
  }
  return rows.sort((a, b) => a.grade - b.grade || a.fullName.localeCompare(b.fullName));
}

async function getStudentByCode(code) {
  let student = null;
  if (mode === "postgresql") {
    const { rows } = await pool.query(
      `SELECT id, student_code AS "studentCode", full_name AS "fullName", dob, nic_number AS "nicNumber",
              gender, parent_name AS "parentName", parent_phone AS "parentPhone",
              parent_relationship AS "parentRelationship", address, grade, section,
              class_teacher_name AS "classTeacherName", house, status
       FROM students WHERE UPPER(student_code) = UPPER($1) LIMIT 1`,
      [code]
    );
    student = rows[0] || null;
  } else {
    student = mem.students.find((s) => s.studentCode.toUpperCase() === code.toUpperCase()) || null;
  }
  if (!student) return null;

  const attendance = await listAttendance({ userType: "student", personCode: student.studentCode });
  const exams = await listTermExams({ studentCode: student.studentCode });
  const summary = {
    totalDays: attendance.length,
    presentDays: attendance.filter((a) => a.status === "present").length,
    absentDays: attendance.filter((a) => a.status === "absent").length,
    lateDays: attendance.filter((a) => a.status === "late").length,
    excusedDays: attendance.filter((a) => a.status === "excused").length,
    attendanceRate: attendance.length
      ? Math.round(
          (attendance.filter((a) => a.status === "present" || a.status === "late").length / attendance.length) * 100
        )
      : 0,
    examAverage: exams.length
      ? Number((exams.reduce((sum, e) => sum + Number(e.marks), 0) / exams.length).toFixed(1))
      : 0,
  };
  return { student, attendance, exams, summary };
}

async function createStudent(payload) {
  const grade = Number(payload.grade);
  const section = (payload.section || "A").trim().toUpperCase();
  const classes = await listGradesClasses();
  const cls = classes.find((g) => g.grade === grade && g.section === section);
  const classTeacherName = payload.classTeacherName?.trim() || cls?.classTeacherName || "Unassigned";

  if (mode === "postgresql") {
    const { rows } = await pool.query(
      `INSERT INTO students (student_code, full_name, dob, nic_number, gender, parent_name, parent_phone, parent_relationship, address, grade, section, class_id, class_teacher_name, house, status)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)
       RETURNING id, student_code AS "studentCode", full_name AS "fullName", dob, nic_number AS "nicNumber",
                 gender, parent_name AS "parentName", parent_phone AS "parentPhone",
                 parent_relationship AS "parentRelationship", address, grade, section,
                 class_teacher_name AS "classTeacherName", house, status`,
      [
        payload.studentCode.trim().toUpperCase(),
        payload.fullName.trim(),
        payload.dob || null,
        payload.nicNumber?.trim() || null,
        payload.gender || "Male",
        payload.parentName.trim(),
        payload.parentPhone.trim(),
        payload.parentRelationship || "Father",
        payload.address?.trim() || "",
        grade,
        section,
        cls?.id || null,
        classTeacherName,
        payload.house || "Emerald",
        payload.status || "approved",
      ]
    );
    return rows[0];
  }

  const code = payload.studentCode.trim().toUpperCase();
  if (mem.students.some((s) => s.studentCode.toUpperCase() === code)) {
    const err = new Error(`Student ID "${code}" already exists.`);
    err.status = 409;
    throw err;
  }

  const entry = {
    id: nextId(mem.students),
    studentCode: code,
    fullName: payload.fullName.trim(),
    dob: payload.dob || "",
    nicNumber: payload.nicNumber?.trim() || "",
    gender: payload.gender || "Male",
    parentName: payload.parentName.trim(),
    parentPhone: payload.parentPhone.trim(),
    parentRelationship: payload.parentRelationship || "Father",
    address: payload.address?.trim() || "",
    grade,
    section,
    classTeacherName,
    house: payload.house || "Emerald",
    status: payload.status || "approved",
  };
  mem.students.unshift(entry);
  saveDemoStore(mem);
  return entry;
}

async function updateStudentStatus(code, status) {
  if (mode === "postgresql") {
    const { rows } = await pool.query(
      `UPDATE students SET status = $1 WHERE UPPER(student_code) = UPPER($2)
       RETURNING id, student_code AS "studentCode", full_name AS "fullName", status`,
      [status, code]
    );
    return rows[0] || null;
  }
  const s = mem.students.find((x) => x.studentCode.toUpperCase() === code.toUpperCase());
  if (!s) return null;
  s.status = status;
  saveDemoStore(mem);
  return s;
}

async function deleteStudent(code) {
  if (mode === "postgresql") {
    const { rowCount } = await pool.query("DELETE FROM students WHERE UPPER(student_code) = UPPER($1)", [code]);
    return rowCount > 0;
  }
  const idx = mem.students.findIndex((s) => s.studentCode.toUpperCase() === code.toUpperCase());
  if (idx === -1) return false;
  mem.students.splice(idx, 1);
  saveDemoStore(mem);
  return true;
}

// ---------- TEACHERS ----------
async function listTeachers({ q, grade, status } = {}) {
  if (mode === "postgresql") {
    const conds = [];
    const params = [];
    if (grade) {
      params.push(Number(grade));
      conds.push(`assigned_grade = $${params.length}`);
    }
    if (status && status !== "all") {
      params.push(status);
      conds.push(`status = $${params.length}`);
    }
    if (q) {
      params.push(`%${q.toLowerCase()}%`);
      conds.push(
        `(LOWER(full_name) LIKE $${params.length} OR LOWER(teacher_code) LIKE $${params.length} OR LOWER(array_to_string(subjects, ',')) LIKE $${params.length})`
      );
    }
    const where = conds.length ? `WHERE ${conds.join(" AND ")}` : "";
    const { rows } = await pool.query(
      `SELECT id, teacher_code AS "teacherCode", full_name AS "fullName", dob, nic_number AS "nicNumber",
              phone, emergency_contact AS "emergencyContact", emergency_phone AS "emergencyPhone",
              address, subjects, assigned_grade AS "assignedGrade", assigned_section AS "assignedSection",
              is_class_teacher AS "isClassTeacher", qualification, joined_year AS "joinedYear", status
       FROM teachers ${where} ORDER BY assigned_grade ASC NULLS LAST, full_name ASC`,
      params
    );
    return rows;
  }

  let rows = [...mem.teachers];
  if (grade) {
    rows = rows.filter((t) => Number(t.assignedGrade) === Number(grade));
  }
  if (status && status !== "all") {
    rows = rows.filter((t) => t.status === status);
  }
  if (q) {
    const needle = q.toLowerCase();
    rows = rows.filter(
      (t) =>
        t.fullName.toLowerCase().includes(needle) ||
        t.teacherCode.toLowerCase().includes(needle) ||
        (t.subjects || []).some((sub) => sub.toLowerCase().includes(needle))
    );
  }
  return rows.sort((a, b) => (a.assignedGrade || 99) - (b.assignedGrade || 99) || a.fullName.localeCompare(b.fullName));
}

async function getTeacherByCode(code) {
  let teacher = null;
  if (mode === "postgresql") {
    const { rows } = await pool.query(
      `SELECT id, teacher_code AS "teacherCode", full_name AS "fullName", dob, nic_number AS "nicNumber",
              phone, emergency_contact AS "emergencyContact", emergency_phone AS "emergencyPhone",
              address, subjects, assigned_grade AS "assignedGrade", assigned_section AS "assignedSection",
              is_class_teacher AS "isClassTeacher", qualification, joined_year AS "joinedYear", status
       FROM teachers WHERE UPPER(teacher_code) = UPPER($1) LIMIT 1`,
      [code]
    );
    teacher = rows[0] || null;
  } else {
    teacher = mem.teachers.find((t) => t.teacherCode.toUpperCase() === code.toUpperCase()) || null;
  }
  if (!teacher) return null;

  const attendance = await listAttendance({ userType: "teacher", personCode: teacher.teacherCode });
  const classStudents = teacher.assignedGrade
    ? await listStudents({ grade: teacher.assignedGrade })
    : [];
  return { teacher, attendance, classStudents };
}

async function createTeacher(payload) {
  const subjects = Array.isArray(payload.subjects)
    ? payload.subjects.map((s) => s.trim()).filter(Boolean)
    : String(payload.subjects || "")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

  const assignedGrade = payload.assignedGrade ? Number(payload.assignedGrade) : null;
  const assignedSection = (payload.assignedSection || "A").trim().toUpperCase();
  const isClassTeacher = Boolean(payload.isClassTeacher && assignedGrade);

  if (mode === "postgresql") {
    const { rows } = await pool.query(
      `INSERT INTO teachers (teacher_code, full_name, dob, nic_number, phone, emergency_contact, emergency_phone, address, subjects, assigned_grade, assigned_section, is_class_teacher, qualification, joined_year, status)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)
       RETURNING id, teacher_code AS "teacherCode", full_name AS "fullName", dob, nic_number AS "nicNumber",
                 phone, emergency_contact AS "emergencyContact", emergency_phone AS "emergencyPhone",
                 address, subjects, assigned_grade AS "assignedGrade", assigned_section AS "assignedSection",
                 is_class_teacher AS "isClassTeacher", qualification, joined_year AS "joinedYear", status`,
      [
        payload.teacherCode.trim().toUpperCase(),
        payload.fullName.trim(),
        payload.dob || null,
        payload.nicNumber?.trim() || null,
        payload.phone?.trim() || "",
        payload.emergencyContact?.trim() || "",
        payload.emergencyPhone?.trim() || "",
        payload.address?.trim() || "",
        subjects,
        assignedGrade,
        assignedSection,
        isClassTeacher,
        payload.qualification?.trim() || "",
        payload.joinedYear ? Number(payload.joinedYear) : new Date().getFullYear(),
        payload.status || "approved",
      ]
    );
    const created = rows[0];
    if (isClassTeacher) {
      await assignClassTeacher(assignedGrade, assignedSection, created.teacherCode);
    }
    return created;
  }

  const code = payload.teacherCode.trim().toUpperCase();
  if (mem.teachers.some((t) => t.teacherCode.toUpperCase() === code)) {
    const err = new Error(`Teacher ID "${code}" already exists.`);
    err.status = 409;
    throw err;
  }

  const entry = {
    id: nextId(mem.teachers),
    teacherCode: code,
    fullName: payload.fullName.trim(),
    dob: payload.dob || "",
    nicNumber: payload.nicNumber?.trim() || "",
    phone: payload.phone?.trim() || "",
    emergencyContact: payload.emergencyContact?.trim() || "",
    emergencyPhone: payload.emergencyPhone?.trim() || "",
    address: payload.address?.trim() || "",
    subjects,
    assignedGrade,
    assignedSection,
    isClassTeacher,
    qualification: payload.qualification?.trim() || "",
    joinedYear: payload.joinedYear ? Number(payload.joinedYear) : new Date().getFullYear(),
    status: payload.status || "approved",
  };
  mem.teachers.push(entry);
  if (isClassTeacher) {
    const gc = mem.gradesClasses.find((g) => g.grade === assignedGrade && g.section === assignedSection);
    if (gc) {
      for (const t of mem.teachers) {
        if (t.id !== entry.id && Number(t.assignedGrade) === assignedGrade && (t.assignedSection || "A") === assignedSection) {
          t.isClassTeacher = false;
        }
      }
      gc.classTeacherId = entry.id;
      gc.classTeacherCode = entry.teacherCode;
      gc.classTeacherName = entry.fullName;
      syncStudentClassTeacher(assignedGrade, assignedSection, entry.fullName);
    }
  }
  saveDemoStore(mem);
  return entry;
}

async function updateTeacherStatus(code, status) {
  if (mode === "postgresql") {
    const { rows } = await pool.query(
      `UPDATE teachers SET status = $1 WHERE UPPER(teacher_code) = UPPER($2)
       RETURNING id, teacher_code AS "teacherCode", full_name AS "fullName", status`,
      [status, code]
    );
    return rows[0] || null;
  }
  const t = mem.teachers.find((x) => x.teacherCode.toUpperCase() === code.toUpperCase());
  if (!t) return null;
  t.status = status;
  saveDemoStore(mem);
  return t;
}

async function deleteTeacher(code) {
  if (mode === "postgresql") {
    const { rowCount } = await pool.query("DELETE FROM teachers WHERE UPPER(teacher_code) = UPPER($1)", [code]);
    return rowCount > 0;
  }
  const idx = mem.teachers.findIndex((t) => t.teacherCode.toUpperCase() === code.toUpperCase());
  if (idx === -1) return false;
  const removed = mem.teachers[idx];
  mem.teachers.splice(idx, 1);
  for (const gc of mem.gradesClasses) {
    if (gc.classTeacherCode === removed.teacherCode) {
      gc.classTeacherId = null;
      gc.classTeacherCode = null;
      gc.classTeacherName = "Unassigned";
      syncStudentClassTeacher(gc.grade, gc.section, "Unassigned");
    }
  }
  saveDemoStore(mem);
  return true;
}

// ---------- ATTENDANCE ----------
async function listAttendance({ userType, personCode, grade, date } = {}) {
  if (mode === "postgresql") {
    const conds = [];
    const params = [];
    if (userType) {
      params.push(userType);
      conds.push(`user_type = $${params.length}`);
    }
    if (personCode) {
      params.push(personCode.toUpperCase());
      conds.push(`UPPER(person_code) = $${params.length}`);
    }
    if (grade) {
      params.push(Number(grade));
      conds.push(`grade = $${params.length}`);
    }
    if (date) {
      params.push(date);
      conds.push(`date = $${params.length}`);
    }
    const where = conds.length ? `WHERE ${conds.join(" AND ")}` : "";
    const { rows } = await pool.query(
      `SELECT id, user_type AS "userType", person_code AS "personCode", person_name AS "personName",
              grade, section, date, status, remarks, marked_by AS "markedBy"
       FROM attendance_records ${where} ORDER BY date DESC, id DESC`,
      params
    );
    return rows;
  }

  let rows = [...mem.attendanceRecords];
  if (userType) rows = rows.filter((a) => a.userType === userType);
  if (personCode) rows = rows.filter((a) => a.personCode.toUpperCase() === personCode.toUpperCase());
  if (grade) rows = rows.filter((a) => Number(a.grade) === Number(grade));
  if (date) rows = rows.filter((a) => a.date === date);
  return rows.sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);
}

async function upsertAttendance(record, markedBy) {
  const userType = record.userType;
  const personCode = record.personCode.trim().toUpperCase();
  const date = record.date;
  const status = record.status;

  if (mode === "postgresql") {
    const { rows } = await pool.query(
      `INSERT INTO attendance_records (user_type, person_code, person_name, grade, section, date, status, remarks, marked_by)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
       ON CONFLICT (user_type, person_code, date)
       DO UPDATE SET status = EXCLUDED.status, remarks = EXCLUDED.remarks, marked_by = EXCLUDED.marked_by
       RETURNING id, user_type AS "userType", person_code AS "personCode", person_name AS "personName",
                 grade, section, date, status, remarks, marked_by AS "markedBy"`,
      [
        userType,
        personCode,
        record.personName,
        record.grade ? Number(record.grade) : null,
        record.section || "A",
        date,
        status,
        record.remarks || "",
        markedBy,
      ]
    );
    return rows[0];
  }

  const existing = mem.attendanceRecords.find(
    (a) => a.userType === userType && a.personCode.toUpperCase() === personCode && a.date === date
  );
  if (existing) {
    existing.status = status;
    existing.remarks = record.remarks || "";
    existing.markedBy = markedBy;
    saveDemoStore(mem);
    return existing;
  }

  const entry = {
    id: nextId(mem.attendanceRecords),
    userType,
    personCode,
    personName: record.personName,
    grade: record.grade ? Number(record.grade) : null,
    section: record.section || "A",
    date,
    status,
    remarks: record.remarks || "",
    markedBy,
  };
  mem.attendanceRecords.unshift(entry);
  saveDemoStore(mem);
  return entry;
}

// ---------- TERM EXAMS ----------
async function listTermExams({ studentCode, grade, term } = {}) {
  if (mode === "postgresql") {
    const conds = [];
    const params = [];
    if (studentCode) {
      params.push(studentCode.toUpperCase());
      conds.push(`UPPER(student_code) = $${params.length}`);
    }
    if (grade) {
      params.push(Number(grade));
      conds.push(`grade = $${params.length}`);
    }
    if (term && term !== "all") {
      params.push(term);
      conds.push(`term = $${params.length}`);
    }
    const where = conds.length ? `WHERE ${conds.join(" AND ")}` : "";
    const { rows } = await pool.query(
      `SELECT id, student_code AS "studentCode", grade, term, academic_year AS "academicYear",
              subject, marks, remarks, entered_by AS "enteredBy"
       FROM term_exams ${where} ORDER BY term DESC, subject ASC`,
      params
    );
    return rows.map((r) => ({ ...r, marks: Number(r.marks), letterGrade: computeLetterGrade(r.marks) }));
  }

  let rows = [...mem.termExams];
  if (studentCode) rows = rows.filter((e) => e.studentCode.toUpperCase() === studentCode.toUpperCase());
  if (grade) rows = rows.filter((e) => Number(e.grade) === Number(grade));
  if (term && term !== "all") rows = rows.filter((e) => e.term === term);
  return rows
    .map((r) => ({ ...r, marks: Number(r.marks), letterGrade: computeLetterGrade(r.marks) }))
    .sort((a, b) => b.term.localeCompare(a.term) || a.subject.localeCompare(b.subject));
}

async function upsertTermExam(payload, enteredBy) {
  const studentCode = payload.studentCode.trim().toUpperCase();
  const term = payload.term;
  const academicYear = Number(payload.academicYear || 2026);
  const subject = payload.subject.trim();
  const marks = Number(payload.marks);
  const grade = Number(payload.grade);

  if (mode === "postgresql") {
    const { rows } = await pool.query(
      `INSERT INTO term_exams (student_code, grade, term, academic_year, subject, marks, remarks, entered_by)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
       ON CONFLICT (student_code, term, academic_year, subject)
       DO UPDATE SET marks = EXCLUDED.marks, remarks = EXCLUDED.remarks, entered_by = EXCLUDED.entered_by
       RETURNING id, student_code AS "studentCode", grade, term, academic_year AS "academicYear",
                 subject, marks, remarks, entered_by AS "enteredBy"`,
      [studentCode, grade, term, academicYear, subject, marks, payload.remarks || "", enteredBy]
    );
    return { ...rows[0], marks: Number(rows[0].marks), letterGrade: computeLetterGrade(rows[0].marks) };
  }

  const existing = mem.termExams.find(
    (e) =>
      e.studentCode.toUpperCase() === studentCode &&
      e.term === term &&
      Number(e.academicYear) === academicYear &&
      e.subject.toLowerCase() === subject.toLowerCase()
  );
  if (existing) {
    existing.marks = marks;
    existing.remarks = payload.remarks || "";
    existing.enteredBy = enteredBy;
    saveDemoStore(mem);
    return { ...existing, letterGrade: computeLetterGrade(existing.marks) };
  }

  const entry = {
    id: nextId(mem.termExams),
    studentCode,
    grade,
    term,
    academicYear,
    subject,
    marks,
    remarks: payload.remarks || "",
    enteredBy,
  };
  mem.termExams.unshift(entry);
  saveDemoStore(mem);
  return { ...entry, letterGrade: computeLetterGrade(entry.marks) };
}

// ---------- ANALYTICS ----------
async function getAnalytics() {
  const [students, teachers, grades, attendance, exams, events] = await Promise.all([
    listStudents(),
    listTeachers(),
    listGradesClasses(),
    listAttendance(),
    listTermExams(),
    listEvents(),
  ]);

  const studentAtt = attendance.filter((a) => a.userType === "student");
  const attendanceRate = studentAtt.length
    ? Math.round(
        (studentAtt.filter((a) => a.status === "present" || a.status === "late").length / studentAtt.length) * 100
      )
    : 0;

  const avgMarks = exams.length
    ? Number((exams.reduce((s, e) => s + Number(e.marks), 0) / exams.length).toFixed(1))
    : 0;

  return {
    dataSource: mode,
    totalStudents: students.length,
    approvedStudents: students.filter((s) => s.status === "approved").length,
    pendingStudents: students.filter((s) => s.status === "pending").length,
    totalTeachers: teachers.length,
    approvedTeachers: teachers.filter((t) => t.status === "approved").length,
    pendingTeachers: teachers.filter((t) => t.status === "pending").length,
    totalGrades: grades.length,
    assignedClassTeachers: grades.filter((g) => g.classTeacherName && g.classTeacherName !== "Unassigned").length,
    totalEvents: events.length,
    sportsEvents: events.filter((e) => e.category === "sports").length,
    specialFunctions: events.filter((e) => e.category === "function").length,
    announcements: events.filter((e) => e.category === "announcement").length,
    attendanceRate,
    avgMarks,
    gradeDistribution: grades.map((g) => ({
      grade: g.grade,
      label: `G${g.grade}`,
      students: g.studentCount,
      classTeacherName: g.classTeacherName,
    })),
  };
}

module.exports = {
  initStore,
  getMode,
  findUserByUsername,
  listEvents,
  createEvent,
  deleteEvent,
  listGradesClasses,
  getGradeDetails,
  assignClassTeacher,
  listStudents,
  getStudentByCode,
  createStudent,
  updateStudentStatus,
  deleteStudent,
  listTeachers,
  getTeacherByCode,
  createTeacher,
  updateTeacherStatus,
  deleteTeacher,
  listAttendance,
  upsertAttendance,
  listTermExams,
  upsertTermExam,
  getAnalytics,
};
