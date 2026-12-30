import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import jwt from 'jsonwebtoken';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const dataDir = path.join(__dirname, 'data');
const secretPath = path.join(dataDir, '.jwt_secret');

function loadJwtSecret() {
  if (process.env.JWT_SECRET && process.env.JWT_SECRET.length >= 24) {
    return process.env.JWT_SECRET;
  }
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }
  if (fs.existsSync(secretPath)) {
    const existing = fs.readFileSync(secretPath, 'utf8').trim();
    if (existing.length >= 32) return existing;
  }
  const generated = crypto.randomBytes(64).toString('hex');
  fs.writeFileSync(secretPath, generated, { mode: 0o600 });
  return generated;
}

const JWT_SECRET = loadJwtSecret();
const JWT_ISSUER = 'internshield-api';
const JWT_AUDIENCE = 'internshield-client';
const USER_TOKEN_TTL = '7d';
const ADMIN_TOKEN_TTL = '8h';

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64, { N: 16384, r: 8, p: 1 }).toString('hex');
  return `${salt}:${hash}`;
}

export function verifyPassword(password, stored) {
  if (!stored || !stored.includes(':')) return false;
  const [salt, keyHex] = stored.split(':');
  const keyBuf = Buffer.from(keyHex, 'hex');
  const derivedBuf = crypto.scryptSync(password, salt, 64, { N: 16384, r: 8, p: 1 });
  if (keyBuf.length !== derivedBuf.length) return false;
  return crypto.timingSafeEqual(keyBuf, derivedBuf);
}

export function signToken(user) {
  const jti = crypto.randomUUID();
  const role = user.role === 'admin' ? 'admin' : 'user';
  const ttl = role === 'admin' ? ADMIN_TOKEN_TTL : USER_TOKEN_TTL;
  return jwt.sign(
    {
      sub: user.id,
      email: user.email,
      name: user.name,
      role,
      jti,
    },
    JWT_SECRET,
    { expiresIn: ttl, issuer: JWT_ISSUER, audience: JWT_AUDIENCE }
  );
}

export function verifyToken(token) {
  return jwt.verify(token, JWT_SECRET, {
    issuer: JWT_ISSUER,
    audience: JWT_AUDIENCE,
  });
}

export function extractBearer(req) {
  const header = req.headers.authorization || '';
  if (header.startsWith('Bearer ')) return header.slice(7).trim();
  return null;
}

export function createAuthMiddleware({ db, logAudit }) {
  function resolveSession(req) {
    const token = extractBearer(req);
    if (!token) return { ok: false, status: 401, error: 'Authentication required. Please sign in.' };

    let payload;
    try {
      payload = verifyToken(token);
    } catch {
      return { ok: false, status: 401, error: 'Invalid or expired session token. Please sign in again.' };
    }

    // Check server-side token revocation list
    if (payload.jti) {
      const revoked = db.prepare('SELECT jti FROM revoked_tokens WHERE jti = ?').get(payload.jti);
      if (revoked) {
        return { ok: false, status: 401, error: 'Session has been revoked. Please sign in again.' };
      }
    }

    // Verify account still exists and is active in SQLite
    const userRow = db
      .prepare('SELECT id, name, email, role, is_active FROM users WHERE id = ?')
      .get(payload.sub);
    if (!userRow) {
      return { ok: false, status: 401, error: 'Account no longer exists.' };
    }
    if (!userRow.is_active) {
      return { ok: false, status: 403, error: 'Your account has been suspended by an administrator.' };
    }

    return {
      ok: true,
      token,
      user: {
        sub: userRow.id,
        id: userRow.id,
        name: userRow.name,
        email: userRow.email,
        role: userRow.role,
        jti: payload.jti,
        exp: payload.exp,
      },
    };
  }

  function requireAuth(req, res, next) {
    const session = resolveSession(req);
    if (!session.ok) {
      return res.status(session.status).json({ error: session.error });
    }
    req.user = session.user;
    req.token = session.token;
    return next();
  }

  function requireAdmin(req, res, next) {
    const session = resolveSession(req);
    if (!session.ok) {
      return res.status(session.status).json({ error: session.error });
    }
    if (session.user.role !== 'admin') {
      logAudit?.({
        userId: session.user.id,
        email: session.user.email,
        role: session.user.role,
        action: 'ADMIN_ACCESS_DENIED',
        target: req.originalUrl,
        ipAddress: req.ip,
        status: 'denied',
        details: 'Standard user attempted to access an admin-only endpoint.',
      });
      return res.status(403).json({
        error: 'Administrator privileges required. Please sign in through the Admin Portal.',
      });
    }
    req.user = session.user;
    req.token = session.token;
    return next();
  }

  function optionalAuth(req, _res, next) {
    const session = resolveSession(req);
    req.user = session.ok ? session.user : null;
    req.token = session.ok ? session.token : null;
    return next();
  }

  return { requireAuth, requireAdmin, optionalAuth };
}
