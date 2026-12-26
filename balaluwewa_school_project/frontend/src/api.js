const TOKEN_KEY = "bmmv_portal_jwt";

export function getToken() {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setToken(token) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    // ignore storage failures
  }
}

async function request(url, options = {}) {
  const token = getToken();
  const headers = {
    "Content-Type": "application/json",
    ...(options.headers || {}),
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  let res;
  try {
    res = await fetch(url, { ...options, headers });
  } catch {
    const err = new Error("Unable to reach the school server. Ensure the backend is running on port 5000.");
    err.status = 0;
    throw err;
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || "Request failed. Please try again.");
    err.status = res.status;
    throw err;
  }
  return data;
}

export const api = {
  health: () => request("/api/health"),
  login: (username, password, role) =>
    request("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ username, password, role }),
    }),
  me: () => request("/api/auth/me"),

  getAnalytics: () => request("/api/analytics"),
  getEvents: (category) =>
    request(`/api/events${category && category !== "all" ? `?category=${encodeURIComponent(category)}` : ""}`),
  createEvent: (payload) => request("/api/events", { method: "POST", body: JSON.stringify(payload) }),
  deleteEvent: (id) => request(`/api/events/${id}`, { method: "DELETE" }),

  getGrades: () => request("/api/grades"),
  getGradeDetails: (grade) => request(`/api/grades/${grade}`),
  assignClassTeacher: (grade, section, payload) =>
    request(`/api/grades/${grade}/class-teacher`, {
      method: "PUT",
      body: JSON.stringify({ section, ...payload }),
    }),

  getStudents: (params = {}) => {
    const qs = new URLSearchParams();
    if (params.q) qs.set("q", params.q);
    if (params.grade) qs.set("grade", params.grade);
    if (params.status && params.status !== "all") qs.set("status", params.status);
    const query = qs.toString();
    return request(`/api/students${query ? `?${query}` : ""}`);
  },
  getStudent: (code) => request(`/api/students/${encodeURIComponent(code)}`),
  createStudent: (payload) => request("/api/students", { method: "POST", body: JSON.stringify(payload) }),
  updateStudentStatus: (code, status) =>
    request(`/api/students/${encodeURIComponent(code)}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    }),
  deleteStudent: (code) => request(`/api/students/${encodeURIComponent(code)}`, { method: "DELETE" }),

  getTeachers: (params = {}) => {
    const qs = new URLSearchParams();
    if (params.q) qs.set("q", params.q);
    if (params.grade) qs.set("grade", params.grade);
    if (params.status && params.status !== "all") qs.set("status", params.status);
    const query = qs.toString();
    return request(`/api/teachers${query ? `?${query}` : ""}`);
  },
  getTeacher: (code) => request(`/api/teachers/${encodeURIComponent(code)}`),
  createTeacher: (payload) => request("/api/teachers", { method: "POST", body: JSON.stringify(payload) }),
  updateTeacherStatus: (code, status) =>
    request(`/api/teachers/${encodeURIComponent(code)}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    }),
  deleteTeacher: (code) => request(`/api/teachers/${encodeURIComponent(code)}`, { method: "DELETE" }),

  getAttendance: (params = {}) => {
    const qs = new URLSearchParams();
    if (params.userType) qs.set("userType", params.userType);
    if (params.personCode) qs.set("personCode", params.personCode);
    if (params.grade) qs.set("grade", params.grade);
    if (params.date) qs.set("date", params.date);
    const query = qs.toString();
    return request(`/api/attendance${query ? `?${query}` : ""}`);
  },
  saveAttendance: (payload) => request("/api/attendance", { method: "POST", body: JSON.stringify(payload) }),

  getTermExams: (params = {}) => {
    const qs = new URLSearchParams();
    if (params.studentCode) qs.set("studentCode", params.studentCode);
    if (params.grade) qs.set("grade", params.grade);
    if (params.term && params.term !== "all") qs.set("term", params.term);
    const query = qs.toString();
    return request(`/api/term-exams${query ? `?${query}` : ""}`);
  },
  saveTermExam: (payload) => request("/api/term-exams", { method: "POST", body: JSON.stringify(payload) }),
};
