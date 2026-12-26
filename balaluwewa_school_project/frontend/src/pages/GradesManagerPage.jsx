import React, { useCallback, useEffect, useState } from "react";
import { UserCheck, Users, GraduationCap, Save } from "lucide-react";
import { api } from "../api.js";
import { useAuth } from "../context/AuthContext.jsx";
import StatusBadge from "../components/StatusBadge.jsx";

export default function GradesManagerPage({ onOpenProfile, notify, onOpenLogin }) {
  const { user } = useAuth();
  const canEdit = user && (user.role === "principal" || user.role === "teacher");

  const [grades, setGrades] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [selectedGrade, setSelectedGrade] = useState(11);
  const [details, setDetails] = useState(null);
  const [teacherChoice, setTeacherChoice] = useState("");
  const [saving, setSaving] = useState(false);

  const loadAll = useCallback(async () => {
    const [gRes, tRes] = await Promise.all([api.getGrades(), api.getTeachers()]);
    setGrades(gRes.grades || []);
    setTeachers(tRes.teachers || []);
  }, []);

  const loadGrade = useCallback(async (gNum) => {
    const res = await api.getGradeDetails(gNum);
    setDetails(res);
    setTeacherChoice(res.classInfo?.classTeacherCode || "");
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  useEffect(() => {
    loadGrade(selectedGrade);
  }, [selectedGrade, loadGrade]);

  const handleAssign = async (e) => {
    e.preventDefault();
    if (!canEdit) {
      onOpenLogin();
      return;
    }
    if (!teacherChoice) return;
    setSaving(true);
    try {
      const updated = await api.assignClassTeacher(selectedGrade, "A", { teacherCode: teacherChoice });
      setDetails(updated);
      await loadAll();
      notify(`Updated Class Teacher for Grade ${selectedGrade}-A.`);
    } catch (err) {
      notify(err.message, "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="container page-section">
      <div className="section-header">
        <div>
          <span className="eyebrow">Academic Structure</span>
          <h1 className="page-title">Grades 1–13 Class Manager</h1>
          <p className="page-subtitle">
            Every grade from 1 to 13 displays its assigned Class Teacher, student count,
            and clickable student &amp; teacher lists.
          </p>
        </div>
      </div>

      <div className="grade-grid" style={{ marginBottom: 28 }}>
        {grades.map((g) => (
          <button
            key={g.grade}
            type="button"
            className={`card card-hover grade-card ${selectedGrade === g.grade ? "selected" : ""}`}
            onClick={() => setSelectedGrade(g.grade)}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
              <span className="grade-number">Grade {g.grade}-{g.section}</span>
              <span className="badge badge-slate">{g.roomNumber || `R-${g.grade}`}</span>
            </div>
            <div style={{ fontSize: "0.78rem", color: "var(--gold-600)", fontWeight: 700, marginBottom: 8 }}>
              {g.stream}
            </div>
            <div style={{ fontSize: "0.84rem", color: "var(--slate-700)", display: "flex", alignItems: "center", gap: 6, marginBottom: 10 }}>
              <UserCheck size={14} color="#0f4c3a" />
              <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {g.classTeacherName}
              </span>
            </div>
            <div style={{ display: "flex", gap: 12, fontSize: "0.78rem", color: "var(--slate-500)", fontWeight: 600 }}>
              <span><GraduationCap size={13} style={{ display: "inline", marginRight: 3 }} />{g.studentCount} Students</span>
              <span><Users size={13} style={{ display: "inline", marginRight: 3 }} />{g.teacherCount} Teachers</span>
            </div>
          </button>
        ))}
      </div>

      {details && (
        <section className="card card-pad">
          <div className="section-header" style={{ marginBottom: 18 }}>
            <div>
              <span className="badge badge-gold">Room {details.classInfo.roomNumber} • {details.classInfo.stream}</span>
              <h2 style={{ fontFamily: "var(--font-serif)", fontSize: "1.45rem", color: "var(--navy-900)", marginTop: 6 }}>
                Grade {details.classInfo.grade}-{details.classInfo.section} Overview
              </h2>
              <p style={{ fontSize: "0.9rem", color: "var(--slate-600)" }}>
                Current Class Teacher: <strong style={{ color: "var(--emerald-900)" }}>{details.classInfo.classTeacherName}</strong>
              </p>
            </div>

            <form onSubmit={handleAssign} style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
              <select
                className="select"
                style={{ width: 250 }}
                value={teacherChoice}
                onChange={(e) => setTeacherChoice(e.target.value)}
                disabled={!canEdit}
              >
                <option value="">Select Class Teacher...</option>
                {teachers.map((t) => (
                  <option key={t.teacherCode} value={t.teacherCode}>
                    {t.fullName} ({t.teacherCode})
                  </option>
                ))}
              </select>
              {canEdit ? (
                <button type="submit" className="btn btn-primary btn-sm" disabled={saving || !teacherChoice}>
                  <Save size={14} /> {saving ? "Saving..." : "Assign Class Teacher"}
                </button>
              ) : (
                <button type="button" className="btn btn-outline btn-sm" onClick={onOpenLogin}>
                  Login as Principal/Teacher to edit
                </button>
              )}
            </form>
          </div>

          <div className="grid-2">
            <div>
              <h3 style={{ fontSize: "1rem", marginBottom: 10 }}>
                Class Students ({details.students.length})
              </h3>
              {details.students.length === 0 ? (
                <p style={{ color: "var(--slate-500)", fontSize: "0.88rem" }}>No students enrolled in this grade yet.</p>
              ) : (
                <div style={{ display: "grid", gap: 8 }}>
                  {details.students.map((s) => (
                    <button
                      key={s.studentCode}
                      type="button"
                      className="card card-hover"
                      style={{ padding: "12px 16px", display: "flex", justifyContent: "space-between", alignItems: "center", textAlign: "left" }}
                      onClick={() => onOpenProfile({ type: "student", code: s.studentCode, name: s.fullName })}
                    >
                      <div>
                        <div style={{ fontWeight: 700, color: "var(--navy-900)" }}>{s.fullName}</div>
                        <div style={{ fontSize: "0.78rem", color: "var(--slate-500)" }}>{s.studentCode} • Parent: {s.parentName}</div>
                      </div>
                      <StatusBadge value={s.status} />
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div>
              <h3 style={{ fontSize: "1rem", marginBottom: 10 }}>
                Assigned Teachers ({details.teachers.length})
              </h3>
              {details.teachers.length === 0 ? (
                <p style={{ color: "var(--slate-500)", fontSize: "0.88rem" }}>No teachers assigned to this grade yet.</p>
              ) : (
                <div style={{ display: "grid", gap: 8 }}>
                  {details.teachers.map((t) => (
                    <button
                      key={t.teacherCode}
                      type="button"
                      className="card card-hover"
                      style={{ padding: "12px 16px", display: "flex", justifyContent: "space-between", alignItems: "center", textAlign: "left" }}
                      onClick={() => onOpenProfile({ type: "teacher", code: t.teacherCode, name: t.fullName })}
                    >
                      <div>
                        <div style={{ fontWeight: 700, color: "var(--navy-900)" }}>{t.fullName}</div>
                        <div style={{ fontSize: "0.78rem", color: "var(--slate-500)" }}>{(t.subjects || []).join(", ")}</div>
                      </div>
                      {t.isClassTeacher ? (
                        <span className="badge badge-gold">Class Teacher</span>
                      ) : (
                        <StatusBadge value={t.status} />
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
