import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';
import { db, dbPath, initDatabase, seedDatabase, formatScanRow, formatInternshipRow, logAudit } from './db.js';
import { hashPassword, verifyPassword, signToken, createAuthMiddleware } from './auth.js';
import { analyzeInternship } from './detector.js';
import { SAMPLE_INTERNSHIPS } from './samples.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

initDatabase();
await seedDatabase();

const { requireAuth, requireAdmin, optionalAuth } = createAuthMiddleware({ db, logAudit });

const app = express();
app.disable('x-powered-by');
const PORT = Number(process.env.PORT) || 5000;
const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_MINUTES = 15;

// Hardened HTTP security headers
app.use(
  helmet({
    crossOriginResourcePolicy: false,
    contentSecurityPolicy: false, // Allows Vite/Recharts/inline styles & fonts smoothly while keeping XSS/frame/mime headers active
  })
);
app.use(
  cors({
    origin: process.env.CLIENT_ORIGIN
      ? [process.env.CLIENT_ORIGIN, 'http://localhost:5173', 'http://127.0.0.1:5173']
      : true,
    credentials: true,
  })
);
app.use(express.json({ limit: '1mb' }));

// Separate tiered rate limiters
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests. Please wait a few minutes and try again.' },
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 25,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many authentication attempts from this IP. Please try again in 15 minutes.' },
});

const adminLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 150,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Admin API rate limit reached. Please slow down.' },
});

app.use('/api', apiLimiter);
app.use('/api/auth', authLimiter);
app.use('/api/admin', adminLimiter);

// Validation schemas
const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80),
  email: z.string().trim().email('Please enter a valid email address'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(128)
    .regex(/[A-Z]/, 'Password must include at least one uppercase letter')
    .regex(/[a-z]/, 'Password must include at least one lowercase letter')
    .regex(/[0-9]/, 'Password must include at least one number')
    .regex(/[^A-Za-z0-9]/, 'Password must include at least one special character'),
});

const loginSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

const analyzeSchema = z.object({
  title: z.string().trim().min(2, 'Role/title is required').max(160),
  company: z.string().trim().min(2, 'Company name is required').max(160),
  url: z.string().trim().max(500).optional().default(''),
  email: z.string().trim().max(200).optional().default(''),
  stipendMonthly: z.coerce.number().min(0).max(50000000).optional().default(0),
  currency: z.enum(['USD', 'INR', 'EUR', 'GBP', 'CAD', 'AUD']).optional().default('USD'),
  durationMonths: z.coerce.number().min(1).max(24).optional().default(3),
  workMode: z.enum(['Remote', 'Hybrid', 'On-site']).optional().default('Remote'),
  paymentRequested: z.boolean().optional().default(false),
  description: z.string().trim().max(8000).optional().default(''),
});

const reportSchema = z.object({
  company: z.string().trim().min(2, 'Company name is required').max(160),
  domain: z.string().trim().max(200).optional().default(''),
  emailDomain: z.string().trim().max(200).optional().default(''),
  reason: z.string().trim().min(10, 'Please describe the red flag (min 10 chars)').max(1000),
  severity: z.enum(['Critical', 'High Risk', 'Suspicious']).optional().default('High Risk'),
  reporterName: z.string().trim().max(80).optional().default('Anonymous Student'),
});

const createInternshipSchema = z.object({
  title: z.string().trim().min(3).max(160),
  company: z.string().trim().min(2).max(160),
  roleCategory: z.string().trim().min(2).max(80),
  educationLevel: z.string().trim().min(2).max(100),
  isStipend: z.boolean().optional().default(false),
  stipendMonthly: z.coerce.number().min(0).max(5000000).optional().default(0),
  stipendCurrency: z.enum(['USD', 'INR', 'EUR', 'GBP', 'CAD', 'AUD']).optional().default('INR'),
  durationMonths: z.coerce.number().min(1).max(24).optional().default(3),
  workMode: z.enum(['Remote', 'Hybrid', 'On-site']).optional().default('Remote'),
  location: z.string().trim().max(120).optional().default('Remote'),
  skills: z.array(z.string().trim()).optional().default([]),
  officialUrl: z
    .string()
    .trim()
    .url('Please enter a valid official https URL')
    .refine((u) => /^https:\/\//i.test(u), 'Official internship URL must use HTTPS'),
  recruiterEmail: z.string().trim().max(200).optional().default(''),
  deadline: z.string().trim().max(40).optional().default(''),
  description: z.string().trim().min(15).max(3000),
});

const CURRENCY_TO_USD = {
  USD: 1,
  EUR: 1.08,
  GBP: 1.27,
  INR: 0.012,
  CAD: 0.74,
  AUD: 0.66,
};

function formatZodError(err) {
  return err.issues?.map((i) => i.message).join(' • ') || 'Invalid input data';
}

function escapeCsvCell(value) {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

// Shared secure role-specific login handler with account lockout & audit logging
function handleRoleLogin(req, res, expectedRole) {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: formatZodError(parsed.error) });
  }
  const email = parsed.data.email.toLowerCase();
  const password = parsed.data.password;
  const portalLabel = expectedRole === 'admin' ? 'Admin Portal' : 'User Portal';
  const authorizedAdminEmail = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();

  // Strictly reject any unauthorized email on the Admin Login Portal
  if (expectedRole === 'admin' && authorizedAdminEmail && email !== authorizedAdminEmail) {
    logAudit({
      email,
      role: 'admin',
      action: 'ADMIN_UNAUTHORIZED_EMAIL',
      target: portalLabel,
      ipAddress: req.ip,
      status: 'denied',
      details: 'Unauthorized email attempted Admin Security Portal login.',
    });
    return res.status(401).json({ error: 'Invalid admin email or password.' });
  }

  const row = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  if (!row) {
    logAudit({
      email,
      role: expectedRole,
      action: 'LOGIN_FAILED',
      target: portalLabel,
      ipAddress: req.ip,
      status: 'failed',
      details: 'Email not found.',
    });
    return res.status(401).json({ error: 'Invalid email or password.' });
  }

  // Check suspended status
  if (!row.is_active) {
    logAudit({
      userId: row.id,
      email,
      role: row.role,
      action: 'LOGIN_BLOCKED_SUSPENDED',
      target: portalLabel,
      ipAddress: req.ip,
      status: 'denied',
      details: 'Attempted login on suspended account.',
    });
    return res.status(403).json({ error: 'Your account has been suspended. Contact an administrator.' });
  }

  // Check lockout window
  if (row.locked_until) {
    const lockUntilMs = Date.parse(row.locked_until);
    if (Number.isFinite(lockUntilMs) && lockUntilMs > Date.now()) {
      const minsLeft = Math.ceil((lockUntilMs - Date.now()) / 60000);
      logAudit({
        userId: row.id,
        email,
        role: row.role,
        action: 'LOGIN_BLOCKED_LOCKED',
        target: portalLabel,
        ipAddress: req.ip,
        status: 'denied',
        details: `Account locked (${minsLeft} min remaining).`,
      });
      return res.status(423).json({
        error: `Account temporarily locked due to repeated failed attempts. Try again in ${minsLeft} minute(s).`,
      });
    }
  }

  // Verify scrypt password hash using timingSafeEqual
  if (!verifyPassword(password, row.password_hash)) {
    const nextAttempts = (row.failed_login_attempts || 0) + 1;
    let lockedUntil = null;
    if (nextAttempts >= MAX_FAILED_ATTEMPTS) {
      lockedUntil = new Date(Date.now() + LOCKOUT_MINUTES * 60 * 1000).toISOString();
    }
    db.prepare('UPDATE users SET failed_login_attempts = ?, locked_until = ? WHERE id = ?').run(
      nextAttempts,
      lockedUntil,
      row.id
    );

    logAudit({
      userId: row.id,
      email,
      role: row.role,
      action: lockedUntil ? 'ACCOUNT_LOCKED' : 'LOGIN_FAILED',
      target: portalLabel,
      ipAddress: req.ip,
      status: 'failed',
      details: lockedUntil
        ? `Locked for ${LOCKOUT_MINUTES} min after ${nextAttempts} failed password attempts.`
        : `Invalid password (attempt ${nextAttempts}/${MAX_FAILED_ATTEMPTS}).`,
    });

    if (lockedUntil) {
      return res.status(423).json({
        error: `Too many failed attempts. Account locked for ${LOCKOUT_MINUTES} minutes for security.`,
      });
    }
    return res.status(401).json({
      error: `Invalid email or password. (${MAX_FAILED_ATTEMPTS - nextAttempts} attempt(s) left before lock)`,
    });
  }

  // Enforce strict role separation between User Login and Admin Login portals!
  if (row.role !== expectedRole) {
    logAudit({
      userId: row.id,
      email,
      role: row.role,
      action: 'ROLE_PORTAL_MISMATCH',
      target: portalLabel,
      ipAddress: req.ip,
      status: 'denied',
      details: `Account role "${row.role}" attempted to sign in via ${portalLabel}.`,
    });
    if (expectedRole === 'admin') {
      return res.status(403).json({
        error: 'Access denied. This portal is strictly for Administrators. Please use the Student / User Login.',
      });
    }
    return res.status(403).json({
      error: 'Administrator accounts must sign in through the dedicated Admin Security Portal (/admin/login).',
    });
  }

  // Reset failed attempts & record last login
  const nowIso = new Date().toISOString();
  db.prepare('UPDATE users SET failed_login_attempts = 0, locked_until = NULL, last_login_at = ? WHERE id = ?').run(
    nowIso,
    row.id
  );

  const user = {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    isActive: Boolean(row.is_active),
    lastLoginAt: nowIso,
  };
  const token = signToken(user);

  logAudit({
    userId: row.id,
    email: row.email,
    role: row.role,
    action: expectedRole === 'admin' ? 'ADMIN_LOGIN_SUCCESS' : 'USER_LOGIN_SUCCESS',
    target: portalLabel,
    ipAddress: req.ip,
    status: 'success',
    details: `Issued signed JWT (${expectedRole === 'admin' ? '8h' : '7d'} TTL).`,
  });

  return res.json({ token, user });
}

// --- HEALTH & METADATA ---
app.get('/api/health', (_req, res) => {
  const userCount = db.prepare('SELECT COUNT(*) as c FROM users').get().c;
  const adminCount = db.prepare("SELECT COUNT(*) as c FROM users WHERE role = 'admin'").get().c;
  const scanCount = db.prepare('SELECT COUNT(*) as c FROM scans').get().c;
  const reportCount = db.prepare('SELECT COUNT(*) as c FROM reported_scams').get().c;
  const internshipCount = db.prepare('SELECT COUNT(*) as c FROM internships').get().c;
  const auditCount = db.prepare('SELECT COUNT(*) as c FROM audit_logs').get().c;
  res.json({
    status: 'ok',
    service: 'InternShield API',
    version: '2.0.0',
    uptimeSeconds: Math.round(process.uptime()),
    database: {
      connected: true,
      engine: 'SQLite (Node.js native node:sqlite, WAL mode)',
      file: path.basename(dbPath),
      users: userCount,
      admins: adminCount,
      scans: scanCount,
      reportedScams: reportCount,
      internships: internshipCount,
      auditLogs: auditCount,
    },
    security: {
      passwordHashing: 'scrypt (N=16384, r=8, p=1) + random 16B salt + timingSafeEqual',
      tokenAuth: 'JWT (HS256, iss/aud verified, jti revocation list)',
      lockoutPolicy: `${MAX_FAILED_ATTEMPTS} failed attempts -> ${LOCKOUT_MINUTES}m lock`,
      rbac: 'Strict User vs Admin role separation',
      rateLimiting: 'Tiered IP limiters (auth/admin/api)',
    },
    timestamp: new Date().toISOString(),
  });
});

app.get('/api/samples', (_req, res) => {
  res.json({ samples: SAMPLE_INTERNSHIPS });
});

app.get('/api/stack', (_req, res) => {
  res.json({
    runtime: { name: 'Node.js', version: process.version },
    database: 'SQLite (built-in node:sqlite DatabaseSync, WAL mode, FK enforced)',
    frontend: [
      { name: 'React 18', purpose: 'Component-driven single-page UI architecture' },
      { name: 'Vite 6', purpose: 'Lightning-fast dev server, HMR, and production bundler' },
      { name: 'Tailwind CSS 4', purpose: 'Utility-first responsive design system & dark/light theming' },
      { name: 'Framer Motion', purpose: 'Physics-based animations, page transitions, SVG gauge motion' },
      { name: 'Recharts', purpose: 'Interactive responsive risk charts & stipend analytics' },
      { name: 'Lucide React', purpose: 'Consistent crisp SVG iconography' },
      { name: 'React Router 7', purpose: 'Client-side routing (including separate /login, /admin/login, /admin)' },
      { name: 'jsPDF + AutoTable', purpose: 'Instant client-side downloadable PDF audit reports' },
    ],
    backend: [
      { name: 'Express 4', purpose: 'REST API routing, RBAC middleware pipeline & static serving' },
      { name: 'node:sqlite (DatabaseSync)', purpose: 'Embedded persistent SQLite DB (6 tables)' },
      { name: 'node:dns/promises', purpose: 'Real-time MX record lookup for recruiter email domains' },
      { name: 'node:crypto (scrypt + CSPRNG)', purpose: 'Salted password hashing, timingSafeEqual & JWT secret' },
      { name: 'jsonwebtoken (JWT)', purpose: 'Issuer/audience-verified JWTs with jti revocation list' },
      { name: 'Zod', purpose: 'Strict server-side request validation & strong password policy' },
      { name: 'Helmet', purpose: 'Hardened HTTP security headers' },
      { name: 'express-rate-limit', purpose: 'Tiered API/Auth/Admin brute-force rate limiting' },
      { name: 'CORS', purpose: 'Cross-Origin Resource Sharing configuration' },
      { name: 'dotenv', purpose: 'Environment variable configuration management' },
    ],
    apis: [
      { method: 'GET', path: '/api/health', auth: 'Public', desc: 'Database connection status, security posture & record counts' },
      { method: 'GET', path: '/api/stats', auth: 'Optional JWT', desc: 'Aggregated platform metrics & verdict breakdown' },
      { method: 'GET', path: '/api/samples', auth: 'Public', desc: 'Demo internship presets' },
      { method: 'GET', path: '/api/stack', auth: 'Public', desc: 'Live architecture & tech stack inventory' },
      { method: 'POST', path: '/api/auth/register', auth: 'Public', desc: 'Register new Student/User account (strong password policy)' },
      { method: 'POST', path: '/api/auth/user/login', auth: 'User Only', desc: 'Student/User login (rejects admin credentials)' },
      { method: 'POST', path: '/api/auth/admin/login', auth: 'Admin Only', desc: 'Admin Security Portal login (8h JWT, strict RBAC)' },
      { method: 'POST', path: '/api/auth/logout', auth: 'Bearer JWT', desc: 'Server-side JWT revocation (jti blacklist in SQLite)' },
      { method: 'GET', path: '/api/auth/me', auth: 'Bearer JWT', desc: 'Fetch current authenticated account profile' },
      { method: 'POST', path: '/api/scans/analyze', auth: 'Optional JWT', desc: 'Run 6-signal fraud detection engine & save scan to SQLite' },
      { method: 'GET', path: '/api/scans', auth: 'Bearer JWT', desc: 'List, search & filter user scan history' },
      { method: 'DELETE', path: '/api/scans/:id', auth: 'Bearer JWT', desc: 'Delete a saved scan from history' },
      { method: 'GET', path: '/api/scans/export/csv', auth: 'Bearer JWT', desc: 'Download full scan history as CSV spreadsheet' },
      { method: 'GET', path: '/api/reports', auth: 'Public', desc: 'Search community scam threat feed' },
      { method: 'POST', path: '/api/reports', auth: 'Public', desc: 'Report a suspicious internship to the live blacklist' },
      { method: 'GET', path: '/api/internships', auth: 'Public', desc: 'Filter genuine or stipend internships by role, education & stipend' },
      { method: 'POST', path: '/api/internships', auth: 'Admin JWT', desc: 'Publish a verified internship listing to SQLite' },
      { method: 'GET', path: '/api/admin/overview', auth: 'Admin JWT', desc: 'Admin KPI dashboard, DB status & security metrics' },
      { method: 'GET', path: '/api/admin/users', auth: 'Admin JWT', desc: 'View users, lock state, active state & scan counts' },
      { method: 'PATCH', path: '/api/admin/users/:id/status', auth: 'Admin JWT', desc: 'Suspend, reactivate, or unlock a user account' },
      { method: 'PATCH', path: '/api/admin/reports/:id', auth: 'Admin JWT', desc: 'Moderate community scam report status' },
      { method: 'DELETE', path: '/api/admin/reports/:id', auth: 'Admin JWT', desc: 'Remove scam report from blacklist' },
      { method: 'DELETE', path: '/api/admin/internships/:id', auth: 'Admin JWT', desc: 'Delete internship listing from catalog' },
      { method: 'GET', path: '/api/admin/audit-logs', auth: 'Admin JWT', desc: 'Inspect security & moderation audit trail' },
    ],
  });
});

// --- STATS ---
app.get('/api/stats', optionalAuth, (req, res) => {
  const globalTotals = db
    .prepare(`
      SELECT
        COUNT(*) as totalScans,
        SUM(CASE WHEN verdict = 'Safe' THEN 1 ELSE 0 END) as safeCount,
        SUM(CASE WHEN verdict = 'Suspicious' THEN 1 ELSE 0 END) as suspiciousCount,
        SUM(CASE WHEN verdict = 'High Risk' THEN 1 ELSE 0 END) as highRiskCount,
        ROUND(AVG(trust_score), 1) as avgTrustScore
      FROM scans
    `)
    .get();

  const totalReports = db.prepare('SELECT COUNT(*) as c FROM reported_scams').get().c;
  const totalUsers = db.prepare("SELECT COUNT(*) as c FROM users WHERE role = 'user'").get().c;
  const totalInternships = db.prepare('SELECT COUNT(*) as c FROM internships').get().c;

  let userTotals = null;
  let recentTrend = [];

  if (req.user) {
    userTotals = db
      .prepare(`
        SELECT
          COUNT(*) as totalScans,
          SUM(CASE WHEN verdict = 'Safe' THEN 1 ELSE 0 END) as safeCount,
          SUM(CASE WHEN verdict = 'Suspicious' THEN 1 ELSE 0 END) as suspiciousCount,
          SUM(CASE WHEN verdict = 'High Risk' THEN 1 ELSE 0 END) as highRiskCount,
          ROUND(AVG(trust_score), 1) as avgTrustScore
        FROM scans WHERE user_id = ?
      `)
      .get(req.user.sub);

    recentTrend = db
      .prepare(`
        SELECT id, company, title, risk_score as riskScore, trust_score as trustScore, verdict, created_at as createdAt
        FROM scans WHERE user_id = ?
        ORDER BY id DESC LIMIT 12
      `)
      .all(req.user.sub)
      .reverse();
  }

  res.json({
    platform: {
      totalScans: globalTotals.totalScans || 0,
      safeCount: globalTotals.safeCount || 0,
      suspiciousCount: globalTotals.suspiciousCount || 0,
      highRiskCount: globalTotals.highRiskCount || 0,
      avgTrustScore: globalTotals.avgTrustScore || 0,
      totalReports,
      totalUsers,
      totalInternships,
    },
    user: userTotals
      ? {
          totalScans: userTotals.totalScans || 0,
          safeCount: userTotals.safeCount || 0,
          suspiciousCount: userTotals.suspiciousCount || 0,
          highRiskCount: userTotals.highRiskCount || 0,
          avgTrustScore: userTotals.avgTrustScore || 0,
        }
      : null,
    recentTrend,
  });
});

// --- AUTH ROUTES (SEPARATE USER & ADMIN PORTALS) ---
app.post('/api/auth/register', (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: formatZodError(parsed.error) });
  }
  const { name, email, password } = parsed.data;
  const normalizedEmail = email.toLowerCase();
  const authorizedAdminEmail = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  if (authorizedAdminEmail && normalizedEmail === authorizedAdminEmail) {
    return res.status(403).json({ error: 'This email is reserved for the Administrator account.' });
  }
  const exists = db.prepare('SELECT id FROM users WHERE email = ?').get(normalizedEmail);
  if (exists) {
    return res.status(409).json({ error: 'An account with this email already exists.' });
  }

  const passwordHash = hashPassword(password);
  const info = db
    .prepare("INSERT INTO users (name, email, password_hash, role, is_active) VALUES (?, ?, ?, 'user', 1)")
    .run(name, normalizedEmail, passwordHash);

  const user = { id: Number(info.lastInsertRowid), name, email: normalizedEmail, role: 'user', isActive: true };
  const token = signToken(user);

  logAudit({
    userId: user.id,
    email: user.email,
    role: 'user',
    action: 'USER_REGISTERED',
    target: 'User Portal',
    ipAddress: req.ip,
    status: 'success',
    details: 'New student account created with strong scrypt password hash.',
  });

  return res.status(201).json({ token, user });
});

app.post('/api/auth/user/login', (req, res) => handleRoleLogin(req, res, 'user'));
app.post('/api/auth/admin/login', (req, res) => handleRoleLogin(req, res, 'admin'));
app.post('/api/auth/login', (req, res) => handleRoleLogin(req, res, 'user'));

app.post('/api/auth/logout', requireAuth, (req, res) => {
  if (req.user.jti) {
    db.prepare('INSERT OR IGNORE INTO revoked_tokens (jti, expires_at) VALUES (?, ?)').run(
      req.user.jti,
      req.user.exp || Math.floor(Date.now() / 1000) + 86400
    );
  }
  logAudit({
    userId: req.user.id,
    email: req.user.email,
    role: req.user.role,
    action: 'LOGOUT',
    target: req.user.role === 'admin' ? 'Admin Portal' : 'User Portal',
    ipAddress: req.ip,
    status: 'success',
    details: 'JWT token revoked server-side in SQLite.',
  });
  return res.json({ loggedOut: true });
});

app.get('/api/auth/me', requireAuth, (req, res) => {
  const row = db
    .prepare('SELECT id, name, email, role, is_active, last_login_at, created_at FROM users WHERE id = ?')
    .get(req.user.sub);
  if (!row) {
    return res.status(404).json({ error: 'User account not found.' });
  }
  return res.json({
    user: {
      id: row.id,
      name: row.name,
      email: row.email,
      role: row.role,
      isActive: Boolean(row.is_active),
      lastLoginAt: row.last_login_at,
      createdAt: row.created_at,
    },
  });
});

// --- SCAN ROUTES ---
app.post('/api/scans/analyze', optionalAuth, async (req, res) => {
  try {
    const parsed = analyzeSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: formatZodError(parsed.error) });
    }
    const payload = parsed.data;
    const reports = db.prepare("SELECT * FROM reported_scams WHERE status != 'Rejected'").all();
    const analysis = await analyzeInternship(payload, reports);

    const userId = req.user ? req.user.sub : null;
    const info = db
      .prepare(`
        INSERT INTO scans (
          user_id, title, company, url, email, stipend_monthly, currency,
          duration_months, work_mode, payment_requested, job_description,
          risk_score, trust_score, verdict, verdict_label, verdict_summary,
          confidence, breakdown_json, flags_json, positives_json,
          recommendations_json, domain_info_json
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `)
      .run(
        userId,
        payload.title,
        payload.company,
        payload.url,
        payload.email,
        payload.stipendMonthly,
        payload.currency,
        payload.durationMonths,
        payload.workMode,
        payload.paymentRequested ? 1 : 0,
        payload.description,
        analysis.riskScore,
        analysis.trustScore,
        analysis.verdict,
        analysis.verdictLabel,
        analysis.verdictSummary,
        analysis.confidence,
        JSON.stringify(analysis.breakdown),
        JSON.stringify(analysis.flags),
        JSON.stringify(analysis.positives),
        JSON.stringify(analysis.recommendations),
        JSON.stringify(analysis.domainInfo)
      );

    const saved = db.prepare('SELECT * FROM scans WHERE id = ?').get(Number(info.lastInsertRowid));
    return res.status(201).json({ scan: formatScanRow(saved), savedToHistory: Boolean(userId) });
  } catch (err) {
    console.error('Analyze error:', err);
    return res.status(500).json({ error: 'Unable to analyze this internship posting right now.' });
  }
});

app.get('/api/scans/export/csv', requireAuth, (req, res) => {
  const rows = db
    .prepare('SELECT * FROM scans WHERE user_id = ? ORDER BY id DESC')
    .all(req.user.sub)
    .map(formatScanRow);

  const headers = [
    'ID', 'Date', 'Role Title', 'Company', 'Verdict', 'Risk Score',
    'Trust Score', 'Confidence %', 'Payment Requested', 'Stipend', 'Currency',
    'URL', 'Recruiter Email', 'Red Flag Count', 'Summary',
  ];

  const lines = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((s) =>
      [
        s.id,
        s.createdAt,
        s.title,
        s.company,
        s.verdict,
        s.riskScore,
        s.trustScore,
        s.confidence,
        s.paymentRequested ? 'Yes' : 'No',
        s.stipendMonthly,
        s.currency,
        s.url,
        s.email,
        s.flags.length,
        s.verdictSummary,
      ]
        .map(escapeCsvCell)
        .join(',')
    ),
  ];

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="internshield-scan-history.csv"');
  return res.send(lines.join('\r\n'));
});

app.get('/api/scans', requireAuth, (req, res) => {
  const search = String(req.query.q || '').trim().toLowerCase();
  const verdict = String(req.query.verdict || '').trim();

  let sql = 'SELECT * FROM scans WHERE user_id = ?';
  const params = [req.user.sub];

  if (verdict && ['Safe', 'Suspicious', 'High Risk'].includes(verdict)) {
    sql += ' AND verdict = ?';
    params.push(verdict);
  }
  if (search) {
    sql += ' AND (LOWER(title) LIKE ? OR LOWER(company) LIKE ? OR LOWER(email) LIKE ? OR LOWER(url) LIKE ?)';
    const like = `%${search}%`;
    params.push(like, like, like, like);
  }
  sql += ' ORDER BY id DESC';

  const rows = db.prepare(sql).all(...params).map(formatScanRow);
  return res.json({ scans: rows });
});

app.get('/api/scans/:id', requireAuth, (req, res) => {
  const id = Number(req.params.id);
  const row = db.prepare('SELECT * FROM scans WHERE id = ? AND user_id = ?').get(id, req.user.sub);
  if (!row) return res.status(404).json({ error: 'Scan report not found.' });
  return res.json({ scan: formatScanRow(row) });
});

app.delete('/api/scans/:id', requireAuth, (req, res) => {
  const id = Number(req.params.id);
  const info = db.prepare('DELETE FROM scans WHERE id = ? AND user_id = ?').run(id, req.user.sub);
  if (info.changes === 0) return res.status(404).json({ error: 'Scan report not found.' });
  return res.json({ deleted: true, id });
});

// --- COMMUNITY REPORTS (PUBLIC FEED) ---
app.get('/api/reports', (req, res) => {
  const search = String(req.query.q || '').trim().toLowerCase();
  let sql = "SELECT * FROM reported_scams WHERE status != 'Rejected'";
  const params = [];
  if (search) {
    sql += ' AND (LOWER(company) LIKE ? OR LOWER(domain) LIKE ? OR LOWER(reason) LIKE ?)';
    const like = `%${search}%`;
    params.push(like, like, like);
  }
  sql += ' ORDER BY id DESC';
  const reports = db.prepare(sql).all(...params);
  return res.json({ reports });
});

app.post('/api/reports', (req, res) => {
  const parsed = reportSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: formatZodError(parsed.error) });
  }
  const { company, domain, emailDomain, reason, severity, reporterName } = parsed.data;
  const normalizedDomain = domain.replace(/^https?:\/\//i, '').split('/')[0].toLowerCase();
  const normalizedEmailDomain = emailDomain.replace(/^.*@/, '').toLowerCase();

  const info = db
    .prepare(`
      INSERT INTO reported_scams (company, domain, email_domain, reason, severity, reporter_name, status)
      VALUES (?, ?, ?, ?, ?, ?, 'Under Review')
    `)
    .run(company, normalizedDomain, normalizedEmailDomain, reason, severity, reporterName || 'Anonymous Student');

  const created = db.prepare('SELECT * FROM reported_scams WHERE id = ?').get(Number(info.lastInsertRowid));
  logAudit({
    action: 'SCAM_REPORT_SUBMITTED',
    target: company,
    ipAddress: req.ip,
    status: 'success',
    details: `Community report #${created.id} pending admin review.`,
  });
  return res.status(201).json({ report: created });
});

// --- VERIFIED GENUINE & STIPEND INTERNSHIPS ---
app.get('/api/internships', (req, res) => {
  const type = String(req.query.type || 'all').toLowerCase();
  const role = String(req.query.role || '').trim();
  const education = String(req.query.education || '').trim();
  const mode = String(req.query.mode || '').trim();
  const search = String(req.query.q || '').trim().toLowerCase();
  const minStipendUsd = Number(req.query.minStipendUsd || 0);
  const sort = String(req.query.sort || 'stipend_desc').trim();

  const allRows = db
    .prepare('SELECT role_category, education_level, work_mode, is_stipend, stipend_usd_equiv FROM internships')
    .all();
  const roles = [...new Set(allRows.map((r) => r.role_category))].sort();
  const educations = [...new Set(allRows.map((r) => r.education_level))].sort();
  const modes = [...new Set(allRows.map((r) => r.work_mode))].sort();

  let sql = 'SELECT * FROM internships WHERE is_verified_genuine = 1';
  const params = [];

  if (type === 'stipend') sql += ' AND is_stipend = 1';
  else if (type === 'non-stipend' || type === 'unpaid') sql += ' AND is_stipend = 0';

  if (role && role !== 'All') {
    sql += ' AND role_category = ?';
    params.push(role);
  }
  if (education && education !== 'All') {
    sql += ' AND education_level = ?';
    params.push(education);
  }
  if (mode && mode !== 'All') {
    sql += ' AND work_mode = ?';
    params.push(mode);
  }
  if (minStipendUsd > 0) {
    sql += ' AND stipend_usd_equiv >= ?';
    params.push(minStipendUsd);
  }
  if (search) {
    sql +=
      ' AND (LOWER(title) LIKE ? OR LOWER(company) LIKE ? OR LOWER(skills_json) LIKE ? OR LOWER(location) LIKE ? OR LOWER(role_category) LIKE ?)';
    const like = `%${search}%`;
    params.push(like, like, like, like, like);
  }

  if (sort === 'stipend_desc') sql += ' ORDER BY stipend_usd_equiv DESC, id DESC';
  else if (sort === 'stipend_asc') sql += ' ORDER BY stipend_usd_equiv ASC, id DESC';
  else if (sort === 'deadline') sql += ' ORDER BY deadline ASC, id DESC';
  else sql += ' ORDER BY id DESC';

  const internships = db.prepare(sql).all(...params).map(formatInternshipRow);

  const stipendItems = internships.filter((i) => i.isStipend && i.stipendUsdEquiv > 0);
  const avgStipendUsd = stipendItems.length
    ? Math.round(stipendItems.reduce((acc, i) => acc + i.stipendUsdEquiv, 0) / stipendItems.length)
    : 0;
  const maxStipendUsd = stipendItems.length
    ? Math.max(...stipendItems.map((i) => i.stipendUsdEquiv))
    : 0;

  const roleMap = new Map();
  for (const item of stipendItems) {
    const entry = roleMap.get(item.roleCategory) || { role: item.roleCategory, totalUsd: 0, count: 0 };
    entry.totalUsd += item.stipendUsdEquiv;
    entry.count += 1;
    roleMap.set(item.roleCategory, entry);
  }
  const byRole = [...roleMap.values()]
    .map((e) => ({
      role: e.role,
      avgUsd: Math.round(e.totalUsd / e.count),
      avgInr: Math.round(e.totalUsd / e.count / 0.012),
      count: e.count,
    }))
    .sort((a, b) => b.avgUsd - a.avgUsd);

  return res.json({
    internships,
    filters: { roles, educations, modes },
    summary: {
      total: internships.length,
      catalogTotal: allRows.length,
      catalogStipend: allRows.filter((r) => r.is_stipend === 1).length,
      catalogNonStipend: allRows.filter((r) => r.is_stipend === 0).length,
      avgStipendUsd,
      avgStipendInr: Math.round(avgStipendUsd / 0.012),
      maxStipendUsd,
      maxStipendInr: Math.round(maxStipendUsd / 0.012),
      byRole,
    },
  });
});

// Admin-only publishing to official verified catalog
app.post('/api/internships', requireAdmin, (req, res) => {
  const parsed = createInternshipSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: formatZodError(parsed.error) });
  }
  const d = parsed.data;
  const hasStipend = Boolean(d.isStipend && d.stipendMonthly > 0);
  const usdEquiv = hasStipend ? Math.round(d.stipendMonthly * (CURRENCY_TO_USD[d.stipendCurrency] || 1)) : 0;

  const info = db
    .prepare(`
      INSERT INTO internships (
        title, company, role_category, education_level, is_verified_genuine,
        is_stipend, stipend_monthly, stipend_currency, stipend_usd_equiv,
        duration_months, work_mode, location, skills_json, official_url,
        recruiter_email, deadline, description, verification_note
      ) VALUES (?, ?, ?, ?, 1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)
    .run(
      d.title,
      d.company,
      d.roleCategory,
      d.educationLevel,
      hasStipend ? 1 : 0,
      hasStipend ? d.stipendMonthly : 0,
      d.stipendCurrency,
      usdEquiv,
      d.durationMonths,
      d.workMode,
      d.location,
      JSON.stringify(d.skills),
      d.officialUrl,
      d.recruiterEmail,
      d.deadline,
      d.description,
      'Admin verified • Official HTTPS portal • Zero application fee'
    );

  const created = db.prepare('SELECT * FROM internships WHERE id = ?').get(Number(info.lastInsertRowid));
  logAudit({
    userId: req.user.id,
    email: req.user.email,
    role: req.user.role,
    action: 'INTERNSHIP_CREATED',
    target: `${d.company} — ${d.title}`,
    ipAddress: req.ip,
    status: 'success',
    details: hasStipend ? `Paid (${d.stipendMonthly} ${d.stipendCurrency}/mo)` : 'Academic/Non-stipend',
  });
  return res.status(201).json({ internship: formatInternshipRow(created) });
});

// --- ADMIN SECURITY & MANAGEMENT APIS (STRICT RBAC) ---
app.get('/api/admin/overview', requireAdmin, (_req, res) => {
  const usersCount = db.prepare("SELECT COUNT(*) as c FROM users WHERE role = 'user'").get().c;
  const adminsCount = db.prepare("SELECT COUNT(*) as c FROM users WHERE role = 'admin'").get().c;
  const suspendedCount = db.prepare('SELECT COUNT(*) as c FROM users WHERE is_active = 0').get().c;
  const scansCount = db.prepare('SELECT COUNT(*) as c FROM scans').get().c;
  const highRiskScans = db.prepare("SELECT COUNT(*) as c FROM scans WHERE verdict = 'High Risk'").get().c;
  const internshipsCount = db.prepare('SELECT COUNT(*) as c FROM internships').get().c;
  const reportsCount = db.prepare('SELECT COUNT(*) as c FROM reported_scams').get().c;
  const pendingReports = db.prepare("SELECT COUNT(*) as c FROM reported_scams WHERE status = 'Under Review'").get().c;
  const revokedTokens = db.prepare('SELECT COUNT(*) as c FROM revoked_tokens').get().c;
  const failedEvents = db.prepare("SELECT COUNT(*) as c FROM audit_logs WHERE status IN ('failed', 'denied')").get().c;

  const recentScans = db
    .prepare(`
      SELECT s.id, s.title, s.company, s.verdict, s.risk_score as riskScore, s.trust_score as trustScore, s.created_at as createdAt, u.email as userEmail
      FROM scans s
      LEFT JOIN users u ON u.id = s.user_id
      ORDER BY s.id DESC LIMIT 10
    `)
    .all();

  const dbSizeBytes = fs.existsSync(dbPath) ? fs.statSync(dbPath).size : 0;

  return res.json({
    database: {
      connected: true,
      engine: 'SQLite (WAL Mode, FK Enforced)',
      file: path.basename(dbPath),
      sizeKb: Math.round(dbSizeBytes / 1024),
      tables: ['users', 'scans', 'reported_scams', 'internships', 'audit_logs', 'revoked_tokens'],
    },
    metrics: {
      usersCount,
      adminsCount,
      suspendedCount,
      scansCount,
      highRiskScans,
      internshipsCount,
      reportsCount,
      pendingReports,
      revokedTokens,
      failedEvents,
    },
    recentScans,
  });
});

app.get('/api/admin/users', requireAdmin, (req, res) => {
  const search = String(req.query.q || '').trim().toLowerCase();
  let sql = `
    SELECT
      u.id, u.name, u.email, u.role, u.is_active as isActive,
      u.failed_login_attempts as failedLoginAttempts,
      u.locked_until as lockedUntil,
      u.last_login_at as lastLoginAt,
      u.created_at as createdAt,
      COUNT(s.id) as scanCount
    FROM users u
    LEFT JOIN scans s ON s.user_id = u.id
  `;
  const params = [];
  if (search) {
    sql += ' WHERE LOWER(u.name) LIKE ? OR LOWER(u.email) LIKE ? OR LOWER(u.role) LIKE ?';
    const like = `%${search}%`;
    params.push(like, like, like);
  }
  sql += ' GROUP BY u.id ORDER BY u.role ASC, u.id DESC';

  const users = db.prepare(sql).all(...params).map((u) => ({
    ...u,
    isActive: Boolean(u.isActive),
    isLocked: Boolean(u.lockedUntil && Date.parse(u.lockedUntil) > Date.now()),
  }));
  return res.json({ users });
});

app.patch('/api/admin/users/:id/status', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const { isActive, unlock } = req.body || {};
  const target = db.prepare('SELECT id, email, role, is_active FROM users WHERE id = ?').get(id);
  if (!target) return res.status(404).json({ error: 'User account not found.' });

  if (target.id === req.user.id && isActive === false) {
    return res.status(400).json({ error: 'You cannot suspend your own administrator account.' });
  }

  if (typeof isActive === 'boolean') {
    db.prepare('UPDATE users SET is_active = ? WHERE id = ?').run(isActive ? 1 : 0, id);
  }
  if (unlock) {
    db.prepare('UPDATE users SET failed_login_attempts = 0, locked_until = NULL WHERE id = ?').run(id);
  }

  logAudit({
    userId: req.user.id,
    email: req.user.email,
    role: req.user.role,
    action: unlock ? 'USER_UNLOCKED' : isActive ? 'USER_ACTIVATED' : 'USER_SUSPENDED',
    target: target.email,
    ipAddress: req.ip,
    status: 'success',
    details: `Updated user #${id} status.`,
  });

  return res.json({ updated: true, id });
});

app.get('/api/admin/reports', requireAdmin, (_req, res) => {
  const reports = db.prepare('SELECT * FROM reported_scams ORDER BY id DESC').all();
  return res.json({ reports });
});

app.patch('/api/admin/reports/:id', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const { status } = req.body || {};
  if (!['Verified', 'Under Review', 'Rejected'].includes(status)) {
    return res.status(400).json({ error: 'Status must be Verified, Under Review, or Rejected.' });
  }
  const info = db.prepare('UPDATE reported_scams SET status = ? WHERE id = ?').run(status, id);
  if (info.changes === 0) return res.status(404).json({ error: 'Report not found.' });

  logAudit({
    userId: req.user.id,
    email: req.user.email,
    role: req.user.role,
    action: 'REPORT_MODERATED',
    target: `report#${id}`,
    ipAddress: req.ip,
    status: 'success',
    details: `Changed report status to "${status}".`,
  });

  return res.json({ updated: true, id, status });
});

app.delete('/api/admin/reports/:id', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const info = db.prepare('DELETE FROM reported_scams WHERE id = ?').run(id);
  if (info.changes === 0) return res.status(404).json({ error: 'Report not found.' });

  logAudit({
    userId: req.user.id,
    email: req.user.email,
    role: req.user.role,
    action: 'REPORT_DELETED',
    target: `report#${id}`,
    ipAddress: req.ip,
    status: 'success',
    details: `Deleted scam report #${id}.`,
  });

  return res.json({ deleted: true, id });
});

app.delete('/api/admin/internships/:id', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const info = db.prepare('DELETE FROM internships WHERE id = ?').run(id);
  if (info.changes === 0) return res.status(404).json({ error: 'Internship not found.' });

  logAudit({
    userId: req.user.id,
    email: req.user.email,
    role: req.user.role,
    action: 'INTERNSHIP_DELETED',
    target: `internship#${id}`,
    ipAddress: req.ip,
    status: 'success',
    details: `Removed internship listing #${id}.`,
  });

  return res.json({ deleted: true, id });
});

app.get('/api/admin/audit-logs', requireAdmin, (req, res) => {
  const status = String(req.query.status || '').trim();
  const limit = Math.min(200, Math.max(10, Number(req.query.limit) || 100));
  let sql = 'SELECT * FROM audit_logs';
  const params = [];
  if (status && ['success', 'failed', 'denied'].includes(status)) {
    sql += ' WHERE status = ?';
    params.push(status);
  }
  sql += ' ORDER BY id DESC LIMIT ?';
  params.push(limit);

  const logs = db.prepare(sql).all(...params);
  return res.json({ logs });
});

// Serve built client in production mode if available
const distDir = path.join(__dirname, '..', 'client', 'dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

app.use((err, _req, res, _next) => {
  console.error('Unhandled server error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

app.listen(PORT, () => {
  console.log(`InternShield API server v2.0 running on http://localhost:${PORT} (SQLite DB connected)`);
});
