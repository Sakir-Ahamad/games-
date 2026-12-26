import React, { useEffect, useState } from "react";
import { Search, Users, GraduationCap, ChevronRight } from "lucide-react";
import { api } from "../api.js";
import StatusBadge from "../components/StatusBadge.jsx";

export default function DirectoryPage({ onOpenProfile }) {
  const [tab, setTab] = useState("students");
  const [q, setQ] = useState("");
  const [grade, setGrade] = useState("");
  const [students, setStudents] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    const params = { q: q.trim(), grade };
    Promise.all([api.getStudents(params), api.getTeachers(params)])
      .then(([sRes, tRes]) => {
        setStudents(sRes.students || []);
        setTeachers(tRes.teachers || []);
      })
      .finally(() => setLoading(false));
  }, [q, grade]);

  return (
    <div className="container page-section">
      <div className="section-header">
        <div>
          <span className="eyebrow">School Directory &amp; Explorer</span>
          <h1 className="page-title">Students &amp; Teachers Directory</h1>
          <p className="page-subtitle">
            Search, filter by Grade 1–13, and click any student or teacher row to open
            their full profile drawer with attendance records and term test marks.
          </p>
        </div>

        <div className="tabs">
          <button
            type="button"
            className={`tab-btn ${tab === "students" ? "active" : ""}`}
            onClick={() => setTab("students")}
          >
            <GraduationCap size={14} style={{ display: "inline", marginRight: 5 }} />
            Students ({students.length})
          </button>
          <button
            type="button"
            className={`tab-btn ${tab === "teachers" ? "active" : ""}`}
            onClick={() => setTab("teachers")}
          >
            <Users size={14} style={{ display: "inline", marginRight: 5 }} />
            Teachers ({teachers.length})
          </button>
        </div>
      </div>

      <div className="toolbar">
        <div className="search-wrap">
          <Search size={16} className="search-icon" />
          <input
            type="search"
            className="input input-search"
            placeholder={tab === "students" ? "Search student name, ID, parent..." : "Search teacher name, ID, subject..."}
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>

        <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
          <select
            className="select"
            style={{ width: 170 }}
            value={grade}
            onChange={(e) => setGrade(e.target.value)}
            aria-label="Filter by grade"
          >
            <option value="">All Grades (1–13)</option>
            {Array.from({ length: 13 }, (_, i) => i + 1).map((g) => (
              <option key={g} value={g}>Grade {g}</option>
            ))}
          </select>
          {(q || grade) && (
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => { setQ(""); setGrade(""); }}>
              Reset
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <div className="card card-pad" style={{ textAlign: "center", color: "var(--slate-500)" }}>
          Loading directory...
        </div>
      ) : tab === "students" ? (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Student ID</th>
                <th>Student Name</th>
                <th>Grade / Class</th>
                <th>Class Teacher</th>
                <th>Parent / Guardian</th>
                <th>Status</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {students.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: "center", color: "var(--slate-500)", padding: 28 }}>
                    No students match your search.
                  </td>
                </tr>
              ) : (
                students.map((s) => (
                  <tr
                    key={s.studentCode}
                    className="clickable"
                    onClick={() => onOpenProfile({ type: "student", code: s.studentCode, name: s.fullName })}
                  >
                    <td><code style={{ fontWeight: 600, color: "var(--emerald-900)" }}>{s.studentCode}</code></td>
                    <td>
                      <div style={{ fontWeight: 700, color: "var(--navy-900)" }}>{s.fullName}</div>
                      <div style={{ fontSize: "0.78rem", color: "var(--slate-500)" }}>{s.house || "—"} House</div>
                    </td>
                    <td><span className="badge badge-emerald">Grade {s.grade}-{s.section || "A"}</span></td>
                    <td>{s.classTeacherName || "Unassigned"}</td>
                    <td>
                      <div>{s.parentName}</div>
                      <div style={{ fontSize: "0.78rem", color: "var(--slate-500)" }}>{s.parentPhone}</div>
                    </td>
                    <td><StatusBadge value={s.status} /></td>
                    <td><ChevronRight size={16} color="#94a3b8" /></td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Teacher ID</th>
                <th>Teacher Name</th>
                <th>Subjects</th>
                <th>Assigned Grade</th>
                <th>Role</th>
                <th>Status</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {teachers.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: "center", color: "var(--slate-500)", padding: 28 }}>
                    No teachers match your search.
                  </td>
                </tr>
              ) : (
                teachers.map((t) => (
                  <tr
                    key={t.teacherCode}
                    className="clickable"
                    onClick={() => onOpenProfile({ type: "teacher", code: t.teacherCode, name: t.fullName })}
                  >
                    <td><code style={{ fontWeight: 600, color: "var(--emerald-900)" }}>{t.teacherCode}</code></td>
                    <td>
                      <div style={{ fontWeight: 700, color: "var(--navy-900)" }}>{t.fullName}</div>
                      <div style={{ fontSize: "0.78rem", color: "var(--slate-500)" }}>{t.qualification || "Faculty"}</div>
                    </td>
                    <td>
                      <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
                        {(t.subjects || []).slice(0, 3).map((sub) => (
                          <span key={sub} className="badge badge-slate">{sub}</span>
                        ))}
                      </div>
                    </td>
                    <td>{t.assignedGrade ? `Grade ${t.assignedGrade}-${t.assignedSection || "A"}` : "—"}</td>
                    <td>
                      {t.isClassTeacher ? (
                        <span className="badge badge-gold">Class Teacher</span>
                      ) : (
                        <span className="badge badge-slate">Subject Teacher</span>
                      )}
                    </td>
                    <td><StatusBadge value={t.status} /></td>
                    <td><ChevronRight size={16} color="#94a3b8" /></td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
