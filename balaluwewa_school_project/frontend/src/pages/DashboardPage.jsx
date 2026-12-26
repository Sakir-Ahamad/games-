import React, { useCallback, useEffect, useState } from "react";
import {
  Users,
  GraduationCap,
  CheckCircle2,
  ClipboardCheck,
  Award,
  Calendar,
  TrendingUp,
  Layers,
  UserCheck,
  Trash2,
} from "lucide-react";
import { api } from "../api.js";
import { useAuth } from "../context/AuthContext.jsx";
import StatusBadge from "../components/StatusBadge.jsx";

export default function DashboardPage({ onNavigate, onOpenProfile, notify }) {
  const { user, linkedProfile, refreshMe } = useAuth();
  if (!user) return null;

  if (user.role === "principal") {
    return <PrincipalDashboard onNavigate={onNavigate} onOpenProfile={onOpenProfile} notify={notify} />;
  }
  if (user.role === "teacher") {
    return <TeacherDashboard user={user} linkedProfile={linkedProfile} onOpenProfile={onOpenProfile} notify={notify} onRefresh={refreshMe} />;
  }
  return <StudentParentDashboard user={user} linkedProfile={linkedProfile} onNavigate={onNavigate} />;
}

/* ==================== PRINCIPAL DASHBOARD ==================== */
function PrincipalDashboard({ onNavigate, onOpenProfile, notify }) {
  const [stats, setStats] = useState(null);
  const [students, setStudents] = useState([]);
  const [teachers, setTeachers] = useState([]);

  const load = useCallback(async () => {
    const [aRes, sRes, tRes] = await Promise.all([
      api.getAnalytics(),
      api.getStudents(),
      api.getTeachers(),
    ]);
    setStats(aRes);
    setStudents(sRes.students || []);
    setTeachers(tRes.teachers || []);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const setStudentStatus = async (code, status) => {
    try {
      await api.updateStudentStatus(code, status);
      await load();
      notify(`Student ${code} marked as ${status}.`);
    } catch (err) {
      notify(err.message, "error");
    }
  };

  const setTeacherStatus = async (code, status) => {
    try {
      await api.updateTeacherStatus(code, status);
      await load();
      notify(`Teacher ${code} marked as ${status}.`);
    } catch (err) {
      notify(err.message, "error");
    }
  };

  const removeStudent = async (code) => {
    try {
      await api.deleteStudent(code);
      await load();
      notify(`Student ${code} removed.`);
    } catch (err) {
      notify(err.message, "error");
    }
  };

  const maxCount = Math.max(...(stats?.gradeDistribution?.map((g) => g.students) || [1]), 1);
  const pendingStudents = students.filter((s) => s.status === "pending");
  const pendingTeachers = teachers.filter((t) => t.status === "pending");

  return (
    <div className="container page-section">
      <div className="section-header">
        <div>
          <span className="eyebrow eyebrow-gold">Principal Office • Data Source: {stats?.dataSource || "loading"}</span>
          <h1 className="page-title">School Overview &amp; Administration</h1>
          <p className="page-subtitle">
            Full management view for A/ Balaluwewa Muslim Maha Vidhyalayam across Grades 1–13.
          </p>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <button type="button" className="btn btn-outline btn-sm" onClick={() => onNavigate("grades")}>
            <Layers size={14} /> Manage Grades 1–13
          </button>
          <button type="button" className="btn btn-primary btn-sm" onClick={() => onNavigate("events")}>
            <Calendar size={14} /> Manage Events
          </button>
        </div>
      </div>

      <div className="grid-4" style={{ marginBottom: 24 }}>
        <div className="card kpi-card">
          <div className="kpi-icon" style={{ background: "var(--emerald-100)", color: "var(--emerald-900)" }}><GraduationCap size={20} /></div>
          <div className="kpi-val">{stats?.totalStudents ?? 0}</div>
          <div className="kpi-label">Total Students ({stats?.pendingStudents ?? 0} pending)</div>
        </div>
        <div className="card kpi-card">
          <div className="kpi-icon" style={{ background: "var(--info-100)", color: "var(--info-700)" }}><Users size={20} /></div>
          <div className="kpi-val">{stats?.totalTeachers ?? 0}</div>
          <div className="kpi-label">Total Teachers ({stats?.pendingTeachers ?? 0} pending)</div>
        </div>
        <div className="card kpi-card">
          <div className="kpi-icon" style={{ background: "var(--gold-100)", color: "var(--gold-600)" }}><TrendingUp size={20} /></div>
          <div className="kpi-val">{stats ? `${stats.attendanceRate}%` : "0%"}</div>
          <div className="kpi-label">Student Attendance Rate</div>
        </div>
        <div className="card kpi-card">
          <div className="kpi-icon" style={{ background: "var(--indigo-100)", color: "var(--indigo-700)" }}><Award size={20} /></div>
          <div className="kpi-val">{stats?.avgMarks ?? 0}</div>
          <div className="kpi-label">Average Term Marks</div>
        </div>
      </div>

      {/* Grade 1-13 Bar Chart */}
      <section className="card card-pad" style={{ marginBottom: 24 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
          <h2 style={{ fontSize: "1.1rem", color: "var(--navy-900)" }}>Enrollment Distribution (Grades 1–13)</h2>
          <span className="badge badge-emerald">
            {stats?.assignedClassTeachers ?? 0} / 13 Class Teachers Assigned
          </span>
        </div>
        <div className="bar-chart">
          {(stats?.gradeDistribution || []).map((g) => (
            <div key={g.grade} className="bar-col" title={`Grade ${g.grade}: ${g.students} students (${g.classTeacherName})`}>
              <span style={{ fontSize: "0.72rem", fontWeight: 700, color: "var(--emerald-900)" }}>{g.students}</span>
              <div
                className="bar-fill"
                style={{ height: `${Math.max((g.students / maxCount) * 115, g.students > 0 ? 18 : 6)}px` }}
              />
              <span className="bar-label">{g.label}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Pending Approvals */}
      <section className="grid-2" style={{ marginBottom: 24 }}>
        <div className="card card-pad">
          <h2 style={{ fontSize: "1.05rem", marginBottom: 12 }}>Pending Student Approvals ({pendingStudents.length})</h2>
          {pendingStudents.length === 0 ? (
            <p style={{ color: "var(--slate-500)", fontSize: "0.88rem" }}>All student registrations are approved.</p>
          ) : (
            <div style={{ display: "grid", gap: 10 }}>
              {pendingStudents.map((s) => (
                <div key={s.studentCode} className="card" style={{ padding: 12, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
                  <button type="button" style={{ textAlign: "left" }} onClick={() => onOpenProfile({ type: "student", code: s.studentCode, name: s.fullName })}>
                    <div style={{ fontWeight: 700 }}>{s.fullName}</div>
                    <div style={{ fontSize: "0.78rem", color: "var(--slate-500)" }}>{s.studentCode} • Grade {s.grade}</div>
                  </button>
                  <button type="button" className="btn btn-primary btn-sm" onClick={() => setStudentStatus(s.studentCode, "approved")}>
                    <CheckCircle2 size={14} /> Approve
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card card-pad">
          <h2 style={{ fontSize: "1.05rem", marginBottom: 12 }}>Pending Teacher Approvals ({pendingTeachers.length})</h2>
          {pendingTeachers.length === 0 ? (
            <p style={{ color: "var(--slate-500)", fontSize: "0.88rem" }}>All teacher profiles are approved.</p>
          ) : (
            <div style={{ display: "grid", gap: 10 }}>
              {pendingTeachers.map((t) => (
                <div key={t.teacherCode} className="card" style={{ padding: 12, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
                  <button type="button" style={{ textAlign: "left" }} onClick={() => onOpenProfile({ type: "teacher", code: t.teacherCode, name: t.fullName })}>
                    <div style={{ fontWeight: 700 }}>{t.fullName}</div>
                    <div style={{ fontSize: "0.78rem", color: "var(--slate-500)" }}>{t.teacherCode} • Grade {t.assignedGrade || "—"}</div>
                  </button>
                  <button type="button" className="btn btn-primary btn-sm" onClick={() => setTeacherStatus(t.teacherCode, "approved")}>
                    <CheckCircle2 size={14} /> Approve
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Quick Manage Students Table */}
      <section className="card card-pad">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14, flexWrap: "wrap", gap: 8 }}>
          <h2 style={{ fontSize: "1.08rem" }}>Manage Students</h2>
          <button type="button" className="btn btn-outline btn-sm" onClick={() => onNavigate("forms")}>+ Add Student</button>
        </div>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr><th>ID</th><th>Name</th><th>Grade</th><th>Class Teacher</th><th>Status</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {students.slice(0, 10).map((s) => (
                <tr key={s.studentCode}>
                  <td><code>{s.studentCode}</code></td>
                  <td>
                    <button
                      type="button"
                      style={{ fontWeight: 700, color: "var(--emerald-900)" }}
                      onClick={() => onOpenProfile({ type: "student", code: s.studentCode, name: s.fullName })}
                    >
                      {s.fullName}
                    </button>
                  </td>
                  <td>Grade {s.grade}-{s.section}</td>
                  <td>{s.classTeacherName}</td>
                  <td><StatusBadge value={s.status} /></td>
                  <td>
                    <div style={{ display: "flex", gap: 6 }}>
                      {s.status !== "approved" && (
                        <button type="button" className="btn btn-primary btn-sm" onClick={() => setStudentStatus(s.studentCode, "approved")}>Approve</button>
                      )}
                      <button type="button" className="btn btn-danger btn-sm" onClick={() => removeStudent(s.studentCode)} aria-label="Delete student">
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

/* ==================== TEACHER DASHBOARD ==================== */
function TeacherDashboard({ user, linkedProfile, onOpenProfile, notify, onRefresh }) {
  const teacher = linkedProfile?.teacher;
  const classStudents = linkedProfile?.classStudents || [];
  const today = new Date().toISOString().slice(0, 10);

  const [attForm, setAttForm] = useState({
    userType: "student",
    personCode: classStudents[0]?.studentCode || "BMMV-2026-101",
    date: today,
    status: "present",
    remarks: "",
  });

  const [markForm, setMarkForm] = useState({
    studentCode: classStudents[0]?.studentCode || "BMMV-2026-101",
    term: "Term 2",
    subject: "Mathematics",
    marks: "85",
    remarks: "",
  });

  const [selfStatus, setSelfStatus] = useState("present");

  const markTeacherAttendance = async () => {
    if (!teacher) return;
    try {
      await api.saveAttendance({
        userType: "teacher",
        personCode: teacher.teacherCode,
        personName: teacher.fullName,
        grade: teacher.assignedGrade,
        section: teacher.assignedSection || "A",
        date: today,
        status: selfStatus,
        remarks: "Marked via Teacher Dashboard",
      });
      await onRefresh();
      notify(`Teacher attendance saved (${selfStatus}) for ${today}.`);
    } catch (err) {
      notify(err.message, "error");
    }
  };

  const submitStudentAttendance = async (e) => {
    e.preventDefault();
    const stu = classStudents.find((s) => s.studentCode === attForm.personCode);
    try {
      await api.saveAttendance({
        userType: "student",
        personCode: attForm.personCode,
        personName: stu?.fullName || attForm.personCode,
        grade: stu?.grade || teacher?.assignedGrade || 11,
        section: stu?.section || "A",
        date: attForm.date,
        status: attForm.status,
        remarks: attForm.remarks,
      });
      await onRefresh();
      notify(`Attendance saved for ${stu?.fullName || attForm.personCode}.`);
      setAttForm((p) => ({ ...p, remarks: "" }));
    } catch (err) {
      notify(err.message, "error");
    }
  };

  const submitMarks = async (e) => {
    e.preventDefault();
    const stu = classStudents.find((s) => s.studentCode === markForm.studentCode);
    try {
      await api.saveTermExam({
        studentCode: markForm.studentCode,
        grade: stu?.grade || teacher?.assignedGrade || 11,
        term: markForm.term,
        subject: markForm.subject,
        marks: Number(markForm.marks),
        remarks: markForm.remarks,
      });
      notify(`Term marks recorded for ${stu?.fullName || markForm.studentCode}.`);
      setMarkForm((p) => ({ ...p, remarks: "" }));
    } catch (err) {
      notify(err.message, "error");
    }
  };

  return (
    <div className="container page-section">
      <div className="section-header">
        <div>
          <span className="eyebrow">Teacher Portal • {teacher?.teacherCode || "Faculty"}</span>
          <h1 className="page-title">Welcome, {user.displayName}</h1>
          <p className="page-subtitle">
            {teacher?.isClassTeacher
              ? `Class Teacher for Grade ${teacher.assignedGrade}-${teacher.assignedSection || "A"} • Subjects: ${(teacher.subjects || []).join(", ")}`
              : "Manage daily attendance registers and enter student term test marks."}
          </p>
        </div>
      </div>

      {/* Teacher Self Attendance */}
      <section className="card card-pad" style={{ marginBottom: 22 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 14 }}>
          <div>
            <h2 style={{ fontSize: "1.08rem", display: "flex", alignItems: "center", gap: 7 }}>
              <UserCheck size={18} color="#0f4c3a" /> Teacher Attendance Register ({today})
            </h2>
            <p style={{ fontSize: "0.85rem", color: "var(--slate-600)" }}>Record your daily presence directly in the school register.</p>
          </div>
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <select className="select" style={{ width: 140 }} value={selfStatus} onChange={(e) => setSelfStatus(e.target.value)}>
              <option value="present">Present</option>
              <option value="late">Late</option>
              <option value="absent">Absent</option>
              <option value="excused">Excused</option>
            </select>
            <button type="button" className="btn btn-primary btn-sm" onClick={markTeacherAttendance}>Mark My Attendance</button>
          </div>
        </div>
      </section>

      <div className="grid-2" style={{ marginBottom: 24 }}>
        {/* Student Attendance Entry */}
        <form onSubmit={submitStudentAttendance} className="card card-pad" style={{ display: "grid", gap: 12 }}>
          <h2 style={{ fontSize: "1.06rem", display: "flex", alignItems: "center", gap: 7 }}>
            <ClipboardCheck size={18} color="#0f4c3a" /> Mark Student Attendance
          </h2>
          <div>
            <label className="field-label">Student</label>
            <select className="select" value={attForm.personCode} onChange={(e) => setAttForm({ ...attForm, personCode: e.target.value })}>
              {classStudents.map((s) => (
                <option key={s.studentCode} value={s.studentCode}>{s.fullName} ({s.studentCode})</option>
              ))}
            </select>
          </div>
          <div className="grid-2">
            <div>
              <label className="field-label">Date</label>
              <input className="input" type="date" value={attForm.date} onChange={(e) => setAttForm({ ...attForm, date: e.target.value })} />
            </div>
            <div>
              <label className="field-label">Status</label>
              <select className="select" value={attForm.status} onChange={(e) => setAttForm({ ...attForm, status: e.target.value })}>
                <option value="present">Present</option>
                <option value="absent">Absent</option>
                <option value="late">Late</option>
                <option value="excused">Excused</option>
              </select>
            </div>
          </div>
          <div>
            <label className="field-label">Remarks</label>
            <input className="input" value={attForm.remarks} onChange={(e) => setAttForm({ ...attForm, remarks: e.target.value })} placeholder="Optional note" />
          </div>
          <button type="submit" className="btn btn-primary">Save Attendance Record</button>
        </form>

        {/* Term Test Marks Entry */}
        <form onSubmit={submitMarks} className="card card-pad" style={{ display: "grid", gap: 12 }}>
          <h2 style={{ fontSize: "1.06rem", display: "flex", alignItems: "center", gap: 7 }}>
            <Award size={18} color="#b78223" /> Enter Term Test Marks
          </h2>
          <div>
            <label className="field-label">Student</label>
            <select className="select" value={markForm.studentCode} onChange={(e) => setMarkForm({ ...markForm, studentCode: e.target.value })}>
              {classStudents.map((s) => (
                <option key={s.studentCode} value={s.studentCode}>{s.fullName} ({s.studentCode})</option>
              ))}
            </select>
          </div>
          <div className="grid-2">
            <div>
              <label className="field-label">Term</label>
              <select className="select" value={markForm.term} onChange={(e) => setMarkForm({ ...markForm, term: e.target.value })}>
                <option value="Term 1">Term 1</option>
                <option value="Term 2">Term 2</option>
                <option value="Term 3">Term 3</option>
              </select>
            </div>
            <div>
              <label className="field-label">Marks (0–100)</label>
              <input className="input" type="number" min="0" max="100" required value={markForm.marks} onChange={(e) => setMarkForm({ ...markForm, marks: e.target.value })} />
            </div>
          </div>
          <div>
            <label className="field-label">Subject</label>
            <input className="input" required value={markForm.subject} onChange={(e) => setMarkForm({ ...markForm, subject: e.target.value })} placeholder="e.g. Mathematics" />
          </div>
          <button type="submit" className="btn btn-gold">Save Term Marks</button>
        </form>
      </div>

      {/* Assigned Class Students */}
      <section className="card card-pad">
        <h2 style={{ fontSize: "1.06rem", marginBottom: 12 }}>
          Assigned Class — Grade {teacher?.assignedGrade || "—"}-{teacher?.assignedSection || "A"} ({classStudents.length} Students)
        </h2>
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Student ID</th><th>Student Name</th><th>Parent Contact</th><th>House</th><th>Status</th></tr></thead>
            <tbody>
              {classStudents.map((s) => (
                <tr key={s.studentCode} className="clickable" onClick={() => onOpenProfile({ type: "student", code: s.studentCode, name: s.fullName })}>
                  <td><code>{s.studentCode}</code></td>
                  <td style={{ fontWeight: 700, color: "var(--emerald-900)" }}>{s.fullName}</td>
                  <td>{s.parentName} ({s.parentPhone})</td>
                  <td>{s.house}</td>
                  <td><StatusBadge value={s.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

/* ==================== STUDENT & PARENT DASHBOARD ==================== */
function StudentParentDashboard({ user, linkedProfile, onNavigate }) {
  const isParent = user.role === "parent";
  const stu = linkedProfile?.student;
  const attendance = linkedProfile?.attendance || [];
  const exams = linkedProfile?.exams || [];
  const summary = linkedProfile?.summary || {};
  const [events, setEvents] = useState([]);

  useEffect(() => {
    api.getEvents().then((d) => setEvents((d.events || []).slice(0, 4))).catch(() => {});
  }, []);

  return (
    <div className="container page-section">
      <div className="section-header">
        <div>
          <span className="eyebrow">{isParent ? "Parent Read-Only Portal" : "Student Portal"}</span>
          <h1 className="page-title">
            {isParent ? `Child Overview: ${stu?.fullName || "Student"}` : `Welcome, ${stu?.fullName || user.displayName}`}
          </h1>
          <p className="page-subtitle">
            {stu ? `Grade ${stu.grade}-${stu.section} • ID: ${stu.studentCode} • Class Teacher: ${stu.classTeacherName}` : "Your linked academic record."}
          </p>
        </div>
      </div>

      {stu && (
        <>
          <div className="grid-4" style={{ marginBottom: 24 }}>
            <div className="card kpi-card">
              <div className="kpi-icon" style={{ background: "var(--emerald-100)", color: "var(--emerald-900)" }}><ClipboardCheck size={20} /></div>
              <div className="kpi-val">{summary.attendanceRate ?? 0}%</div>
              <div className="kpi-label">Attendance Rate ({summary.presentDays ?? 0} present)</div>
            </div>
            <div className="card kpi-card">
              <div className="kpi-icon" style={{ background: "var(--gold-100)", color: "var(--gold-600)" }}><Award size={20} /></div>
              <div className="kpi-val">{summary.examAverage ?? 0}</div>
              <div className="kpi-label">Term Test Average</div>
            </div>
            <div className="card kpi-card">
              <div className="kpi-icon" style={{ background: "var(--info-100)", color: "var(--info-700)" }}><GraduationCap size={20} /></div>
              <div className="kpi-val">G{stu.grade}-{stu.section}</div>
              <div className="kpi-label">{stu.house} House</div>
            </div>
            <div className="card kpi-card">
              <div className="kpi-icon" style={{ background: "var(--indigo-100)", color: "var(--indigo-700)" }}><UserCheck size={20} /></div>
              <div className="kpi-val" style={{ fontSize: "1.05rem" }}>{stu.classTeacherName}</div>
              <div className="kpi-label">Class Teacher</div>
            </div>
          </div>

          <div className="grid-2" style={{ marginBottom: 24 }}>
            <section className="card card-pad">
              <h2 style={{ fontSize: "1.06rem", marginBottom: 12 }}>Daily Attendance Register</h2>
              <div className="table-wrap">
                <table className="table" style={{ minWidth: 320 }}>
                  <thead><tr><th>Date</th><th>Status</th><th>Remarks</th></tr></thead>
                  <tbody>
                    {attendance.map((a) => (
                      <tr key={a.id}>
                        <td>{a.date}</td>
                        <td><StatusBadge value={a.status} /></td>
                        <td style={{ color: "var(--slate-500)" }}>{a.remarks || "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="card card-pad">
              <h2 style={{ fontSize: "1.06rem", marginBottom: 12 }}>Term Test Marks</h2>
              <div className="table-wrap">
                <table className="table" style={{ minWidth: 320 }}>
                  <thead><tr><th>Term</th><th>Subject</th><th>Marks</th><th>Grade</th></tr></thead>
                  <tbody>
                    {exams.map((ex) => (
                      <tr key={ex.id}>
                        <td>{ex.term}</td>
                        <td><strong>{ex.subject}</strong></td>
                        <td>{ex.marks}</td>
                        <td><span className="badge badge-emerald">{ex.letterGrade}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        </>
      )}

      <section className="card card-pad">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
          <h2 style={{ fontSize: "1.06rem" }}>Upcoming School Events &amp; Notices</h2>
          <button type="button" className="btn btn-outline btn-sm" onClick={() => onNavigate("events")}>See All</button>
        </div>
        <div className="grid-2">
          {events.map((ev) => (
            <div key={ev.id} className="card" style={{ padding: 14 }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                <StatusBadge value={ev.category} />
                <span style={{ fontSize: "0.78rem", color: "var(--slate-500)" }}>{ev.eventDate}</span>
              </div>
              <div style={{ fontWeight: 700 }}>{ev.title}</div>
              <div style={{ fontSize: "0.82rem", color: "var(--slate-600)" }}>{ev.venue}</div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
