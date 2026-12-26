import React, { useEffect, useState } from "react";
import { X, Phone, MapPin, Calendar, UserCheck, BookOpen, Award, ClipboardCheck } from "lucide-react";
import { api } from "../api.js";
import StatusBadge from "./StatusBadge.jsx";

export default function ProfileModal({ target, onClose }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!target) return;
    setLoading(true);
    setError("");
    setData(null);

    const loader =
      target.type === "student" ? api.getStudent(target.code) : api.getTeacher(target.code);

    loader
      .then((res) => setData(res))
      .catch((err) => setError(err.message || "Failed to load profile."))
      .finally(() => setLoading(false));
  }, [target]);

  if (!target) return null;

  const isStudent = target.type === "student";
  const profile = data ? (isStudent ? data.student : data.teacher) : null;

  return (
    <div
      className="overlay overlay-drawer"
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <aside className="drawer-card">
        <div className="modal-header">
          <div>
            <span className="badge badge-gold" style={{ marginBottom: 8 }}>
              {isStudent ? "Student Profile" : "Teacher Profile"}
            </span>
            <h2 style={{ fontFamily: "var(--font-serif)", fontSize: "1.35rem" }}>
              {profile?.fullName || target.name || target.code}
            </h2>
            <p style={{ fontSize: "0.84rem", opacity: 0.85, marginTop: 2 }}>
              ID: {target.code}
              {profile?.grade ? ` • Grade ${profile.grade}-${profile.section || "A"}` : ""}
              {profile?.assignedGrade ? ` • Assigned Grade ${profile.assignedGrade}-${profile.assignedSection || "A"}` : ""}
            </p>
          </div>
          <button type="button" className="icon-close-light" onClick={onClose} aria-label="Close profile drawer">
            <X size={18} />
          </button>
        </div>

        <div style={{ padding: 24, display: "grid", gap: 18 }}>
          {loading && <p style={{ color: "var(--slate-500)" }}>Loading full profile details...</p>}
          {error && <div className="alert alert-error">{error}</div>}

          {profile && isStudent && (
            <>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <StatusBadge value={profile.status} />
                <span className="badge badge-emerald">Grade {profile.grade}-{profile.section}</span>
                {profile.house && <span className="badge badge-gold">{profile.house} House</span>}
              </div>

              <div className="grid-2">
                <div className="card card-pad" style={{ padding: 14, background: "var(--emerald-50)" }}>
                  <div style={{ fontSize: "0.75rem", color: "var(--slate-500)", fontWeight: 600 }}>Attendance Rate</div>
                  <div style={{ fontSize: "1.45rem", fontWeight: 800, color: "var(--emerald-900)" }}>
                    {data.summary?.attendanceRate ?? 0}%
                  </div>
                </div>
                <div className="card card-pad" style={{ padding: 14, background: "var(--gold-100)" }}>
                  <div style={{ fontSize: "0.75rem", color: "var(--slate-600)", fontWeight: 600 }}>Term Avg Marks</div>
                  <div style={{ fontSize: "1.45rem", fontWeight: 800, color: "var(--gold-600)" }}>
                    {data.summary?.examAverage ?? 0}
                  </div>
                </div>
              </div>

              <div className="card card-pad" style={{ padding: 16, display: "grid", gap: 9, fontSize: "0.89rem" }}>
                <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                  <Calendar size={15} color="#0f4c3a" /> <strong>DOB:</strong> {profile.dob || "Not provided"}
                </div>
                <div><strong>NIC Number:</strong> {profile.nicNumber || "Optional / Under age"}</div>
                <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                  <UserCheck size={15} color="#0f4c3a" /> <strong>Class Teacher:</strong> {profile.classTeacherName || "Unassigned"}
                </div>
                <div><strong>Parent / Guardian:</strong> {profile.parentName} ({profile.parentRelationship})</div>
                <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                  <Phone size={15} color="#0f4c3a" /> <strong>Parent Phone:</strong> {profile.parentPhone}
                </div>
                <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                  <MapPin size={15} color="#0f4c3a" /> <strong>Address:</strong> {profile.address || "Balaluwewa"}
                </div>
              </div>

              <div>
                <h3 style={{ display: "flex", alignItems: "center", gap: 7, fontSize: "0.96rem", marginBottom: 10 }}>
                  <ClipboardCheck size={17} color="#0f4c3a" /> Attendance Register ({data.attendance.length})
                </h3>
                {data.attendance.length === 0 ? (
                  <p style={{ fontSize: "0.85rem", color: "var(--slate-500)" }}>No attendance records yet.</p>
                ) : (
                  <div className="table-wrap">
                    <table className="table" style={{ minWidth: 360 }}>
                      <thead>
                        <tr><th>Date</th><th>Status</th><th>Remarks</th></tr>
                      </thead>
                      <tbody>
                        {data.attendance.slice(0, 8).map((a) => (
                          <tr key={a.id}>
                            <td>{a.date}</td>
                            <td><StatusBadge value={a.status} /></td>
                            <td style={{ color: "var(--slate-500)" }}>{a.remarks || "—"}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              <div>
                <h3 style={{ display: "flex", alignItems: "center", gap: 7, fontSize: "0.96rem", marginBottom: 10 }}>
                  <Award size={17} color="#b78223" /> Term Test Marks ({data.exams.length})
                </h3>
                {data.exams.length === 0 ? (
                  <p style={{ fontSize: "0.85rem", color: "var(--slate-500)" }}>No exam marks entered yet.</p>
                ) : (
                  <div className="table-wrap">
                    <table className="table" style={{ minWidth: 360 }}>
                      <thead>
                        <tr><th>Term</th><th>Subject</th><th>Marks</th><th>Grade</th></tr>
                      </thead>
                      <tbody>
                        {data.exams.map((ex) => (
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
                )}
              </div>
            </>
          )}

          {profile && !isStudent && (
            <>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <StatusBadge value={profile.status} />
                {profile.isClassTeacher && (
                  <span className="badge badge-gold">
                    Class Teacher — Grade {profile.assignedGrade}-{profile.assignedSection || "A"}
                  </span>
                )}
              </div>

              <div className="card card-pad" style={{ padding: 16, display: "grid", gap: 9, fontSize: "0.89rem" }}>
                <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                  <Calendar size={15} color="#0f4c3a" /> <strong>DOB:</strong> {profile.dob || "Not provided"}
                </div>
                <div><strong>NIC Number:</strong> {profile.nicNumber || "—"}</div>
                <div><strong>Qualification:</strong> {profile.qualification || "—"}</div>
                <div><strong>Joined Year:</strong> {profile.joinedYear || "—"}</div>
                <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                  <Phone size={15} color="#0f4c3a" /> <strong>Phone:</strong> {profile.phone || "—"}
                </div>
                <div><strong>Emergency Contact:</strong> {profile.emergencyContact || "—"} ({profile.emergencyPhone || "—"})</div>
                <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                  <MapPin size={15} color="#0f4c3a" /> <strong>Address:</strong> {profile.address || "—"}
                </div>
              </div>

              <div>
                <h3 style={{ display: "flex", alignItems: "center", gap: 7, fontSize: "0.96rem", marginBottom: 8 }}>
                  <BookOpen size={17} color="#0f4c3a" /> Subjects Taught
                </h3>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                  {(profile.subjects || []).map((sub) => (
                    <span key={sub} className="badge badge-emerald">{sub}</span>
                  ))}
                </div>
              </div>

              <div>
                <h3 style={{ fontSize: "0.96rem", marginBottom: 10 }}>
                  Recent Teacher Attendance ({data.attendance.length})
                </h3>
                {data.attendance.length === 0 ? (
                  <p style={{ fontSize: "0.85rem", color: "var(--slate-500)" }}>No attendance logs yet.</p>
                ) : (
                  <div className="table-wrap">
                    <table className="table" style={{ minWidth: 360 }}>
                      <thead><tr><th>Date</th><th>Status</th><th>Remarks</th></tr></thead>
                      <tbody>
                        {data.attendance.slice(0, 6).map((a) => (
                          <tr key={a.id}>
                            <td>{a.date}</td>
                            <td><StatusBadge value={a.status} /></td>
                            <td style={{ color: "var(--slate-500)" }}>{a.remarks || "—"}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {data.classStudents?.length > 0 && (
                <div>
                  <h3 style={{ fontSize: "0.96rem", marginBottom: 8 }}>
                    Students in Grade {profile.assignedGrade} ({data.classStudents.length})
                  </h3>
                  <div style={{ display: "grid", gap: 6 }}>
                    {data.classStudents.slice(0, 8).map((s) => (
                      <div key={s.studentCode} className="card" style={{ padding: "10px 14px", display: "flex", justifyContent: "space-between", fontSize: "0.87rem" }}>
                        <strong>{s.fullName}</strong>
                        <span style={{ color: "var(--slate-500)" }}>{s.studentCode}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </aside>
    </div>
  );
}
