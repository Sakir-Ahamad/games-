import React, { useEffect, useState } from "react";
import { CheckCircle2, ArrowLeft, ArrowRight, Lock, UserPlus, GraduationCap } from "lucide-react";
import { api } from "../api.js";
import { useAuth } from "../context/AuthContext.jsx";

const STUDENT_STEPS = ["Identity", "Parent Details", "Address & House", "Grade & Teacher"];
const TEACHER_STEPS = ["Identity", "Contact & Emergency", "Address & Subjects", "Class Assignment"];

export default function FormsPage({ notify, onOpenLogin }) {
  const { user } = useAuth();
  const canSubmit = user && (user.role === "principal" || user.role === "teacher");

  const [formType, setFormType] = useState("student");
  const [step, setStep] = useState(0);
  const [grades, setGrades] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const [errors, setErrors] = useState({});

  const [studentForm, setStudentForm] = useState({
    studentCode: "",
    fullName: "",
    dob: "",
    nicNumber: "",
    gender: "Male",
    parentName: "",
    parentRelationship: "Father",
    parentPhone: "",
    address: "",
    house: "Emerald",
    grade: "11",
    section: "A",
    classTeacherName: "",
  });

  const [teacherForm, setTeacherForm] = useState({
    teacherCode: "",
    fullName: "",
    dob: "",
    nicNumber: "",
    phone: "",
    emergencyContact: "",
    emergencyPhone: "",
    address: "",
    qualification: "",
    subjects: "",
    joinedYear: "2026",
    assignedGrade: "11",
    assignedSection: "A",
    isClassTeacher: false,
  });

  useEffect(() => {
    api.getGrades().then((res) => {
      const list = res.grades || [];
      setGrades(list);
      const g11 = list.find((g) => g.grade === 11);
      if (g11) {
        setStudentForm((p) => ({ ...p, classTeacherName: g11.classTeacherName || "" }));
      }
    });
  }, []);

  const updateStudent = (key, val) => {
    setStudentForm((prev) => {
      const next = { ...prev, [key]: val };
      if (key === "grade") {
        const match = grades.find((g) => g.grade === Number(val));
        next.classTeacherName = match ? match.classTeacherName : "";
      }
      return next;
    });
    if (errors[key]) setErrors((p) => ({ ...p, [key]: "" }));
  };

  const updateTeacher = (key, val) => {
    setTeacherForm((prev) => ({ ...prev, [key]: val }));
    if (errors[key]) setErrors((p) => ({ ...p, [key]: "" }));
  };

  const validateCurrentStep = () => {
    const e = {};
    if (formType === "student") {
      if (step === 0) {
        if (!studentForm.studentCode.trim()) e.studentCode = "Student ID is required.";
        if (!studentForm.fullName.trim()) e.fullName = "Student Name is required.";
      }
      if (step === 1) {
        if (!studentForm.parentName.trim()) e.parentName = "Parent/Guardian Name is required.";
        if (!studentForm.parentPhone.trim()) e.parentPhone = "Parent phone number is required.";
      }
      if (step === 3) {
        const g = Number(studentForm.grade);
        if (Number.isNaN(g) || g < 1 || g > 13) e.grade = "Select a grade between 1 and 13.";
      }
    } else {
      if (step === 0) {
        if (!teacherForm.teacherCode.trim()) e.teacherCode = "Teacher ID is required.";
        if (!teacherForm.fullName.trim()) e.fullName = "Teacher Name is required.";
      }
      if (step === 1) {
        if (!teacherForm.phone.trim()) e.phone = "Contact phone is required.";
      }
      if (step === 2) {
        if (!teacherForm.subjects.trim()) e.subjects = "Enter at least one subject.";
      }
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleNext = () => {
    if (!validateCurrentStep()) return;
    setStep((s) => Math.min(s + 1, 3));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!canSubmit) {
      onOpenLogin();
      return;
    }
    if (!validateCurrentStep()) return;
    setSubmitting(true);
    setSuccessMsg("");
    try {
      if (formType === "student") {
        const res = await api.createStudent(studentForm);
        setSuccessMsg(
          `Student "${res.student.fullName}" (${res.student.studentCode}) registered in Grade ${res.student.grade}-${res.student.section} with status: ${res.student.status}.`
        );
        notify("Student registration saved!");
        setStudentForm((p) => ({ ...p, studentCode: "", fullName: "", dob: "", nicNumber: "", parentName: "", parentPhone: "", address: "" }));
      } else {
        const res = await api.createTeacher(teacherForm);
        setSuccessMsg(
          `Teacher "${res.teacher.fullName}" (${res.teacher.teacherCode}) saved with status: ${res.teacher.status}.`
        );
        notify("Teacher registration saved!");
        setTeacherForm((p) => ({ ...p, teacherCode: "", fullName: "", dob: "", nicNumber: "", phone: "", emergencyContact: "", emergencyPhone: "", address: "", subjects: "", qualification: "", isClassTeacher: false }));
      }
      setStep(0);
    } catch (err) {
      notify(err.message, "error");
    } finally {
      setSubmitting(false);
    }
  };

  const steps = formType === "student" ? STUDENT_STEPS : TEACHER_STEPS;

  return (
    <div className="container page-section">
      <div className="gform-shell">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap", marginBottom: 18 }}>
          <div className="tabs">
            <button
              type="button"
              className={`tab-btn ${formType === "student" ? "active" : ""}`}
              onClick={() => { setFormType("student"); setStep(0); setErrors({}); setSuccessMsg(""); }}
            >
              <GraduationCap size={14} style={{ display: "inline", marginRight: 5 }} /> Add Student Wizard
            </button>
            <button
              type="button"
              className={`tab-btn ${formType === "teacher" ? "active" : ""}`}
              onClick={() => { setFormType("teacher"); setStep(0); setErrors({}); setSuccessMsg(""); }}
            >
              <UserPlus size={14} style={{ display: "inline", marginRight: 5 }} /> Add Teacher Wizard
            </button>
          </div>
        </div>

        {!canSubmit && (
          <div className="alert alert-info" style={{ marginBottom: 16, justifyContent: "space-between", alignItems: "center", flexWrap: "wrap" }}>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 7 }}>
              <Lock size={15} /> Preview mode — sign in as Principal or Teacher to submit records to the database.
            </span>
            <button type="button" className="btn btn-primary btn-sm" onClick={onOpenLogin}>Login</button>
          </div>
        )}

        {successMsg && (
          <div className="alert alert-success" style={{ marginBottom: 16 }}>
            <CheckCircle2 size={18} style={{ flexShrink: 0, marginTop: 1 }} />
            <span>{successMsg}</span>
          </div>
        )}

        <div className="gform-banner">
          <span className="eyebrow">Google-Form-Style Data Entry Wizard</span>
          <h1 className="page-title" style={{ marginTop: 10 }}>
            {formType === "student" ? "Student Admission & Profile Form" : "Teacher Registration & Assignment Form"}
          </h1>
          <p className="page-subtitle">
            Complete the 4 quick steps below. Fields marked <span className="req">*</span> are required.
          </p>

          <div className="gform-step-track">
            {steps.map((label, idx) => (
              <button
                key={label}
                type="button"
                className={`step-pill ${idx === step ? "active" : idx < step ? "done" : ""}`}
                onClick={() => setStep(idx)}
              >
                <span>{idx + 1}.</span>
                <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{label}</span>
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={handleSubmit}>
          {formType === "student" && step === 0 && (
            <>
              <div className="gform-question">
                <label className="field-label">Student ID <span className="req">*</span></label>
                <div className="field-hint">Example: BMMV-2026-205</div>
                <input className="input" value={studentForm.studentCode} onChange={(e) => updateStudent("studentCode", e.target.value)} placeholder="BMMV-2026-205" />
                {errors.studentCode && <div className="field-err">{errors.studentCode}</div>}
              </div>
              <div className="gform-question">
                <label className="field-label">Student Full Name <span className="req">*</span></label>
                <input className="input" value={studentForm.fullName} onChange={(e) => updateStudent("fullName", e.target.value)} placeholder="Enter full name" />
                {errors.fullName && <div className="field-err">{errors.fullName}</div>}
              </div>
              <div className="grid-2">
                <div className="gform-question">
                  <label className="field-label">Date of Birth (DOB)</label>
                  <input className="input" type="date" value={studentForm.dob} onChange={(e) => updateStudent("dob", e.target.value)} />
                </div>
                <div className="gform-question">
                  <label className="field-label">Gender</label>
                  <select className="select" value={studentForm.gender} onChange={(e) => updateStudent("gender", e.target.value)}>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                  </select>
                </div>
              </div>
              <div className="gform-question">
                <label className="field-label">NIC Number (Optional for younger grades)</label>
                <input className="input" value={studentForm.nicNumber} onChange={(e) => updateStudent("nicNumber", e.target.value)} placeholder="e.g. 201072801425 (leave blank if under age)" />
              </div>
            </>
          )}

          {formType === "student" && step === 1 && (
            <>
              <div className="gform-question">
                <label className="field-label">Parent / Guardian Name <span className="req">*</span></label>
                <input className="input" value={studentForm.parentName} onChange={(e) => updateStudent("parentName", e.target.value)} placeholder="Father or Mother full name" />
                {errors.parentName && <div className="field-err">{errors.parentName}</div>}
              </div>
              <div className="grid-2">
                <div className="gform-question">
                  <label className="field-label">Relationship</label>
                  <select className="select" value={studentForm.parentRelationship} onChange={(e) => updateStudent("parentRelationship", e.target.value)}>
                    <option value="Father">Father</option>
                    <option value="Mother">Mother</option>
                    <option value="Guardian">Guardian</option>
                  </select>
                </div>
                <div className="gform-question">
                  <label className="field-label">Parent Phone Number <span className="req">*</span></label>
                  <input className="input" value={studentForm.parentPhone} onChange={(e) => updateStudent("parentPhone", e.target.value)} placeholder="+94 77 123 4567" />
                  {errors.parentPhone && <div className="field-err">{errors.parentPhone}</div>}
                </div>
              </div>
            </>
          )}

          {formType === "student" && step === 2 && (
            <>
              <div className="gform-question">
                <label className="field-label">Residential Address</label>
                <textarea className="textarea" value={studentForm.address} onChange={(e) => updateStudent("address", e.target.value)} placeholder="Street address, Balaluwewa" />
              </div>
              <div className="gform-question">
                <label className="field-label">Sports House</label>
                <select className="select" value={studentForm.house} onChange={(e) => updateStudent("house", e.target.value)}>
                  <option value="Emerald">Emerald House</option>
                  <option value="Sapphire">Sapphire House</option>
                  <option value="Ruby">Ruby House</option>
                  <option value="Gold">Gold House</option>
                </select>
              </div>
            </>
          )}

          {formType === "student" && step === 3 && (
            <>
              <div className="grid-2">
                <div className="gform-question">
                  <label className="field-label">Grade (1 to 13) <span className="req">*</span></label>
                  <select className="select" value={studentForm.grade} onChange={(e) => updateStudent("grade", e.target.value)}>
                    {Array.from({ length: 13 }, (_, i) => i + 1).map((g) => (
                      <option key={g} value={g}>Grade {g}</option>
                    ))}
                  </select>
                  {errors.grade && <div className="field-err">{errors.grade}</div>}
                </div>
                <div className="gform-question">
                  <label className="field-label">Section / Class</label>
                  <select className="select" value={studentForm.section} onChange={(e) => updateStudent("section", e.target.value)}>
                    <option value="A">Section A</option>
                    <option value="B">Section B</option>
                  </select>
                </div>
              </div>
              <div className="gform-question">
                <label className="field-label">Class Teacher Name</label>
                <div className="field-hint">Auto-filled from the Grades 1–13 Class Manager (editable if needed).</div>
                <input className="input" value={studentForm.classTeacherName} onChange={(e) => updateStudent("classTeacherName", e.target.value)} placeholder="Class teacher full name" />
              </div>
            </>
          )}

          {formType === "teacher" && step === 0 && (
            <>
              <div className="gform-question">
                <label className="field-label">Teacher ID <span className="req">*</span></label>
                <div className="field-hint">Example: TCH-015</div>
                <input className="input" value={teacherForm.teacherCode} onChange={(e) => updateTeacher("teacherCode", e.target.value)} placeholder="TCH-015" />
                {errors.teacherCode && <div className="field-err">{errors.teacherCode}</div>}
              </div>
              <div className="gform-question">
                <label className="field-label">Teacher Full Name <span className="req">*</span></label>
                <input className="input" value={teacherForm.fullName} onChange={(e) => updateTeacher("fullName", e.target.value)} placeholder="e.g. Mrs. A. F. Safna" />
                {errors.fullName && <div className="field-err">{errors.fullName}</div>}
              </div>
              <div className="grid-2">
                <div className="gform-question">
                  <label className="field-label">Date of Birth (DOB)</label>
                  <input className="input" type="date" value={teacherForm.dob} onChange={(e) => updateTeacher("dob", e.target.value)} />
                </div>
                <div className="gform-question">
                  <label className="field-label">NIC Number</label>
                  <input className="input" value={teacherForm.nicNumber} onChange={(e) => updateTeacher("nicNumber", e.target.value)} placeholder="e.g. 199164501234" />
                </div>
              </div>
            </>
          )}

          {formType === "teacher" && step === 1 && (
            <>
              <div className="gform-question">
                <label className="field-label">Primary Contact Phone <span className="req">*</span></label>
                <input className="input" value={teacherForm.phone} onChange={(e) => updateTeacher("phone", e.target.value)} placeholder="+94 77 000 0000" />
                {errors.phone && <div className="field-err">{errors.phone}</div>}
              </div>
              <div className="grid-2">
                <div className="gform-question">
                  <label className="field-label">Parent / Emergency Contact Name</label>
                  <input className="input" value={teacherForm.emergencyContact} onChange={(e) => updateTeacher("emergencyContact", e.target.value)} placeholder="Name & relationship" />
                </div>
                <div className="gform-question">
                  <label className="field-label">Emergency Contact Phone</label>
                  <input className="input" value={teacherForm.emergencyPhone} onChange={(e) => updateTeacher("emergencyPhone", e.target.value)} placeholder="+94 71 000 0000" />
                </div>
              </div>
            </>
          )}

          {formType === "teacher" && step === 2 && (
            <>
              <div className="gform-question">
                <label className="field-label">Residential Address</label>
                <textarea className="textarea" value={teacherForm.address} onChange={(e) => updateTeacher("address", e.target.value)} placeholder="Street address, Balaluwewa" />
              </div>
              <div className="gform-question">
                <label className="field-label">Subjects Taught <span className="req">*</span></label>
                <div className="field-hint">Separate multiple subjects with commas (e.g. Mathematics, Science, ICT).</div>
                <input className="input" value={teacherForm.subjects} onChange={(e) => updateTeacher("subjects", e.target.value)} placeholder="Mathematics, ICT" />
                {errors.subjects && <div className="field-err">{errors.subjects}</div>}
              </div>
              <div className="grid-2">
                <div className="gform-question">
                  <label className="field-label">Qualification</label>
                  <input className="input" value={teacherForm.qualification} onChange={(e) => updateTeacher("qualification", e.target.value)} placeholder="B.Sc. / B.Ed. / PGDE" />
                </div>
                <div className="gform-question">
                  <label className="field-label">Joined Year</label>
                  <input className="input" type="number" min="1980" max="2030" value={teacherForm.joinedYear} onChange={(e) => updateTeacher("joinedYear", e.target.value)} />
                </div>
              </div>
            </>
          )}

          {formType === "teacher" && step === 3 && (
            <>
              <div className="grid-2">
                <div className="gform-question">
                  <label className="field-label">Assigned Grade (1 to 13)</label>
                  <select className="select" value={teacherForm.assignedGrade} onChange={(e) => updateTeacher("assignedGrade", e.target.value)}>
                    {Array.from({ length: 13 }, (_, i) => i + 1).map((g) => (
                      <option key={g} value={g}>Grade {g}</option>
                    ))}
                  </select>
                </div>
                <div className="gform-question">
                  <label className="field-label">Section</label>
                  <select className="select" value={teacherForm.assignedSection} onChange={(e) => updateTeacher("assignedSection", e.target.value)}>
                    <option value="A">Section A</option>
                    <option value="B">Section B</option>
                  </select>
                </div>
              </div>
              <div className="gform-question">
                <label style={{ display: "flex", alignItems: "center", gap: 10, cursor: "pointer", fontWeight: 600 }}>
                  <input
                    type="checkbox"
                    style={{ width: 17, height: 17, accentColor: "#0f4c3a" }}
                    checked={teacherForm.isClassTeacher}
                    onChange={(e) => updateTeacher("isClassTeacher", e.target.checked)}
                  />
                  Assign as Class Teacher for Grade {teacherForm.assignedGrade}-{teacherForm.assignedSection}
                </label>
              </div>
            </>
          )}

          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 18 }}>
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => setStep((s) => Math.max(0, s - 1))}
              disabled={step === 0}
            >
              <ArrowLeft size={16} /> Back
            </button>

            {step < 3 ? (
              <button type="button" className="btn btn-primary" onClick={handleNext}>
                Next Step <ArrowRight size={16} />
              </button>
            ) : (
              <button type="submit" className="btn btn-gold" disabled={submitting}>
                <CheckCircle2 size={16} /> {submitting ? "Submitting..." : `Submit ${formType === "student" ? "Student" : "Teacher"} Form`}
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
