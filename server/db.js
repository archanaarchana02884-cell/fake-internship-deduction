import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import { hashPassword } from './auth.js';
import { SAMPLE_INTERNSHIPS } from './samples.js';
import { analyzeInternship } from './detector.js';
import { SEED_INTERNSHIPS } from './seedInternships.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const dataDir = path.join(__dirname, 'data');

if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

export const dbPath = path.join(dataDir, 'internshield.db');
export const db = new DatabaseSync(dbPath);

function ensureUserColumn(columnName, definition) {
  const cols = db.prepare('PRAGMA table_info(users)').all();
  if (!cols.some((c) => c.name === columnName)) {
    db.exec(`ALTER TABLE users ADD COLUMN ${columnName} ${definition}`);
  }
}

export function initDatabase() {
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT DEFAULT 'user',
      is_active INTEGER DEFAULT 1,
      failed_login_attempts INTEGER DEFAULT 0,
      locked_until TEXT,
      last_login_at TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS scans (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      title TEXT NOT NULL,
      company TEXT NOT NULL,
      url TEXT,
      email TEXT,
      stipend_monthly REAL DEFAULT 0,
      currency TEXT DEFAULT 'USD',
      duration_months INTEGER DEFAULT 3,
      work_mode TEXT DEFAULT 'Remote',
      payment_requested INTEGER DEFAULT 0,
      job_description TEXT,
      risk_score INTEGER NOT NULL,
      trust_score INTEGER NOT NULL,
      verdict TEXT NOT NULL,
      verdict_label TEXT NOT NULL,
      verdict_summary TEXT NOT NULL,
      confidence INTEGER NOT NULL,
      breakdown_json TEXT NOT NULL,
      flags_json TEXT NOT NULL,
      positives_json TEXT NOT NULL,
      recommendations_json TEXT NOT NULL,
      domain_info_json TEXT NOT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS reported_scams (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      company TEXT NOT NULL,
      domain TEXT,
      email_domain TEXT,
      reason TEXT NOT NULL,
      severity TEXT DEFAULT 'High Risk',
      reporter_name TEXT DEFAULT 'Anonymous Student',
      status TEXT DEFAULT 'Verified',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS internships (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      company TEXT NOT NULL,
      role_category TEXT NOT NULL,
      education_level TEXT NOT NULL,
      is_verified_genuine INTEGER DEFAULT 1,
      is_stipend INTEGER DEFAULT 0,
      stipend_monthly REAL DEFAULT 0,
      stipend_currency TEXT DEFAULT 'INR',
      stipend_usd_equiv REAL DEFAULT 0,
      duration_months INTEGER DEFAULT 3,
      work_mode TEXT DEFAULT 'Remote',
      location TEXT DEFAULT 'Remote',
      skills_json TEXT DEFAULT '[]',
      official_url TEXT NOT NULL,
      recruiter_email TEXT DEFAULT '',
      deadline TEXT DEFAULT '',
      description TEXT NOT NULL,
      verification_note TEXT DEFAULT 'Verified official portal • No registration fee',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS revoked_tokens (
      jti TEXT PRIMARY KEY,
      expires_at INTEGER,
      revoked_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      email TEXT,
      role TEXT,
      action TEXT NOT NULL,
      target TEXT DEFAULT '',
      ip_address TEXT DEFAULT '',
      status TEXT DEFAULT 'success',
      details TEXT DEFAULT '',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // Safe migration for existing databases created before security upgrade
  ensureUserColumn('is_active', 'INTEGER DEFAULT 1');
  ensureUserColumn('failed_login_attempts', 'INTEGER DEFAULT 0');
  ensureUserColumn('locked_until', 'TEXT');
  ensureUserColumn('last_login_at', 'TEXT');

  // Cleanup expired revoked tokens
  const nowSec = Math.floor(Date.now() / 1000);
  db.prepare('DELETE FROM revoked_tokens WHERE expires_at IS NOT NULL AND expires_at < ?').run(nowSec);
}

export function logAudit({
  userId = null,
  email = '',
  role = 'anonymous',
  action,
  target = '',
  ipAddress = '',
  status = 'success',
  details = '',
}) {
  try {
    db.prepare(`
      INSERT INTO audit_logs (user_id, email, role, action, target, ip_address, status, details)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(userId, email, role, action, target, ipAddress, status, details);
  } catch (err) {
    console.error('Audit log error:', err);
  }
}

const CURRENCY_TO_USD = {
  USD: 1,
  EUR: 1.08,
  GBP: 1.27,
  INR: 0.012,
  CAD: 0.74,
  AUD: 0.66,
};

export async function seedDatabase() {
  // Seed standard demo user account
  const existingUser = db.prepare('SELECT id FROM users WHERE email = ?').get('demo@internshield.app');
  let demoUserId = existingUser?.id;

  if (!demoUserId) {
    const info = db
      .prepare('INSERT INTO users (name, email, password_hash, role, is_active) VALUES (?, ?, ?, ?, 1)')
      .run('Aarav Mehta (Student)', 'demo@internshield.app', hashPassword('Demo@1234'), 'user');
    demoUserId = Number(info.lastInsertRowid);
  }

  // Ensure strictly ONE authorized administrator account configured via env
  const authorizedAdminEmail = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const authorizedAdminPassword = process.env.ADMIN_PASSWORD || '';

  if (authorizedAdminEmail && authorizedAdminPassword) {
    // Demote/remove any old default admin accounts so only the authorized admin email has admin role
    db.prepare("DELETE FROM users WHERE role = 'admin' AND LOWER(email) != ?").run(authorizedAdminEmail);

    const existingAdmin = db
      .prepare('SELECT id FROM users WHERE LOWER(email) = ?')
      .get(authorizedAdminEmail);

    if (!existingAdmin) {
      db.prepare('INSERT INTO users (name, email, password_hash, role, is_active) VALUES (?, ?, ?, ?, 1)').run(
        'Administrator',
        authorizedAdminEmail,
        hashPassword(authorizedAdminPassword),
        'admin'
      );
      logAudit({
        email: authorizedAdminEmail,
        role: 'system',
        action: 'ADMIN_ACCOUNT_CONFIGURED',
        target: 'users',
        status: 'success',
        details: 'Authorized administrator account initialized with salted scrypt password hash.',
      });
    } else {
      db.prepare(`
        UPDATE users
        SET role = 'admin',
            password_hash = ?,
            is_active = 1,
            failed_login_attempts = 0,
            locked_until = NULL
        WHERE id = ?
      `).run(hashPassword(authorizedAdminPassword), existingAdmin.id);
    }
  }

  // Seed reported scams blacklist
  const reportCount = db.prepare('SELECT COUNT(*) as c FROM reported_scams').get().c;
  if (reportCount === 0) {
    const insertReport = db.prepare(`
      INSERT INTO reported_scams (company, domain, email_domain, reason, severity, reporter_name, status)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    const seededReports = [
      ['Apex Global Tech Solutions Pvt', 'bit.ly', 'gmail.com', 'Demanded Rs. 1,499 UPI registration fee before onboarding via WhatsApp.', 'Critical', 'Priya S.', 'Verified'],
      ['Google Careers Portal Clone', 'google-careers-portal.xyz', 'google-careers-portal.xyz', 'Phishing lookalike site impersonating Google Cloud internship program.', 'Critical', 'Daniel K.', 'Verified'],
      ['NextGen AI Labs Remote', 'nextgen-interns.top', 'nextgen-interns.top', 'Asked interns to buy a mandatory training kit certificate for $95.', 'High Risk', 'Rohan V.', 'Verified'],
      ['QuickEarn Data Solutions', 'quickearn-jobs.click', 'outlook.com', 'No-interview data entry offer collecting Aadhaar/PAN card details upfront.', 'Critical', 'Ananya R.', 'Under Review'],
      ['CloudSpark Academy', 'cloudspark-offers.info', 'yahoo.com', 'Promised 100% placement guarantee and requested refundable security deposit.', 'High Risk', 'Liam P.', 'Verified'],
    ];
    for (const row of seededReports) {
      insertReport.run(...row);
    }
  }

  // Seed sample scan history for demo user
  const scanCount = db.prepare('SELECT COUNT(*) as c FROM scans').get().c;
  if (scanCount === 0) {
    const reports = db.prepare('SELECT * FROM reported_scams').all();
    const insertScan = db.prepare(`
      INSERT INTO scans (
        user_id, title, company, url, email, stipend_monthly, currency,
        duration_months, work_mode, payment_requested, job_description,
        risk_score, trust_score, verdict, verdict_label, verdict_summary,
        confidence, breakdown_json, flags_json, positives_json,
        recommendations_json, domain_info_json
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    for (const sample of SAMPLE_INTERNSHIPS) {
      const d = sample.data;
      const prevDns = process.env.ENABLE_LIVE_DNS;
      process.env.ENABLE_LIVE_DNS = 'false';
      const result = await analyzeInternship(d, reports);
      process.env.ENABLE_LIVE_DNS = prevDns;

      insertScan.run(
        demoUserId,
        d.title,
        d.company,
        d.url,
        d.email,
        d.stipendMonthly,
        d.currency,
        d.durationMonths,
        d.workMode,
        d.paymentRequested ? 1 : 0,
        d.description,
        result.riskScore,
        result.trustScore,
        result.verdict,
        result.verdictLabel,
        result.verdictSummary,
        result.confidence,
        JSON.stringify(result.breakdown),
        JSON.stringify(result.flags),
        JSON.stringify(result.positives),
        JSON.stringify(result.recommendations),
        JSON.stringify(result.domainInfo)
      );
    }
  }

  // Seed verified genuine & stipend internships catalog
  const internshipCount = db.prepare('SELECT COUNT(*) as c FROM internships').get().c;
  if (internshipCount === 0) {
    const insertInternship = db.prepare(`
      INSERT INTO internships (
        title, company, role_category, education_level, is_verified_genuine,
        is_stipend, stipend_monthly, stipend_currency, stipend_usd_equiv,
        duration_months, work_mode, location, skills_json, official_url,
        recruiter_email, deadline, description, verification_note
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    for (const item of SEED_INTERNSHIPS) {
      const usdEquiv = Math.round((item.stipendMonthly || 0) * (CURRENCY_TO_USD[item.stipendCurrency] || 1));
      insertInternship.run(
        item.title,
        item.company,
        item.roleCategory,
        item.educationLevel,
        item.isVerifiedGenuine ? 1 : 0,
        item.isStipend ? 1 : 0,
        item.stipendMonthly || 0,
        item.stipendCurrency || 'INR',
        usdEquiv,
        item.durationMonths || 3,
        item.workMode || 'Remote',
        item.location || 'Remote',
        JSON.stringify(item.skills || []),
        item.officialUrl,
        item.recruiterEmail || '',
        item.deadline || '',
        item.description,
        item.verificationNote || 'Verified official career portal • Zero application fee'
      );
    }
  }

  // Initial audit entry if empty
  const auditCount = db.prepare('SELECT COUNT(*) as c FROM audit_logs').get().c;
  if (auditCount === 0) {
    logAudit({
      email: 'system@internshield.app',
      role: 'system',
      action: 'DATABASE_CONNECTED',
      target: 'internshield.db',
      status: 'success',
      details: 'SQLite database connected in WAL mode with foreign keys enabled.',
    });
  }
}

export function formatScanRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    userId: row.user_id,
    title: row.title,
    company: row.company,
    url: row.url,
    email: row.email,
    stipendMonthly: row.stipend_monthly,
    currency: row.currency,
    durationMonths: row.duration_months,
    workMode: row.work_mode,
    paymentRequested: Boolean(row.payment_requested),
    description: row.job_description,
    riskScore: row.risk_score,
    trustScore: row.trust_score,
    verdict: row.verdict,
    verdictLabel: row.verdict_label,
    verdictSummary: row.verdict_summary,
    confidence: row.confidence,
    breakdown: JSON.parse(row.breakdown_json),
    flags: JSON.parse(row.flags_json),
    positives: JSON.parse(row.positives_json),
    recommendations: JSON.parse(row.recommendations_json),
    domainInfo: JSON.parse(row.domain_info_json),
    createdAt: row.created_at,
  };
}

export function formatInternshipRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    title: row.title,
    company: row.company,
    roleCategory: row.role_category,
    educationLevel: row.education_level,
    isVerifiedGenuine: Boolean(row.is_verified_genuine),
    isStipend: Boolean(row.is_stipend),
    stipendMonthly: row.stipend_monthly,
    stipendCurrency: row.stipend_currency,
    stipendUsdEquiv: row.stipend_usd_equiv,
    durationMonths: row.duration_months,
    workMode: row.work_mode,
    location: row.location,
    skills: JSON.parse(row.skills_json || '[]'),
    officialUrl: row.official_url,
    recruiterEmail: row.recruiter_email,
    deadline: row.deadline,
    description: row.description,
    verificationNote: row.verification_note,
    createdAt: row.created_at,
  };
}
