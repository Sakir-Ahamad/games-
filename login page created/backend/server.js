const crypto = require("crypto");
const path = require("path");
const fs = require("fs");
const express = require("express");
const cors = require("cors");

// Load backend/.env automatically without external dependencies.
// Existing process.env values take precedence over file values.
function loadEnvFile(envPath) {
  if (!fs.existsSync(envPath)) return;
  const content = fs.readFileSync(envPath, "utf8");
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eqIndex = line.indexOf("=");
    if (eqIndex <= 0) continue;
    const key = line.slice(0, eqIndex).trim();
    let value = line.slice(eqIndex + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (process.env[key] === undefined) {
      process.env[key] = value;
    }
  }
}

loadEnvFile(path.join(__dirname, ".env"));

const app = express();
const PORT = process.env.PORT || 5000;
const SESSION_TTL_MS = 1000 * 60 * 60 * 8; // 8 hours
const MAX_AUDIT_LOGS = 500;

const DATA_DIR = path.join(__dirname, "data");
const LOGIN_LOGS_FILE = path.join(DATA_DIR, "login-logs.json");

app.use(
  cors({
    origin: true,
    credentials: true,
  })
);
app.use(express.json());

// Admin credentials read from environment variables (.env) with safe local fallback
const ADMIN_USERNAME = (process.env.ADMIN_USERNAME || "Sakir").trim();
const ADMIN_PASSWORD_RAW = process.env.ADMIN_PASSWORD || "Sakir2159";
if (!process.env.ADMIN_PASSWORD) {
  console.warn(
    "ADMIN_PASSWORD is not set in environment; using local default fallback. Configure backend/.env for custom credentials."
  );
}
const ADMIN_SALT = crypto.randomBytes(16).toString("hex");
const ADMIN_PASSWORD_HASH = hashPassword(ADMIN_PASSWORD_RAW, ADMIN_SALT);

function hashPassword(password, salt) {
  return crypto.scryptSync(password, salt, 64).toString("hex");
}

function verifyPassword(password, salt, storedHash) {
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(storedHash, "hex");
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

// Persistent login audit log helpers (never store plaintext passwords)
function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function loadLoginLogs() {
  try {
    ensureDataDir();
    if (!fs.existsSync(LOGIN_LOGS_FILE)) {
      return [];
    }
    const raw = fs.readFileSync(LOGIN_LOGS_FILE, "utf8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    console.error("Failed to read login logs, starting fresh:", err.message);
    return [];
  }
}

function persistLoginLogs(logs) {
  try {
    ensureDataDir();
    fs.writeFileSync(LOGIN_LOGS_FILE, JSON.stringify(logs, null, 2), "utf8");
  } catch (err) {
    console.error("Failed to persist login logs:", err.message);
  }
}

const loginLogs = loadLoginLogs();
const sessions = new Map();
const contactSubmissions = [];

function getClientIp(req) {
  const forwarded = req.headers["x-forwarded-for"];
  if (typeof forwarded === "string" && forwarded.trim()) {
    return forwarded.split(",")[0].trim();
  }
  const ip = req.socket?.remoteAddress || req.ip || "unknown";
  return ip.replace(/^::ffff:/, "");
}

function recordLoginEvent({ identifier, role, status, req, reason = "" }) {
  const entry = {
    id: `log_${crypto.randomBytes(6).toString("hex")}`,
    timestamp: new Date().toISOString(),
    identifier: identifier || "(empty)",
    role,
    status,
    ip: getClientIp(req),
    userAgent: typeof req.headers["user-agent"] === "string" ? req.headers["user-agent"] : "Unknown",
    reason,
  };
  loginLogs.unshift(entry);
  if (loginLogs.length > MAX_AUDIT_LOGS) {
    loginLogs.length = MAX_AUDIT_LOGS;
  }
  persistLoginLogs(loginLogs);
  return entry;
}

const SERVICES = [
  {
    id: "srv-web",
    category: "Development",
    icon: "globe",
    title: "Full-Stack Web Development",
    description:
      "Fast, accessible React frontends paired with resilient Node.js and Express APIs tailored to your product goals.",
    highlights: ["React & Modern JS", "RESTful Express APIs", "Responsive Layouts"],
    accent: "cyan",
  },
  {
    id: "srv-ui",
    category: "Design",
    icon: "sparkles",
    title: "UI/UX & Glassmorphism Systems",
    description:
      "Distinctive visual languages with layered depth, fluid micro-interactions, and thoughtful motion choreography.",
    highlights: ["Design Systems", "Interactive Prototypes", "Accessible Contrast"],
    accent: "violet",
  },
  {
    id: "srv-auth",
    category: "Security",
    icon: "shield",
    title: "Authentication & Security",
    description:
      "Role-based access control, expiring Bearer session tokens, protected routes, and persistent audit logging.",
    highlights: ["Role-Based Access", "Session Management", "Audit Logging"],
    accent: "emerald",
  },
  {
    id: "srv-cloud",
    category: "Infrastructure",
    icon: "cloud",
    title: "Cloud Deployment & Scaling",
    description:
      "Zero-downtime deployment pipelines, environment management, monitoring, and automated rollbacks.",
    highlights: ["CI/CD Pipelines", "Health Monitoring", "Auto Scaling"],
    accent: "blue",
  },
  {
    id: "srv-perf",
    category: "Development",
    icon: "zap",
    title: "Performance Optimization",
    description:
      "Bundle tuning, caching strategies, and GPU-accelerated animations to keep every screen crisp at 60fps.",
    highlights: ["Core Web Vitals", "Asset Optimization", "Lazy Loading"],
    accent: "amber",
  },
  {
    id: "srv-mobile",
    category: "Design",
    icon: "smartphone",
    title: "Responsive Mobile Experience",
    description:
      "Touch-friendly navigation, adaptive typography, and layouts engineered to shine from phones to ultrawide monitors.",
    highlights: ["Mobile-First Grid", "Adaptive Nav Drawers", "Fluid Type Scale"],
    accent: "rose",
  },
];

function formatDisplayName(value) {
  const cleaned = value
    .replace(/[._-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!cleaned) return "Member";
  return cleaned
    .split(" ")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

function buildUserFromIdentifier(rawIdentifier, role = "member") {
  const isEmail = rawIdentifier.includes("@");
  const handle = isEmail ? rawIdentifier.split("@")[0].trim() : rawIdentifier;
  const displayName = role === "admin" ? ADMIN_USERNAME : formatDisplayName(handle || rawIdentifier);
  const username = handle || rawIdentifier;

  return {
    id: `usr_${crypto.randomBytes(6).toString("hex")}`,
    username,
    email: isEmail ? rawIdentifier.toLowerCase() : "",
    name: displayName,
    displayName,
    role,
  };
}

function getTokenFromHeader(req) {
  const header = req.headers.authorization || "";
  if (!header.startsWith("Bearer ")) return null;
  return header.slice(7).trim();
}

function requireAuth(req, res, next) {
  const token = getTokenFromHeader(req);
  if (!token) {
    return res.status(401).json({ error: "Authentication required. Please log in." });
  }
  const session = sessions.get(token);
  if (!session || session.expiresAt < Date.now()) {
    sessions.delete(token);
    return res.status(401).json({ error: "Session expired. Please log in again." });
  }
  req.user = session.user;
  req.token = token;
  next();
}

function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== "admin") {
    return res.status(403).json({ error: "Forbidden. Admin access is required." });
  }
  next();
}

function computeStats() {
  const now = Date.now();
  let activeSessions = 0;
  for (const [token, session] of sessions.entries()) {
    if (session.expiresAt < now) {
      sessions.delete(token);
    } else {
      activeSessions += 1;
    }
  }

  const totalLogins = loginLogs.length;
  let successfulLogins = 0;
  let failedLogins = 0;
  let adminLogins = 0;
  let memberLogins = 0;
  const uniqueSet = new Set();

  for (const entry of loginLogs) {
    if (entry.status === "success") successfulLogins += 1;
    else failedLogins += 1;

    if (entry.role === "admin") adminLogins += 1;
    else memberLogins += 1;

    if (entry.identifier && entry.identifier !== "(empty)") {
      uniqueSet.add(entry.identifier.toLowerCase());
    }
  }

  return {
    totalLogins,
    successfulLogins,
    failedLogins,
    uniqueUsers: uniqueSet.size,
    adminLogins,
    memberLogins,
    activeSessions,
  };
}

// Health check
app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

// Role-based login route:
// - Exact identifier "Sakir" requires verified admin password (scrypt + timingSafeEqual) -> role: "admin"
// - Any other non-empty username/email + non-empty password -> role: "member"
app.post("/api/auth/login", (req, res) => {
  const rawIdentifier = typeof req.body?.identifier === "string" ? req.body.identifier.trim() : "";
  const rawPassword = typeof req.body?.password === "string" ? req.body.password : "";
  const passwordTrimmed = rawPassword.trim();

  if (!rawIdentifier && !passwordTrimmed) {
    recordLoginEvent({
      identifier: "(empty)",
      role: "member",
      status: "failed",
      req,
      reason: "Missing identifier and password",
    });
    return res.status(400).json({
      error: "Please enter your username or email and password.",
    });
  }
  if (!rawIdentifier) {
    recordLoginEvent({
      identifier: "(empty)",
      role: "member",
      status: "failed",
      req,
      reason: "Missing identifier",
    });
    return res.status(400).json({
      error: "Username or email is required.",
    });
  }
  if (!passwordTrimmed) {
    recordLoginEvent({
      identifier: rawIdentifier,
      role: rawIdentifier === ADMIN_USERNAME ? "admin" : "member",
      status: "failed",
      req,
      reason: "Missing password",
    });
    return res.status(400).json({
      error: "Password is required.",
    });
  }

  // Admin account verification
  if (rawIdentifier === ADMIN_USERNAME) {
    const validAdminPassword = verifyPassword(rawPassword, ADMIN_SALT, ADMIN_PASSWORD_HASH);
    if (!validAdminPassword) {
      recordLoginEvent({
        identifier: rawIdentifier,
        role: "admin",
        status: "failed",
        req,
        reason: "Invalid credentials",
      });
      return res.status(401).json({
        error: "Invalid username or password.",
      });
    }

    const token = crypto.randomBytes(32).toString("hex");
    const user = buildUserFromIdentifier(rawIdentifier, "admin");
    sessions.set(token, {
      user,
      expiresAt: Date.now() + SESSION_TTL_MS,
    });
    recordLoginEvent({
      identifier: rawIdentifier,
      role: "admin",
      status: "success",
      req,
    });

    return res.json({
      message: "Welcome to Admin Dashboard",
      token,
      user,
    });
  }

  // Open member sign-in for any other non-empty username/email + password
  const token = crypto.randomBytes(32).toString("hex");
  const user = buildUserFromIdentifier(rawIdentifier, "member");
  sessions.set(token, {
    user,
    expiresAt: Date.now() + SESSION_TTL_MS,
  });
  recordLoginEvent({
    identifier: rawIdentifier,
    role: "member",
    status: "success",
    req,
  });

  return res.json({
    message: "Welcome to Your Home Page",
    token,
    user,
  });
});

// Current session route
app.get("/api/auth/me", requireAuth, (req, res) => {
  return res.json({ user: req.user });
});

// Logout route
app.post("/api/auth/logout", (req, res) => {
  const token = getTokenFromHeader(req);
  if (token) {
    sessions.delete(token);
  }
  return res.json({ message: "Signed out successfully." });
});

// Services route (protected for any authenticated user)
app.get("/api/services", requireAuth, (_req, res) => {
  return res.json({ services: SERVICES });
});

// Contact submission route (protected for any authenticated user)
app.post("/api/contact", requireAuth, (req, res) => {
  const name = typeof req.body?.name === "string" ? req.body.name.trim() : "";
  const email = typeof req.body?.email === "string" ? req.body.email.trim() : "";
  const subject = typeof req.body?.subject === "string" ? req.body.subject.trim() : "";
  const message = typeof req.body?.message === "string" ? req.body.message.trim() : "";

  const fieldErrors = {};
  if (name.length < 2) fieldErrors.name = "Please enter your full name.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    fieldErrors.email = "Please enter a valid email address.";
  }
  if (subject.length < 3) fieldErrors.subject = "Please add a short subject.";
  if (message.length < 10) {
    fieldErrors.message = "Message must be at least 10 characters long.";
  }

  if (Object.keys(fieldErrors).length > 0) {
    return res.status(400).json({
      error: "Please fix the highlighted fields before submitting.",
      fieldErrors,
    });
  }

  const ticketId = `MSG-${Math.floor(100000 + Math.random() * 900000)}`;
  const entry = {
    ticketId,
    name,
    email,
    subject,
    message,
    userId: req.user.id,
    createdAt: new Date().toISOString(),
  };
  contactSubmissions.push(entry);

  return res.status(201).json({
    success: true,
    ticketId,
    message: "Thank you for reaching out! Your message has been received.",
  });
});

// Admin-only routes
app.get("/api/admin/login-logs", requireAuth, requireAdmin, (_req, res) => {
  return res.json({
    logs: loginLogs,
    stats: computeStats(),
  });
});

app.get("/api/admin/stats", requireAuth, requireAdmin, (_req, res) => {
  return res.json(computeStats());
});

// Serve built React app in production if dist/ exists
const distPath = path.join(__dirname, "..", "frontend", "dist");
if (fs.existsSync(distPath)) {
  app.use(express.static(distPath));
  app.get("/{*splat}", (_req, res) => {
    res.sendFile(path.join(distPath, "index.html"));
  });
}

// Fallback error handler
app.use((err, _req, res, _next) => {
  console.error("Server error:", err);
  res.status(500).json({ error: "An unexpected server error occurred." });
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
  console.log(`Login audit logs persisted to: ${LOGIN_LOGS_FILE}`);
});
