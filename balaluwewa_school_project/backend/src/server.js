const path = require("path");
const fs = require("fs");
const express = require("express");
const cors = require("cors");
const { loadEnvFile } = require("./env");
loadEnvFile();

const { verifyPassword, signToken, requireAuth, requireRole } = require("./auth");
const store = require("./store");

const app = express();
const PORT = process.env.PORT || 5000;

app.use(
  cors({
    origin: true,
    credentials: true,
  })
);
app.use(express.json());

// ---------- Health & Info ----------
app.get("/api/health", (_req, res) => {
  res.json({
    status: "ok",
    school: "A/ Balaluwewa Muslim Maha Vidhyalayam",
    dataSource: store.getMode(),
    timestamp: new Date().toISOString(),
  });
});

// ---------- Auth ----------
app.post("/api/auth/login", async (req, res, next) => {
  try {
    const username = typeof req.body?.username === "string" ? req.body.username.trim() : "";
    const password = typeof req.body?.password === "string" ? req.body.password : "";
    const expectedRole = typeof req.body?.role === "string" ? req.body.role.trim().toLowerCase() : "";

    if (!username || !password) {
      return res.status(400).json({ error: "Username and password are required." });
    }

    const user = await store.findUserByUsername(username);
    if (!user || !verifyPassword(password, user.passwordHash)) {
      return res.status(401).json({ error: "Invalid username or password." });
    }

    if (expectedRole && user.role !== expectedRole) {
      return res.status(403).json({
        error: `This account belongs to the "${user.role}" role. Please switch to the matching role tab.`,
      });
    }

    const safeUser = {
      id: user.id,
      role: user.role,
      username: user.username,
      displayName: user.displayName,
      email: user.email || "",
      linkedRefId: user.linkedRefId || null,
    };
    const token = signToken(safeUser);
    return res.json({ token, user: safeUser });
  } catch (err) {
    next(err);
  }
});

app.get("/api/auth/me", requireAuth, async (req, res, next) => {
  try {
    let linkedProfile = null;
    if ((req.user.role === "student" || req.user.role === "parent") && req.user.linkedRefId) {
      linkedProfile = await store.getStudentByCode(req.user.linkedRefId);
    } else if (req.user.role === "teacher" && req.user.linkedRefId) {
      linkedProfile = await store.getTeacherByCode(req.user.linkedRefId);
    }
    res.json({ user: req.user, linkedProfile });
  } catch (err) {
    next(err);
  }
});

// ---------- Public Summary & Events ----------
app.get("/api/events", async (req, res, next) => {
  try {
    const events = await store.listEvents(req.query.category);
    res.json({ events });
  } catch (err) {
    next(err);
  }
});

app.post("/api/events", requireAuth, requireRole("principal"), async (req, res, next) => {
  try {
    const title = String(req.body?.title || "").trim();
    const category = String(req.body?.category || "").trim().toLowerCase();
    const eventDate = String(req.body?.eventDate || "").trim();
    const venue = String(req.body?.venue || "").trim();
    const description = String(req.body?.description || "").trim();
    const featured = Boolean(req.body?.featured);

    if (!title || !["function", "sports", "announcement"].includes(category) || !eventDate || !description) {
      return res.status(400).json({ error: "Title, valid category, date, and description are required." });
    }
    const created = await store.createEvent(
      { title, category, eventDate, venue, description, featured },
      req.user.displayName
    );
    res.status(201).json({ event: created });
  } catch (err) {
    next(err);
  }
});

app.delete("/api/events/:id", requireAuth, requireRole("principal"), async (req, res, next) => {
  try {
    const ok = await store.deleteEvent(req.params.id);
    if (!ok) return res.status(404).json({ error: "Event not found." });
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

// ---------- Grades 1–13 & Class Manager ----------
app.get("/api/grades", async (_req, res, next) => {
  try {
    const grades = await store.listGradesClasses();
    res.json({ grades });
  } catch (err) {
    next(err);
  }
});

app.get("/api/grades/:grade", async (req, res, next) => {
  try {
    const gradeNum = Number(req.params.grade);
    if (Number.isNaN(gradeNum) || gradeNum < 1 || gradeNum > 13) {
      return res.status(400).json({ error: "Grade must be between 1 and 13." });
    }
    const details = await store.getGradeDetails(gradeNum);
    if (!details) return res.status(404).json({ error: "Grade not found." });
    res.json(details);
  } catch (err) {
    next(err);
  }
});

app.put(
  "/api/grades/:grade/class-teacher",
  requireAuth,
  requireRole("principal", "teacher"),
  async (req, res, next) => {
    try {
      const gradeNum = Number(req.params.grade);
      const section = String(req.body?.section || "A").trim().toUpperCase();
      const teacherRef = String(req.body?.teacherCode || req.body?.classTeacherName || "").trim();
      if (Number.isNaN(gradeNum) || gradeNum < 1 || gradeNum > 13 || !teacherRef) {
        return res.status(400).json({ error: "Valid grade (1–13) and teacher are required." });
      }
      const updated = await store.assignClassTeacher(gradeNum, section, teacherRef);
      if (!updated) return res.status(404).json({ error: "Grade or teacher not found." });
      res.json(updated);
    } catch (err) {
      next(err);
    }
  }
);

// ---------- Students ----------
app.get("/api/students", async (req, res, next) => {
  try {
    const students = await store.listStudents({
      q: req.query.q,
      grade: req.query.grade,
      status: req.query.status,
    });
    res.json({ students });
  } catch (err) {
    next(err);
  }
});

app.get("/api/students/:code", async (req, res, next) => {
  try {
    const detail = await store.getStudentByCode(req.params.code);
    if (!detail) return res.status(404).json({ error: "Student not found." });
    res.json(detail);
  } catch (err) {
    next(err);
  }
});

app.post("/api/students", requireAuth, requireRole("principal", "teacher"), async (req, res, next) => {
  try {
    const body = req.body || {};
    const grade = Number(body.grade);
    if (!body.studentCode?.trim() || !body.fullName?.trim() || !body.parentName?.trim() || !body.parentPhone?.trim()) {
      return res.status(400).json({
        error: "Student ID, Student Name, Parent Name, and Parent Phone are required.",
      });
    }
    if (Number.isNaN(grade) || grade < 1 || grade > 13) {
      return res.status(400).json({ error: "Grade must be between 1 and 13." });
    }
    const status = req.user.role === "principal" ? "approved" : "pending";
    const created = await store.createStudent({ ...body, grade, status });
    res.status(201).json({ student: created });
  } catch (err) {
    if (err.status === 409) return res.status(409).json({ error: err.message });
    next(err);
  }
});

app.patch("/api/students/:code/status", requireAuth, requireRole("principal"), async (req, res, next) => {
  try {
    const status = String(req.body?.status || "").trim();
    if (!["approved", "pending", "inactive"].includes(status)) {
      return res.status(400).json({ error: "Status must be approved, pending, or inactive." });
    }
    const updated = await store.updateStudentStatus(req.params.code, status);
    if (!updated) return res.status(404).json({ error: "Student not found." });
    res.json({ student: updated });
  } catch (err) {
    next(err);
  }
});

app.delete("/api/students/:code", requireAuth, requireRole("principal"), async (req, res, next) => {
  try {
    const ok = await store.deleteStudent(req.params.code);
    if (!ok) return res.status(404).json({ error: "Student not found." });
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

// ---------- Teachers ----------
app.get("/api/teachers", async (req, res, next) => {
  try {
    const teachers = await store.listTeachers({
      q: req.query.q,
      grade: req.query.grade,
      status: req.query.status,
    });
    res.json({ teachers });
  } catch (err) {
    next(err);
  }
});

app.get("/api/teachers/:code", async (req, res, next) => {
  try {
    const detail = await store.getTeacherByCode(req.params.code);
    if (!detail) return res.status(404).json({ error: "Teacher not found." });
    res.json(detail);
  } catch (err) {
    next(err);
  }
});

app.post("/api/teachers", requireAuth, requireRole("principal", "teacher"), async (req, res, next) => {
  try {
    const body = req.body || {};
    if (!body.teacherCode?.trim() || !body.fullName?.trim()) {
      return res.status(400).json({ error: "Teacher ID and Teacher Name are required." });
    }
    const status = req.user.role === "principal" ? "approved" : "pending";
    const created = await store.createTeacher({ ...body, status });
    res.status(201).json({ teacher: created });
  } catch (err) {
    if (err.status === 409) return res.status(409).json({ error: err.message });
    next(err);
  }
});

app.patch("/api/teachers/:code/status", requireAuth, requireRole("principal"), async (req, res, next) => {
  try {
    const status = String(req.body?.status || "").trim();
    if (!["approved", "pending", "inactive"].includes(status)) {
      return res.status(400).json({ error: "Status must be approved, pending, or inactive." });
    }
    const updated = await store.updateTeacherStatus(req.params.code, status);
    if (!updated) return res.status(404).json({ error: "Teacher not found." });
    res.json({ teacher: updated });
  } catch (err) {
    next(err);
  }
});

app.delete("/api/teachers/:code", requireAuth, requireRole("principal"), async (req, res, next) => {
  try {
    const ok = await store.deleteTeacher(req.params.code);
    if (!ok) return res.status(404).json({ error: "Teacher not found." });
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

// ---------- Attendance ----------
app.get("/api/attendance", requireAuth, async (req, res, next) => {
  try {
    const filters = {
      userType: req.query.userType,
      personCode: req.query.personCode,
      grade: req.query.grade,
      date: req.query.date,
    };
    if (req.user.role === "student" || req.user.role === "parent") {
      filters.userType = "student";
      filters.personCode = req.user.linkedRefId;
    }
    const records = await store.listAttendance(filters);
    res.json({ records });
  } catch (err) {
    next(err);
  }
});

app.post("/api/attendance", requireAuth, requireRole("principal", "teacher"), async (req, res, next) => {
  try {
    const body = req.body || {};
    const validStatuses = ["present", "absent", "late", "excused"];
    if (
      !["student", "teacher"].includes(body.userType) ||
      !body.personCode?.trim() ||
      !body.personName?.trim() ||
      !body.date ||
      !validStatuses.includes(body.status)
    ) {
      return res.status(400).json({
        error: "userType, personCode, personName, date, and valid status are required.",
      });
    }
    const saved = await store.upsertAttendance(body, req.user.displayName);
    res.status(201).json({ record: saved });
  } catch (err) {
    next(err);
  }
});

// ---------- Term Exams ----------
app.get("/api/term-exams", requireAuth, async (req, res, next) => {
  try {
    const filters = {
      studentCode: req.query.studentCode,
      grade: req.query.grade,
      term: req.query.term,
    };
    if (req.user.role === "student" || req.user.role === "parent") {
      filters.studentCode = req.user.linkedRefId;
    }
    const exams = await store.listTermExams(filters);
    res.json({ exams });
  } catch (err) {
    next(err);
  }
});

app.post("/api/term-exams", requireAuth, requireRole("principal", "teacher"), async (req, res, next) => {
  try {
    const body = req.body || {};
    const marks = Number(body.marks);
    const grade = Number(body.grade);
    if (
      !body.studentCode?.trim() ||
      !body.subject?.trim() ||
      !["Term 1", "Term 2", "Term 3"].includes(body.term) ||
      Number.isNaN(marks) ||
      marks < 0 ||
      marks > 100 ||
      Number.isNaN(grade) ||
      grade < 1 ||
      grade > 13
    ) {
      return res.status(400).json({
        error: "studentCode, grade (1–13), term (Term 1/2/3), subject, and marks (0–100) are required.",
      });
    }
    const saved = await store.upsertTermExam(body, req.user.displayName);
    res.status(201).json({ exam: saved });
  } catch (err) {
    next(err);
  }
});

// ---------- Analytics ----------
app.get("/api/analytics", async (_req, res, next) => {
  try {
    const stats = await store.getAnalytics();
    res.json(stats);
  } catch (err) {
    next(err);
  }
});

// ---------- Serve Frontend Static Build ----------
const distPath = path.join(__dirname, "..", "..", "frontend", "dist");
if (fs.existsSync(distPath)) {
  app.use(express.static(distPath));
  app.get("/{*splat}", (_req, res) => {
    res.sendFile(path.join(distPath, "index.html"));
  });
}

// ---------- Error Handler ----------
app.use((err, _req, res, _next) => {
  console.error("API error:", err);
  res.status(500).json({ error: "Internal server error." });
});

store.initStore().then(() => {
  app.listen(PORT, () => {
    console.log(`BMMV School Portal API running at http://localhost:${PORT} (mode: ${store.getMode()})`);
  });
});
