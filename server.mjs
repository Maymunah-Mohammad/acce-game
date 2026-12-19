#!/usr/bin/env node
/**
 * خادم Node.js خفيف ومهيأ للنشر على Railway بدون أي مكتبات خارجية.
 * - يقدّم ملفات الموقع الساكنة ومجلدات الصور بأمان.
 * - يدير المصادقة الحقيقية عبر Google و LinkedIn (OAuth 2.0 / OpenID Connect) مع جلسات موقّعة بـ HMAC-SHA256.
 * - يدير قاعدة بيانات SQLite (node:sqlite) للمستخدمين ولوحة الصدارة في مجلد التخزين الدائم (DATA_DIR أو /data).
 * - يرتّب لوحة الصدارة حسب: عدد المحاور المكتملة (الأكثر أفضل) ثم معدل الوقت المستغرق (الأقصر أفضل)،
 *   ويحسب «المحور الأبرز» لكل لاعب باعتباره المحور الأقل أخطاءً والأسرع إتماماً.
 */

import http from 'node:http';
import crypto from 'node:crypto';
import { existsSync, mkdirSync, copyFileSync, readFileSync, writeFileSync } from 'node:fs';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import {
  buildOwnerAnalyticsPayload,
  buildAnonymizedResearchCsv,
  buildTopicsSummaryCsv,
  buildOwnerDashboardHtml,
} from './owner-dashboard.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 8000;
const HOST = '0.0.0.0';

/* مسار التخزين الدائم: يستخدم /data تلقائياً عند ربط Railway Volume وإلا ./data محلياً */
const DATA_DIR =
  process.env.DATA_DIR ||
  (existsSync('/data') ? '/data' : path.join(__dirname, 'data'));

mkdirSync(DATA_DIR, { recursive: true });

const SEED_BLOG_PATH = path.join(__dirname, 'blog-data.json');
const RUNTIME_BLOG_PATH = path.join(DATA_DIR, 'blog-data.json');
const DB_PATH = path.join(DATA_DIR, 'leaderboard.sqlite');
const SECRET_PATH = path.join(DATA_DIR, '.session-secret');

/* مزامنة المقالات الجديدة من المستودع (blog-data.json) إلى قرص البيانات الدائم عند كل نشر */
function syncBlogDataToRuntime() {
  if (!existsSync(SEED_BLOG_PATH)) return;
  try {
    const seedArticles = JSON.parse(readFileSync(SEED_BLOG_PATH, 'utf8'));
    if (!Array.isArray(seedArticles)) return;

    let merged = seedArticles;
    if (existsSync(RUNTIME_BLOG_PATH)) {
      try {
        const runtimeArticles = JSON.parse(readFileSync(RUNTIME_BLOG_PATH, 'utf8'));
        if (Array.isArray(runtimeArticles)) {
          const seedSlugs = new Set(seedArticles.map((a) => a && a.slug).filter(Boolean));
          const runtimeOnly = runtimeArticles.filter(
            (a) => a && a.slug && !seedSlugs.has(a.slug)
          );
          if (runtimeOnly.length > 0) {
            const featured = seedArticles.filter((a) => a && a.featured);
            const regular = seedArticles.filter((a) => a && !a.featured);
            merged = [...featured, ...runtimeOnly, ...regular];
          }
        }
      } catch {
        merged = seedArticles;
      }
    }
    writeFileSync(RUNTIME_BLOG_PATH, `${JSON.stringify(merged, null, 2)}\n`, 'utf8');
  } catch (err) {
    console.warn('تعذّرت مزامنة blog-data.json إلى قرص البيانات:', err.message);
  }
}

syncBlogDataToRuntime();

/* سر توقيع الجلسات: يُقرأ من المتغير البيئي أو يُولَّد ويُحفظ محلياً في DATA_DIR */
function loadOrCreateSessionSecret() {
  if (process.env.SESSION_SECRET && process.env.SESSION_SECRET.trim().length >= 16) {
    return process.env.SESSION_SECRET.trim();
  }
  if (existsSync(SECRET_PATH)) {
    const saved = readFileSync(SECRET_PATH, 'utf8').trim();
    if (saved.length >= 16) return saved;
  }
  const generated = crypto.randomBytes(32).toString('hex');
  writeFileSync(SECRET_PATH, generated, { mode: 0o600 });
  return generated;
}

const SESSION_SECRET = loadOrCreateSessionSecret();
const SESSION_COOKIE = 'a11y_session';
const OAUTH_STATE_COOKIE = 'a11y_oauth_state';
const SESSION_MAX_AGE_SEC = 30 * 24 * 60 * 60; /* 30 يوماً */

/* تحميل ملف .env.local محلياً فقط عند التطوير (دون الكتابة فوق متغيرات Railway) */
for (const envName of ['.env.local', '.env']) {
  const envPath = path.join(__dirname, envName);
  if (!existsSync(envPath)) continue;
  const lines = readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIdx = line.indexOf('=');
    if (eqIdx === -1) continue;
    const key = line.slice(0, eqIdx).trim();
    let val = line.slice(eqIdx + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (key && !(key in process.env)) {
      process.env[key] = val;
    }
  }
}

const GOOGLE_CLIENT_ID = (process.env.GOOGLE_CLIENT_ID || '').trim();
const GOOGLE_CLIENT_SECRET = (process.env.GOOGLE_CLIENT_SECRET || '').trim();
const LINKEDIN_CLIENT_ID = (process.env.LINKEDIN_CLIENT_ID || '').trim();
const LINKEDIN_CLIENT_SECRET = (process.env.LINKEDIN_CLIENT_SECRET || '').trim();
const BREVO_API_KEY = (process.env.BREVO_API_KEY || '').trim();
const RESEND_API_KEY = (process.env.RESEND_API_KEY || '').trim();
const GIPHY_API_KEY = (process.env.GIPHY_API_KEY || '').trim();
const NEWSLETTER_FROM_EMAIL = (process.env.NEWSLETTER_FROM_EMAIL || '').trim();
const NEWSLETTER_FROM_NAME = (process.env.NEWSLETTER_FROM_NAME || 'تحدّي الوصولية').trim();
const NEWSLETTER_INTERVAL_DAYS = Math.max(1, Number(process.env.NEWSLETTER_INTERVAL_DAYS || 14));
/* الحد الأقصى اليومي لمزوّد الإرسال (Brevo المجاني = 300 رسالة/يوم — عيّني 0 لاحقاً عند الترقية لإلغاء الحد) */
const rawDailyLimit = process.env.NEWSLETTER_DAILY_LIMIT;
const NEWSLETTER_DAILY_LIMIT =
  rawDailyLimit !== undefined && rawDailyLimit !== ''
    ? Math.max(0, Math.floor(Number(rawDailyLimit) || 0))
    : 300;
const OWNER_EMAILS = new Set(
  (process.env.ADMIN_EMAILS || 'wr.maymunah@gmail.com')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean)
);

function isOwnerUser(user) {
  return Boolean(
    user &&
      typeof user.email === 'string' &&
      OWNER_EMAILS.has(user.email.trim().toLowerCase())
  );
}

const hasGoogleAuth = Boolean(GOOGLE_CLIENT_ID && GOOGLE_CLIENT_SECRET);
const hasLinkedInAuth = Boolean(LINKEDIN_CLIENT_ID && LINKEDIN_CLIENT_SECRET);
const hasEmailProvider = Boolean(
  (BREVO_API_KEY || RESEND_API_KEY) && NEWSLETTER_FROM_EMAIL
);

/* تهيئة وترقية قاعدة بيانات SQLite (المستخدمون + لوحة الصدارة) دون فقدان أي بيانات سابقة */
const db = new DatabaseSync(DB_PATH);
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    provider TEXT NOT NULL CHECK (provider IN ('google', 'linkedin')),
    provider_id TEXT NOT NULL,
    name TEXT NOT NULL,
    email TEXT NOT NULL DEFAULT '',
    avatar_url TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now')),
    UNIQUE (provider, provider_id)
  );

  CREATE TABLE IF NOT EXISTS scores (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER REFERENCES users(id),
    name TEXT NOT NULL,
    topic_id TEXT NOT NULL DEFAULT '',
    topic TEXT NOT NULL,
    accuracy INTEGER NOT NULL CHECK (accuracy >= 0 AND accuracy <= 100),
    errors INTEGER NOT NULL DEFAULT 0 CHECK (errors >= 0 AND errors <= 100),
    duration_seconds INTEGER NOT NULL DEFAULT 90 CHECK (duration_seconds >= 1 AND duration_seconds <= 7200),
    score INTEGER NOT NULL DEFAULT 0 CHECK (score >= 0 AND score <= 10000),
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS user_activity (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id),
    activity_type TEXT NOT NULL CHECK (activity_type IN ('article', 'event')),
    item_id TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    UNIQUE (user_id, activity_type, item_id)
  );
`);

const scoreColumns = new Set(
  db.prepare('PRAGMA table_info(scores)').all().map((col) => col.name)
);

if (!scoreColumns.has('user_id')) {
  db.exec(`ALTER TABLE scores ADD COLUMN user_id INTEGER REFERENCES users(id)`);
}
if (!scoreColumns.has('topic_id')) {
  db.exec(`ALTER TABLE scores ADD COLUMN topic_id TEXT NOT NULL DEFAULT ''`);
}
if (!scoreColumns.has('errors')) {
  db.exec(`ALTER TABLE scores ADD COLUMN errors INTEGER NOT NULL DEFAULT 0`);
}
if (!scoreColumns.has('duration_seconds')) {
  db.exec(`ALTER TABLE scores ADD COLUMN duration_seconds INTEGER NOT NULL DEFAULT 90`);
}
if (!scoreColumns.has('duration_ms')) {
  db.exec(`ALTER TABLE scores ADD COLUMN duration_ms INTEGER NOT NULL DEFAULT 0`);
}

const userColumns = new Set(
  db.prepare('PRAGMA table_info(users)').all().map((col) => col.name)
);
if (!userColumns.has('newsletter_opt_in')) {
  db.exec(`ALTER TABLE users ADD COLUMN newsletter_opt_in INTEGER NOT NULL DEFAULT 0`);
}
if (!userColumns.has('newsletter_token')) {
  db.exec(`ALTER TABLE users ADD COLUMN newsletter_token TEXT NOT NULL DEFAULT ''`);
}
if (!userColumns.has('newsletter_updated_at')) {
  db.exec(`ALTER TABLE users ADD COLUMN newsletter_updated_at TEXT NOT NULL DEFAULT ''`);
}

db.exec(`
  CREATE TABLE IF NOT EXISTS newsletter_dispatches (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    slug TEXT NOT NULL UNIQUE,
    sent_at TEXT NOT NULL DEFAULT (datetime('now')),
    recipients_count INTEGER NOT NULL DEFAULT 0
  );
  CREATE TABLE IF NOT EXISTS newsletter_ratings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    issue_key TEXT NOT NULL,
    rating TEXT NOT NULL CHECK (rating IN ('great', 'good', 'needs_improvement')),
    note TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE TABLE IF NOT EXISTS newsletter_section_gifs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    owner_key TEXT NOT NULL,
    article_slug TEXT NOT NULL,
    section_index INTEGER NOT NULL,
    gif_url TEXT NOT NULL,
    gif_alt TEXT NOT NULL DEFAULT '',
    updated_at TEXT NOT NULL DEFAULT (datetime('now')),
    UNIQUE (owner_key, article_slug, section_index)
  );
  CREATE TABLE IF NOT EXISTS newsletter_issues (
    issue_number INTEGER PRIMARY KEY AUTOINCREMENT,
    subject TEXT NOT NULL,
    custom_title TEXT NOT NULL DEFAULT '',
    recipients_count INTEGER NOT NULL DEFAULT 0,
    total_recipients INTEGER NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'completed',
    articles_json TEXT NOT NULL DEFAULT '[]',
    base_origin TEXT NOT NULL DEFAULT 'https://accessibility-game.up.railway.app',
    sent_at TEXT NOT NULL DEFAULT (datetime('now')),
    completed_at TEXT NOT NULL DEFAULT ''
  );
  CREATE TABLE IF NOT EXISTS newsletter_send_queue (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    issue_number INTEGER NOT NULL,
    user_id INTEGER NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'sent', 'skipped', 'failed')),
    error_message TEXT NOT NULL DEFAULT '',
    sent_at TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    UNIQUE (issue_number, user_id)
  );
  CREATE TABLE IF NOT EXISTS newsletter_daily_log (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    sent_day TEXT NOT NULL,
    kind TEXT NOT NULL DEFAULT 'broadcast',
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE TABLE IF NOT EXISTS newsletter_schedule_events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    week_key TEXT NOT NULL,
    event_type TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'sent',
    details TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    UNIQUE (week_key, event_type)
  );
  CREATE TABLE IF NOT EXISTS newsletter_settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL,
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE INDEX IF NOT EXISTS idx_scores_player ON scores (name, topic);
  CREATE INDEX IF NOT EXISTS idx_scores_user ON scores (user_id, topic_id);
  CREATE INDEX IF NOT EXISTS idx_users_newsletter ON users (newsletter_opt_in);
  CREATE INDEX IF NOT EXISTS idx_newsletter_ratings_issue ON newsletter_ratings (issue_key, rating);
  CREATE INDEX IF NOT EXISTS idx_newsletter_gifs_owner ON newsletter_section_gifs (owner_key, article_slug);
  CREATE INDEX IF NOT EXISTS idx_newsletter_queue_status ON newsletter_send_queue (issue_number, status);
  CREATE INDEX IF NOT EXISTS idx_newsletter_daily_day ON newsletter_daily_log (sent_day);
`);

/* ترقية أعمدة newsletter_issues بأمان إن كان الجدول موجوداً سابقاً */
const issueColumns = new Set(
  db.prepare('PRAGMA table_info(newsletter_issues)').all().map((c) => c.name)
);
if (!issueColumns.has('total_recipients')) {
  db.exec(`ALTER TABLE newsletter_issues ADD COLUMN total_recipients INTEGER NOT NULL DEFAULT 0`);
}
if (!issueColumns.has('status')) {
  db.exec(`ALTER TABLE newsletter_issues ADD COLUMN status TEXT NOT NULL DEFAULT 'completed'`);
}
if (!issueColumns.has('articles_json')) {
  db.exec(`ALTER TABLE newsletter_issues ADD COLUMN articles_json TEXT NOT NULL DEFAULT '[]'`);
}
if (!issueColumns.has('base_origin')) {
  db.exec(
    `ALTER TABLE newsletter_issues ADD COLUMN base_origin TEXT NOT NULL DEFAULT 'https://accessibility-game.up.railway.app'`
  );
}
if (!issueColumns.has('completed_at')) {
  db.exec(`ALTER TABLE newsletter_issues ADD COLUMN completed_at TEXT NOT NULL DEFAULT ''`);
}

/* ترحيل أي GIFs محفوظة سابقاً تحت مفاتيح مستخدمين إلى المفتاح الموحّد global حتى لا تُفقد */
try {
  db.exec(`
    INSERT OR IGNORE INTO newsletter_section_gifs (owner_key, article_slug, section_index, gif_url, gif_alt, updated_at)
    SELECT 'global', article_slug, section_index, gif_url, gif_alt, updated_at
    FROM newsletter_section_gifs
    WHERE owner_key != 'global'
    ORDER BY datetime(updated_at) DESC;
  `);
} catch {
  /* تجاهل */
}

/* إزالة الأسماء التجريبية الوهمية السابقة والاحتفاظ بنتائج اللاعبين الحقيقيين فقط */
const LEGACY_DEMO_NAMES = [
  'سارة العتيبي',
  'خالد الحربي',
  'نورة القحطاني',
  'عبدالله الشمري',
  'ريم الدوسري',
  'فيصل الزهراني',
];
const demoPlaceholders = LEGACY_DEMO_NAMES.map(() => '?').join(', ');
db.prepare(`DELETE FROM scores WHERE user_id IS NULL AND name IN (${demoPlaceholders})`).run(
  ...LEGACY_DEMO_NAMES
);

/* أدوات الكوكيز والجلسات الموقّعة */
function parseCookies(req) {
  const header = req.headers.cookie || '';
  const map = {};
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) {
      try {
        map[key] = decodeURIComponent(val);
      } catch {
        map[key] = val;
      }
    }
  }
  return map;
}

function signPayload(payloadObj) {
  const encoded = Buffer.from(JSON.stringify(payloadObj), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

function verifySignedToken(token) {
  if (typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expected = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
    if (parsed.exp && Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

function getRequestOrigin(req) {
  if (process.env.APP_ORIGIN && /^https?:\/\//i.test(process.env.APP_ORIGIN)) {
    return process.env.APP_ORIGIN.replace(/\/+$/, '');
  }
  const protoHeader = req.headers['x-forwarded-proto'];
  const proto =
    typeof protoHeader === 'string' && protoHeader.length > 0
      ? protoHeader.split(',')[0].trim()
      : 'http';
  const host = req.headers['x-forwarded-host'] || req.headers.host || `localhost:${PORT}`;
  return `${proto}://${host}`;
}

function isSecureRequest(req) {
  const origin = getRequestOrigin(req);
  return origin.startsWith('https://');
}

function serializeCookie(name, value, { maxAge, secure, httpOnly = true, sameSite = 'Lax', path: cookiePath = '/' } = {}) {
  const parts = [`${name}=${encodeURIComponent(value)}`, `Path=${cookiePath}`, `SameSite=${sameSite}`];
  if (httpOnly) parts.push('HttpOnly');
  if (secure) parts.push('Secure');
  if (typeof maxAge === 'number') parts.push(`Max-Age=${maxAge}`);
  return parts.join('; ');
}

function getSessionUser(req) {
  const cookies = parseCookies(req);
  const data = verifySignedToken(cookies[SESSION_COOKIE]);
  if (!data || !data.uid) return null;
  const user = db
    .prepare(
      'SELECT id, provider, name, email, avatar_url, newsletter_opt_in FROM users WHERE id = ?'
    )
    .get(Number(data.uid));
  if (!user) return null;
  return {
    id: user.id,
    provider: user.provider,
    name: user.name,
    email: user.email,
    avatarUrl: user.avatar_url,
    newsletterOptIn: Boolean(user.newsletter_opt_in),
    isAdmin: isOwnerUser(user),
  };
}

function upsertOAuthUser({ provider, providerId, name, email, avatarUrl }) {
  const cleanName = String(name || email?.split('@')[0] || 'لاعب الوصولية').trim().slice(0, 40);
  const cleanEmail = String(email || '').trim().slice(0, 120);
  const cleanAvatar = typeof avatarUrl === 'string' && /^https?:\/\//i.test(avatarUrl) ? avatarUrl.slice(0, 400) : '';

  const existing = db
    .prepare('SELECT id FROM users WHERE provider = ? AND provider_id = ?')
    .get(provider, providerId);

  if (existing) {
    db.prepare(
      `UPDATE users SET name = ?, email = ?, avatar_url = ?, updated_at = datetime('now') WHERE id = ?`
    ).run(cleanName, cleanEmail, cleanAvatar, existing.id);
    return {
      id: existing.id,
      provider,
      name: cleanName,
      email: cleanEmail,
      avatarUrl: cleanAvatar,
    };
  }

  const inserted = db
    .prepare(
      `INSERT INTO users (provider, provider_id, name, email, avatar_url)
       VALUES (?, ?, ?, ?, ?)`
    )
    .run(provider, providerId, cleanName, cleanEmail, cleanAvatar);

  return {
    id: Number(inserted.lastInsertRowid),
    provider,
    name: cleanName,
    email: cleanEmail,
    avatarUrl: cleanAvatar,
  };
}

function sanitizeReturnHash(raw) {
  if (typeof raw !== 'string') return '#challenges';
  const trimmed = raw.trim();
  if (/^#[a-z0-9/_-]+$/i.test(trimmed)) return trimmed;
  return '#challenges';
}

/* حد بسيط لطلبات الإرسال لكل عنوان IP لمنع الإغراق */
const rateLimitMap = new Map();
function isRateLimited(ip) {
  const now = Date.now();
  const windowMs = 60_000;
  const maxRequests = 20;
  const recent = (rateLimitMap.get(ip) || []).filter((ts) => now - ts < windowMs);
  recent.push(now);
  rateLimitMap.set(ip, recent);
  return recent.length > maxRequests;
}

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
};

const BLOCKED_TOP_LEVEL = new Set([
  'data',
  'scripts',
  'server.mjs',
  'package.json',
  'railway.json',
]);

function sendJson(res, statusCode, payload, extraHeaders = {}) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    ...extraHeaders,
  });
  res.end(body);
}

function redirect(res, location, cookies = []) {
  const headers = { Location: location, 'Cache-Control': 'no-store' };
  if (cookies.length > 0) {
    headers['Set-Cookie'] = cookies;
  }
  res.writeHead(302, headers);
  res.end();
}

async function readJsonBody(req, maxBytes = 8192) {
  const chunks = [];
  let total = 0;
  for await (const chunk of req) {
    total += chunk.length;
    if (total > maxBytes) {
      throw new Error('PAYLOAD_TOO_LARGE');
    }
    chunks.push(chunk);
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  return raw ? JSON.parse(raw) : {};
}

function getRowDurationMs(row) {
  if (!row) return 60_000;
  const ms = Number(row.duration_ms || 0);
  if (Number.isFinite(ms) && ms > 0) return ms;
  const sec = Number(row.duration_seconds ?? row.durationSeconds ?? 60);
  return Math.max(50, Math.round(sec * 1000));
}

function isBetterAttempt(candidate, currentBest) {
  if (!currentBest) return true;
  if (candidate.errors !== currentBest.errors) {
    return candidate.errors < currentBest.errors;
  }
  const candMs = getRowDurationMs(candidate);
  const bestMs = getRowDurationMs(currentBest);
  if (candMs !== bestMs) {
    return candMs < bestMs;
  }
  return candidate.accuracy > currentBest.accuracy;
}

function getAggregatedLeaderboard(filter = 'all') {
  const rows = db
    .prepare(
      `SELECT
         user_id,
         name,
         topic_id,
         topic,
         accuracy,
         errors,
         duration_seconds,
         duration_ms,
         score,
         created_at,
         CASE WHEN datetime(created_at) >= datetime('now', '-7 days') THEN 1 ELSE 0 END AS is_recent_week
       FROM scores`
    )
    .all();

  const playersMap = new Map();

  for (const row of rows) {
    const playerKey = row.user_id
      ? `uid:${row.user_id}`
      : `name:${String(row.name || '').trim().toLowerCase()}`;
    if (!row.name || !String(row.name).trim()) continue;

    if (!playersMap.has(playerKey)) {
      playersMap.set(playerKey, {
        userId: row.user_id ? Number(row.user_id) : null,
        name: String(row.name).trim(),
        topicsMap: new Map(),
        isRecentWeek: false,
        latestAt: row.created_at || '',
      });
    }

    const player = playersMap.get(playerKey);
    if (row.is_recent_week) player.isRecentWeek = true;
    if ((row.created_at || '') > player.latestAt) {
      player.latestAt = row.created_at || '';
      player.name = String(row.name).trim();
    }

    const topicKey = (row.topic_id && row.topic_id.trim()) || String(row.topic || '').trim();
    const existingBest = player.topicsMap.get(topicKey);
    if (isBetterAttempt(row, existingBest)) {
      player.topicsMap.set(topicKey, row);
    }
  }

  const allPlayers = [];
  for (const player of playersMap.values()) {
    const bestAttempts = Array.from(player.topicsMap.values());
    if (bestAttempts.length === 0) continue;

    const topicsCompleted = bestAttempts.length;
    const avgDurationMs = Math.round(
      bestAttempts.reduce((sum, a) => sum + getRowDurationMs(a), 0) / topicsCompleted
    );
    const avgDurationSeconds = Number((avgDurationMs / 1000).toFixed(2));
    const avgAccuracy = Math.round(
      bestAttempts.reduce((sum, a) => sum + Number(a.accuracy || 0), 0) /
        topicsCompleted
    );

    let standout = bestAttempts[0];
    for (const attempt of bestAttempts) {
      if (isBetterAttempt(attempt, standout)) {
        standout = attempt;
      }
    }

    const standoutMs = getRowDurationMs(standout);

    allPlayers.push({
      userId: player.userId,
      name: player.name,
      topicsCompleted,
      avgDurationMs,
      avgDurationSeconds,
      avgAccuracy,
      bestTopic: standout.topic,
      bestTopicErrors: Number(standout.errors || 0),
      bestTopicDurationMs: standoutMs,
      bestTopicDurationSeconds: Number((standoutMs / 1000).toFixed(2)),
      period: player.isRecentWeek ? 'week' : 'all',
      latestAt: player.latestAt,
    });
  }

  allPlayers.sort((a, b) => {
    if (b.topicsCompleted !== a.topicsCompleted) {
      return b.topicsCompleted - a.topicsCompleted;
    }
    if (a.avgDurationMs !== b.avgDurationMs) {
      return a.avgDurationMs - b.avgDurationMs;
    }
    if (b.avgAccuracy !== a.avgAccuracy) {
      return b.avgAccuracy - a.avgAccuracy;
    }
    return a.latestAt.localeCompare(b.latestAt);
  });

  const filtered = allPlayers
    .filter((entry) => {
      if (filter === 'week') return entry.period === 'week';
      if (filter === 'perfect') return entry.avgAccuracy >= 95;
      return true;
    })
    .slice(0, 50);

  return { entries: filtered, total: allPlayers.length };
}

function getClientIp(req) {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.length > 0) {
    return forwarded.split(',')[0].trim();
  }
  return req.socket.remoteAddress || 'unknown';
}

const SHARE_TOPIC_NAMES = {
  'navigation-predictability': 'التنقل وقابلية التنبؤ',
  'interactive-focus': 'التركيز التفاعلي',
  'forms-friction': 'النماذج وتقليل العوائق',
  'color-appearance': 'الألوان والمظهر',
  'typography-reading': 'الطباعة والقراءة',
  'animation-motion': 'الحركة والرسوم المتحركة',
  'layout-structure': 'التخطيط والبنية',
  'media-images': 'الوسائط والصور',
  'input-gestures': 'الإدخال والإيماءات',
  'touch-targets': 'اللمس وأحجام الأهداف',
  'arabic-rtl': 'الوصولية العربية والـ RTL',
  'ux-writing': 'كتابة تجربة المستخدم (UX Writing)',
  'ai-chatbots': 'واجهات الذكاء الاصطناعي والمحادثات',
  'cognitive-adhd': 'الوصولية المعرفية وتخفيف التشتّت',
  'dark-mode-contrast': 'الوضع الداكن والتباين العالي',
  'ecommerce-checkout': 'التجارة الإلكترونية والدفع',
  'dataviz-dashboards': 'البيانات ولوحات التحكم',
  'mobile-app-a11y': 'الوصولية في تطبيقات الجوال',
  'wcag-em': 'منهجية تقييم الوصولية (WCAG-EM 2.0)',
  'wcag-em-step-1': 'WCAG-EM 2.0 — الخطوة 1: تحديد نطاق التقييم',
  'wcag-em-step-2': 'WCAG-EM 2.0 — الخطوة 2: استكشاف المنتج الرقمي',
  'wcag-em-step-3': 'WCAG-EM 2.0 — الخطوة 3: اختيار عيّنة ممثّلة',
  'wcag-em-step-4': 'WCAG-EM 2.0 — الخطوة 4: تقييم العيّنة المختارة',
  'wcag-em-step-5': 'WCAG-EM 2.0 — الخطوة 5: إعداد تقرير نتائج التقييم',
};

function escapeHtmlAttr(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatShareDuration(sec) {
  const s = Math.max(0.05, Math.min(7200, Number(sec) || 60));
  const m = Math.floor(s / 60);
  const r = Number((s - m * 60).toFixed(2));
  const rStr = r.toFixed(2);
  if (m === 0) return `${rStr} ث`;
  return `${m} د ${rStr} ث`;
}

/* =====================================================================
   محرّك النشرة البريدية الدورية لملخصات مقالات الوصولية (PDPL + WCAG)
   ===================================================================== */

function loadSavedSectionGifs() {
  const map = {};
  try {
    const rows = db
      .prepare(
        `SELECT owner_key, article_slug, section_index, gif_url, gif_alt
         FROM newsletter_section_gifs
         ORDER BY CASE WHEN owner_key = 'global' THEN 0 ELSE 1 END, datetime(updated_at) DESC`
      )
      .all();
    for (const r of rows) {
      const k = `${r.article_slug}::${r.section_index}`;
      if (!map[k] && r.gif_url) {
        map[k] = {
          gifUrl: r.gif_url || '',
          gifAlt: r.gif_alt || '',
        };
      }
    }
  } catch {
    /* تجاهل */
  }
  return map;
}

function loadBlogArticles() {
  const targetBlogPath = existsSync(RUNTIME_BLOG_PATH)
    ? RUNTIME_BLOG_PATH
    : SEED_BLOG_PATH;
  try {
    const parsed = JSON.parse(readFileSync(targetBlogPath, 'utf8'));
    if (!Array.isArray(parsed)) return [];
    const savedGifs = loadSavedSectionGifs();
    return parsed.map((art) => {
      if (!art || !Array.isArray(art.sections)) return art;
      const slug = String(art.slug || '');
      const enrichedSections = art.sections.map((sec, idx) => {
        const saved = savedGifs[`${slug}::${idx}`];
        if (saved && saved.gifUrl) {
          return {
            ...sec,
            gifUrl: saved.gifUrl,
            gifAlt: saved.gifAlt || sec.gifAlt || sec.heading || '',
          };
        }
        return sec;
      });
      return { ...art, sections: enrichedSections };
    });
  } catch {
    return [];
  }
}

function getOrCreateNewsletterToken(userId) {
  const row = db
    .prepare('SELECT newsletter_token FROM users WHERE id = ?')
    .get(Number(userId));
  if (row && row.newsletter_token && row.newsletter_token.length >= 24) {
    return row.newsletter_token;
  }
  const token = crypto.randomBytes(24).toString('hex');
  db.prepare('UPDATE users SET newsletter_token = ? WHERE id = ?').run(token, Number(userId));
  return token;
}

function getNewsletterCategoryStyle(category) {
  if (category === 'standards') {
    return { bg: '#F3EEFF', color: '#5B21B6', border: '#DDD6FE' };
  }
  if (category === 'ai') {
    return { bg: '#E6F7FA', color: '#0B6E7E', border: '#B5E8F0' };
  }
  return { bg: '#FFF4EB', color: '#9A3412', border: '#FED7AA' };
}

function getNextNewsletterIssueNumber() {
  try {
    const row = db.prepare('SELECT COUNT(*) AS count FROM newsletter_issues').get();
    return Number(row?.count || 0) + 1;
  } catch {
    return 1;
  }
}

function composeNewsletterSubject(issueNumber, customTitle = '') {
  const num = Math.max(1, Number(issueNumber) || 1);
  const base = `نشرة أخبار الوصولية الرقمية # ${num}`;
  const cleanCustom = String(customTitle || '').trim();
  return cleanCustom ? `${base} — ${cleanCustom}` : base;
}

/* اختيار أحدث 4 مقالات لم تُرسل في الأعداد السابقة (حتى لا تتكرر المقالات القديمة في العدد الجديد) */
function getDigestArticlesForIssue(articles) {
  const all = Array.isArray(articles) ? articles : [];
  if (all.length === 0) return [];
  let sentSlugs = new Set();
  try {
    sentSlugs = new Set(
      db.prepare('SELECT slug FROM newsletter_dispatches').all().map((r) => String(r.slug || ''))
    );
  } catch {
    sentSlugs = new Set();
  }
  const unsent = all.filter((a) => a && a.slug && !sentSlugs.has(String(a.slug)));
  if (unsent.length > 0) {
    return unsent.slice(0, 4);
  }
  return all.slice(0, 4);
}

function buildNewsletterDigestHtml({
  recipientName = 'صديق الوصولية',
  articles = [],
  baseOrigin = 'https://accessibility-game.up.railway.app',
  unsubscribeUrl = '',
  isPreview = false,
  savedGifs = {},
  issueNumber = 1,
  customTitle = '',
  queueSummary = null,
} = {}) {
  const safeIssueNum = Math.max(1, Number(issueNumber) || 1);
  const baseSubject = `نشرة أخبار الوصولية الرقمية # ${safeIssueNum}`;
  const cleanCustomTitle = String(customTitle || '').trim();
  const fullSubject = composeNewsletterSubject(safeIssueNum, cleanCustomTitle);
  const firstName = escapeHtmlAttr(
    String(recipientName || 'صديق الوصولية').trim().split(/\s+/)[0] || 'صديق الوصولية'
  );
  const issueDate = new Intl.DateTimeFormat('ar-SA', {
    month: 'long',
    year: 'numeric',
  }).format(new Date());

  const digestArticles = (Array.isArray(articles) ? articles : []).slice(0, 4);

  const cardsHtml = digestArticles
    .map((art) => {
      const tagStyle = getNewsletterCategoryStyle(art.category);
      const articleSlug = String(art.slug || '');
      const articleUrl = `${baseOrigin}/#blog/${encodeURIComponent(articleSlug)}`;
      const validSources = Array.isArray(art.sources)
        ? art.sources.filter((s) => s && typeof s.url === 'string' && /^https?:\/\//i.test(s.url))
        : [];

      /* استخدام النسخة المبسّطة للنشرة (مستوى قرائية عمر 12 سنة) إن وُجدت، مع إبقاء مقالات المدونة كما هي */
      const nl = art.newsletter && typeof art.newsletter === 'object' ? art.newsletter : null;
      const displayTitle = (nl && nl.title) || art.title || '';
      const displayCalloutTitle = (nl && nl.calloutTitle) || art.calloutTitle || 'الخلاصة السريعة';
      const displayCalloutText = (nl && nl.calloutText) || art.calloutText || '';
      const displayExcerpt = (nl && nl.excerpt) || art.excerpt || '';
      const displayTakeawayTitle = (nl && nl.takeawayTitle) || art.takeawayTitle || 'الفكرة الأساسية';
      const displayTakeawayText = (nl && nl.takeawayText) || art.takeawayText || '';
      const rawBlogSections = Array.isArray(art.sections) ? art.sections : [];
      const sections =
        nl && Array.isArray(nl.sections) && nl.sections.length > 0
          ? nl.sections
          : rawBlogSections;
      /* الاكتفاء بـ GIF واحد لكل مقال (الأولوية للقسم 0 مع التوافق مع أي GIF محفوظ سابقاً) */
      let coverSecIdx = 0;
      let coverGifUrl = '';
      let coverGifAlt = '';
      const candidateIndices = Array.from(
        new Set([0, ...sections.map((_, i) => i), ...rawBlogSections.map((_, i) => i)])
      );
      for (const idx of candidateIndices) {
        const savedEntry = savedGifs[`${articleSlug}::${idx}`] || null;
        const secCandidate = sections[idx] || {};
        const rawCandidate = rawBlogSections[idx] || {};
        const urlCandidate =
          (savedEntry && savedEntry.gifUrl) || secCandidate.gifUrl || rawCandidate.gifUrl || '';
        if (/^https?:\/\//i.test(urlCandidate)) {
          coverSecIdx = idx;
          coverGifUrl = urlCandidate;
          coverGifAlt =
            (savedEntry && savedEntry.gifAlt) ||
            secCandidate.gifAlt ||
            rawCandidate.gifAlt ||
            displayTitle ||
            'صورة توضيحية متحركة';
          break;
        }
      }
      const hasCoverGif = /^https?:\/\//i.test(coverGifUrl);
      const coverSecKey = `${articleSlug}::${coverSecIdx}`;

      const articleGifSlot = hasCoverGif
        ? `<div data-gif-slot="${escapeHtmlAttr(coverSecKey)}" style="margin:12px 0 14px;text-align:center;">
             <img src="${escapeHtmlAttr(coverGifUrl)}" alt="${escapeHtmlAttr(coverGifAlt)}" style="max-width:460px;width:100%;height:auto;border-radius:14px;border:1px solid #E9E2F8;display:block;margin:0 auto;">
           </div>`
        : `<div data-gif-slot="${escapeHtmlAttr(coverSecKey)}" style="display:none;margin:12px 0 14px;text-align:center;"></div>`;

      const articleInlineEditorHtml = isPreview
        ? `<div data-studio-only="1" data-inline-editor="${escapeHtmlAttr(coverSecKey)}" data-article-slug="${escapeHtmlAttr(articleSlug)}" data-section-index="${coverSecIdx}" data-section-heading="${escapeHtmlAttr(displayTitle)}" style="margin:8px 0 14px;">
             <div style="display:flex;flex-wrap:wrap;align-items:center;gap:6px;">
               <button type="button" data-open-picker style="padding:6px 12px;border-radius:9px;border:1px dashed #A78BFA;background:#FAF6FF;color:#5B21B6;font-weight:700;font-size:12.5px;cursor:pointer;font-family:inherit;">
                 ${hasCoverGif ? 'تغيير GIF المقال' : '+ إضافة GIF للمقال'}
               </button>
               <button type="button" data-clear-gif style="display:${hasCoverGif ? 'inline-block' : 'none'};padding:6px 11px;border-radius:9px;border:1px solid #FBCFE8;background:#FDF2F8;color:#BE185D;font-weight:700;font-size:12px;cursor:pointer;font-family:inherit;">
                 حذف الـ GIF
               </button>
               <span data-save-badge style="font-size:12px;font-weight:700;color:#0E8A9E;display:none;"></span>
             </div>
             <div data-picker-drawer style="display:none;margin-top:8px;padding:12px;border-radius:12px;background:#FAF8FF;border:1.5px solid #DDD6FE;">
               <div data-quick-chips style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px;"></div>
               <div style="display:flex;gap:8px;margin-bottom:8px;">
                 <input type="search" data-search-input placeholder="ابحثي بالإنجليزية في GIPHY (مثل: wow, applause, coding, thinking)..." style="flex:1;padding:8px 11px;border-radius:9px;border:1px solid #D4CBEB;background:#FFFFFF;font-family:inherit;font-size:13px;">
                 <button type="button" data-search-btn style="padding:8px 15px;border-radius:9px;border:none;background:#6D28D9;color:#FFFFFF;font-weight:700;font-size:13px;cursor:pointer;font-family:inherit;">بحث</button>
               </div>
               <p data-picker-status style="margin:0 0 8px;font-size:12.5px;color:#52476B;display:none;"></p>
               <div data-gif-grid style="display:grid;grid-template-columns:repeat(auto-fill,minmax(120px,1fr));gap:8px;margin-bottom:10px;"></div>
               <div style="display:flex;flex-wrap:wrap;gap:8px;padding-top:8px;border-top:1px solid #EAE4F7;">
                 <input type="url" data-gif-input value="${escapeHtmlAttr(coverGifUrl)}" placeholder="أو الصقي رابط GIF مباشر (https://...gif)" style="flex:2;min-width:180px;padding:7px 10px;border-radius:8px;border:1px solid #D4CBEB;background:#FFFFFF;font-family:inherit;font-size:12px;direction:ltr;">
                 <input type="text" data-alt-input value="${escapeHtmlAttr(hasCoverGif ? coverGifAlt : '')}" placeholder="وصف بديل (Alt للوصولية)" style="flex:1;min-width:140px;padding:7px 10px;border-radius:8px;border:1px solid #D4CBEB;background:#FFFFFF;font-family:inherit;font-size:12px;">
                 <button type="button" data-apply-manual style="padding:7px 12px;border-radius:8px;border:none;background:#0E8A9E;color:#FFFFFF;font-weight:700;font-size:12px;cursor:pointer;font-family:inherit;">حفظ الرابط</button>
               </div>
             </div>
           </div>`
        : '';

      const sectionsHtml = sections
        .map((sec) => {
          const paragraphs = Array.isArray(sec.paragraphs) ? sec.paragraphs : [];
          const paragraphsHtml = paragraphs
            .slice(0, 2)
            .map(
              (p) =>
                `<p style="margin:0 0 8px;font-size:14.5px;line-height:1.78;color:#32294A;">${escapeHtmlAttr(p)}</p>`
            )
            .join('');

          const points = Array.isArray(sec.points) ? sec.points : [];
          const pointsHtml =
            points.length > 0
              ? `<ul style="margin:6px 0 10px;padding:0 18px 0 0;color:#32294A;">
                   ${points
                     .map(
                       (pt) =>
                         `<li style="margin:0 0 7px;font-size:14px;line-height:1.72;">
                            <strong style="color:#1F1638;">${escapeHtmlAttr(pt.label || '')}</strong>
                            ${escapeHtmlAttr(pt.text || '')}
                          </li>`
                     )
                     .join('')}
                 </ul>`
              : '';

          return `
            <div style="margin:14px 0 0;padding-top:12px;border-top:1px dashed #EAE4F7;">
              <h3 style="margin:0 0 8px;font-size:16px;line-height:1.45;font-weight:700;color:#2D1F4F;">
                ${escapeHtmlAttr(sec.heading || '')}
              </h3>
              ${paragraphsHtml}
              ${pointsHtml}
            </div>`;
        })
        .join('');

      const sourceLinksHtml =
        validSources.length > 0
          ? validSources
              .map(
                (src) => `
                  <a href="${escapeHtmlAttr(src.url)}" target="_blank" rel="noopener noreferrer" style="display:inline-block;margin-top:6px;padding:9px 14px;border-radius:10px;background-color:#F0FAFC;border:1px solid #B5E8F0;color:#0B6E7E;font-size:13px;font-weight:700;text-decoration:none;">
                    المصدر: ${escapeHtmlAttr(src.title || src.url)} ↗
                  </a>`
              )
              .join(' ')
          : '';

      return `
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 22px;background-color:#FFFFFF;border:1px solid #E9E2F8;border-radius:18px;">
          <tr>
            <td style="padding:24px;text-align:right;direction:rtl;">
              <div style="margin:0 0 10px;">
                <span style="display:inline-block;padding:4px 12px;border-radius:999px;font-size:12px;font-weight:700;background-color:${tagStyle.bg};color:${tagStyle.color};border:1px solid ${tagStyle.border};">
                  ${escapeHtmlAttr(art.categoryLabel || 'أبحاث وتقنيات')}
                </span>
                <span style="display:inline-block;margin-right:8px;font-size:12px;color:#5B5273;">
                  ${escapeHtmlAttr(art.date || '')}${art.readTime ? ` • ${escapeHtmlAttr(art.readTime)}` : ''}
                </span>
              </div>

              <h2 style="margin:0 0 12px;font-size:20px;line-height:1.45;font-weight:700;color:#1F1638;">
                ${escapeHtmlAttr(displayTitle)}
              </h2>

              ${articleGifSlot}
              ${articleInlineEditorHtml}

              ${
                displayCalloutText
                  ? `<div style="margin:0 0 12px;padding:13px 15px;background-color:#FEFCE8;border-right:4px solid #6D28D9;border-radius:10px;">
                       <strong style="display:block;margin-bottom:4px;font-size:13.5px;color:#3B1764;">${escapeHtmlAttr(displayCalloutTitle)}</strong>
                       <span style="font-size:14.5px;line-height:1.7;color:#2D2446;">${escapeHtmlAttr(displayCalloutText)}</span>
                     </div>`
                  : `<p style="margin:0 0 12px;font-size:15px;line-height:1.75;color:#32294A;">${escapeHtmlAttr(displayExcerpt)}</p>`
              }

              ${sectionsHtml}

              ${
                displayTakeawayText
                  ? `<div style="margin:14px 0 0;padding:12px 15px;background-color:#FAF6FF;border:1px solid #DDD6FE;border-radius:12px;">
                       <strong style="display:block;margin-bottom:4px;font-size:13.5px;color:#5B21B6;">${escapeHtmlAttr(displayTakeawayTitle)}</strong>
                       <span style="font-size:14px;line-height:1.7;color:#32294A;">${escapeHtmlAttr(displayTakeawayText)}</span>
                     </div>`
                  : ''
              }

              ${
                sourceLinksHtml
                  ? `<div style="margin-top:16px;padding-top:12px;border-top:1px solid #F1ECFA;">
                       ${sourceLinksHtml}
                     </div>`
                  : ''
              }
            </td>
          </tr>
        </table>`;
    })
    .join('');

  const quotaInfo = queueSummary || {
    dailyLimit: NEWSLETTER_DAILY_LIMIT,
    sentToday: 0,
    remainingToday: NEWSLETTER_DAILY_LIMIT > 0 ? NEWSLETTER_DAILY_LIMIT : null,
    activeCampaign: null,
  };
  const activeCamp = quotaInfo.activeCampaign || null;
  const quotaBadgeText =
    quotaInfo.dailyLimit > 0
      ? `حصة الإرسال اليومية المتبقية (Brevo): ${quotaInfo.remainingToday} / ${quotaInfo.dailyLimit} رسالة`
      : 'وضع الإرسال المفتوح (بدون حد يومي)';
  const activeCampHtml = activeCamp
    ? `<div style="margin-top:10px;padding:10px 12px;border-radius:10px;background:#E6F7FA;border:1px solid #99E2EE;color:#0B5563;font-size:12.5px;line-height:1.65;">
         <strong>إرسال تراكمي قيد الاستكمال تلقائياً:</strong>
         «${escapeHtmlAttr(activeCamp.subject)}» — تم إرسال <strong>${activeCamp.sentCount}</strong> من أصل <strong>${activeCamp.totalRecipients}</strong> مشترك
         (متبقي <strong>${activeCamp.pendingCount}</strong> مشترك${activeCamp.estimatedDaysLeft > 0 ? ` • يُستكمل تلقائياً خلال ~${activeCamp.estimatedDaysLeft} يوم بمعدل ${quotaInfo.dailyLimit} مشترك يومياً` : ''}).
       </div>`
    : '';
  const sched = quotaInfo.schedule || { autoSendEnabled: true };
  const autoSendEnabled = sched.autoSendEnabled !== false;
  const scheduleBarHtml = `<div style="margin-top:10px;padding:10px 12px;border-radius:10px;background:${autoSendEnabled ? '#F5FCFD' : '#FFF4EB'};border:1px solid ${autoSendEnabled ? '#99E2EE' : '#FDBA74'};color:${autoSendEnabled ? '#0B5563' : '#9A3412'};font-size:12.5px;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;">
       <span id="studio-schedule-label">
         <strong>الجدول الأسبوعي:</strong> تذكير الـ GIFs على بريدك كل <strong>أحد 9:30 ص</strong> (بعد نزول المقالات الجديدة) • الإرسال التلقائي كل <strong>خميس 9:00 ص</strong> (بتوقيت السعودية) — الحالة: <strong>${autoSendEnabled ? 'مفعّل ✓' : 'متوقف مؤقتاً'}</strong>
       </span>
       <span style="display:inline-flex;flex-wrap:wrap;gap:6px;">
         <button type="button" id="studio-reminder-test-btn" style="padding:6px 11px;border-radius:8px;border:1px solid #99E2EE;background:#FFFFFF;color:#0B5563;font-weight:700;font-size:12px;cursor:pointer;font-family:inherit;">
           إرسال تذكير الـ GIFs لبريدي الآن
         </button>
         <button type="button" id="studio-schedule-toggle-btn" data-enabled="${autoSendEnabled ? '1' : '0'}" style="padding:6px 11px;border-radius:8px;border:1px solid #D4CBEB;background:#FFFFFF;color:#4C1D95;font-weight:700;font-size:12px;cursor:pointer;font-family:inherit;">
           ${autoSendEnabled ? 'إيقاف التلقائي مؤقتاً' : 'تفعيل الإرسال التلقائي'}
         </button>
       </span>
     </div>`;

  const previewStudio = isPreview
    ? `<aside id="newsletter-preview-studio" data-studio-only="1" style="max-width:640px;margin:0 auto 18px;padding:14px 18px;background-color:#FFFFFF;border:2px solid #C4B5FD;border-radius:16px;font-size:13.5px;color:#1F1638;text-align:right;direction:rtl;box-shadow:0 8px 24px rgba(109,40,217,0.08);">
         <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;">
           <div>
             <strong style="font-size:15px;color:#5B21B6;">معاينة النشرة الدورية (الحفظ التلقائي للـ GIFs مفعّل)</strong>
             <p style="margin:3px 0 0;font-size:12.5px;color:#52476B;">${escapeHtmlAttr(quotaBadgeText)} — إذا زاد عدد المشتركين عن الحد اليومي، يُرسل الخادم ${quotaInfo.dailyLimit > 0 ? quotaInfo.dailyLimit : 'الجميع'} يومياً تلقائياً حتى يكتمل الجميع.</p>
           </div>
           <div style="display:flex;flex-wrap:wrap;gap:8px;">
             <button type="button" id="studio-save-all-btn" style="padding:9px 14px;border-radius:10px;border:none;background:#0E8A9E;color:#FFFFFF;font-weight:700;font-size:13px;cursor:pointer;font-family:inherit;">
               حفظ جميع الـ GIFs الآن
             </button>
             <button type="button" id="studio-send-test-btn" style="padding:9px 14px;border-radius:10px;border:1.5px solid #6D28D9;background:#FFFFFF;color:#5B21B6;font-weight:700;font-size:13px;cursor:pointer;font-family:inherit;">
               إرسال تجريبي لبريدي
             </button>
             <button type="button" id="studio-send-all-btn" ${activeCamp ? 'disabled title="يوجد عدد قيد الإرسال التراكمي حالياً"' : ''} style="padding:9px 14px;border-radius:10px;border:none;background:${activeCamp ? '#A78BFA' : '#6D28D9'};color:#FFFFFF;font-weight:700;font-size:13px;cursor:${activeCamp ? 'not-allowed' : 'pointer'};font-family:inherit;">
               ${activeCamp ? 'جارٍ إكمال إرسال العدد السابق...' : 'اعتماد وإرسال للمشتركين الآن'}
             </button>
             <button type="button" id="studio-mode-btn" style="padding:9px 13px;border-radius:10px;border:1px solid #DDD6FE;background:#F3EEFF;color:#5B21B6;font-weight:700;font-size:13px;cursor:pointer;font-family:inherit;">
               إخفاء أزرار التعديل للمعاينة
             </button>
             <a href="/owner" style="padding:9px 13px;border-radius:10px;border:1px solid #E2DDF0;background:#FFFFFF;color:#3A3154;font-weight:700;font-size:13px;text-decoration:none;">
               لوحة المدير ←
             </a>
           </div>
         </div>
         ${activeCampHtml}
         ${scheduleBarHtml}
         <div style="margin-top:10px;padding:10px 12px;border-radius:10px;background:#FAF8FF;border:1px solid #E9E2F8;">
           <div style="font-size:12.5px;color:#52476B;margin-bottom:6px;">
             عنوان الإرسال الحالي:
             <strong id="studio-subject-preview" style="color:#4C1D95;">${escapeHtmlAttr(fullSubject)}</strong>
           </div>
           <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;">
             <label for="studio-custom-title-input" style="font-size:12.5px;font-weight:700;color:#4C1D95;">عنوان إضافي اختياري:</label>
             <input type="text" id="studio-custom-title-input" value="${escapeHtmlAttr(cleanCustomTitle)}" placeholder="اتركيه فارغاً للاكتفاء بـ (${escapeHtmlAttr(baseSubject)}) أو اكتبي عنواناً إضافياً..." style="flex:1;min-width:220px;padding:7px 11px;border-radius:9px;border:1px solid #D4CBEB;background:#FFFFFF;font-family:inherit;font-size:13px;color:#1F1638;">
           </div>
         </div>
         <p id="studio-copy-status" role="status" style="margin:8px 0 0;font-size:13px;font-weight:700;color:#0E8A9E;display:none;"></p>
       </aside>`
    : '';

  const previewStudioScript = isPreview
    ? `<script data-studio-only="1">
         (function(){
           var saveAllBtn = document.getElementById('studio-save-all-btn');
           var sendTestBtn = document.getElementById('studio-send-test-btn');
           var sendAllBtn = document.getElementById('studio-send-all-btn');
           var reminderTestBtn = document.getElementById('studio-reminder-test-btn');
           var scheduleToggleBtn = document.getElementById('studio-schedule-toggle-btn');
           var customTitleInput = document.getElementById('studio-custom-title-input');
           var subjectPreviewEl = document.getElementById('studio-subject-preview');
           var heroTitleEl = document.getElementById('newsletter-hero-heading');
           var baseSubject = ${JSON.stringify(baseSubject)};
           var modeBtn = document.getElementById('studio-mode-btn');
           var copyStatus = document.getElementById('studio-copy-status');
           var hideEditors = false;

           function getCurrentCustomTitle(){
             return customTitleInput ? customTitleInput.value.trim() : '';
           }

           function syncSubjectPreview(){
             var extra = getCurrentCustomTitle();
             var full = extra ? (baseSubject + ' — ' + extra) : baseSubject;
             if (subjectPreviewEl) subjectPreviewEl.textContent = full;
             if (heroTitleEl) heroTitleEl.textContent = extra || baseSubject;
           }

           if (customTitleInput) {
             customTitleInput.addEventListener('input', syncSubjectPreview);
           }
           var quickTopics = [
             { label: 'مندهش', query: 'mind blown' },
             { label: 'تصفيق', query: 'applause' },
             { label: 'ممتاز', query: 'thumbs up' },
             { label: 'فكرة ذكية', query: 'lightbulb idea' },
             { label: 'احتفال', query: 'celebrate' },
             { label: 'تركيز وتصميم', query: 'typing coding' },
             { label: 'موافق بقوة', query: 'yes nod' }
           ];

           if (modeBtn) {
             modeBtn.addEventListener('click', function(){
               hideEditors = !hideEditors;
               document.querySelectorAll('[data-inline-editor]').forEach(function(el){
                 el.style.display = hideEditors ? 'none' : 'block';
               });
               modeBtn.textContent = hideEditors ? 'إظهار أزرار إضافة الـ GIFs' : 'إخفاء أزرار التعديل للمعاينة';
             });
           }

           async function persistGif(articleSlug, sectionIndex, gifUrl, gifAlt, badgeEl) {
             if (badgeEl) {
               badgeEl.textContent = 'جارٍ الحفظ...';
               badgeEl.style.color = '#6D28D9';
               badgeEl.style.display = 'inline';
             }
             try {
               var res = await fetch('/api/newsletter/save-gif', {
                 method: 'POST',
                 headers: { 'Content-Type': 'application/json' },
                 body: JSON.stringify({
                   articleSlug: articleSlug,
                   sectionIndex: sectionIndex,
                   gifUrl: gifUrl,
                   gifAlt: gifAlt
                 })
               });
               var out = await res.json().catch(function(){ return {}; });
               if (res.ok && out.ok) {
                 if (badgeEl) {
                   badgeEl.textContent = gifUrl ? 'تم الحفظ ✓' : 'تم الحذف والحفظ ✓';
                   badgeEl.style.color = '#0E8A9E';
                   badgeEl.style.display = 'inline';
                 }
                 return true;
               }
               if (badgeEl) {
                 badgeEl.textContent = out.error || 'تعذّر الحفظ — تحقّقي من الاتصال.';
                 badgeEl.style.color = '#BE185D';
                 badgeEl.style.display = 'inline';
               }
             } catch (e) {
               if (badgeEl) {
                 badgeEl.textContent = 'تعذّر الاتصال بالخادم للحفظ.';
                 badgeEl.style.color = '#BE185D';
                 badgeEl.style.display = 'inline';
               }
             }
             return false;
           }

           async function searchGifs(query, gridEl, statusEl, onSelect) {
             statusEl.textContent = 'جارٍ البحث عن GIFs مناسبة من GIPHY...';
             statusEl.style.display = 'block';
             gridEl.innerHTML = '';
             try {
               var res = await fetch('/api/newsletter/gifs?q=' + encodeURIComponent(query || '') + '&limit=12');
               var data = await res.json();
               if (!data.configured) {
                 statusEl.textContent = 'مفتاح GIPHY_API_KEY غير مضبوط بعد في Railway.';
                 return;
               }
               if (!Array.isArray(data.items) || data.items.length === 0) {
                 statusEl.textContent = 'لم يتم العثور على GIFs مطابقة — جرّبي كلمة بحث إنجليزية أخرى.';
                 return;
               }
               statusEl.textContent = 'اضغطي على أي GIF لإدراجه وحفظه تلقائياً داخل هذا القسم:';
               data.items.forEach(function(gif){
                 var btn = document.createElement('button');
                 btn.type = 'button';
                 btn.title = gif.title || 'اختر هذا الـ GIF';
                 btn.style.cssText = 'padding:0;border:2px solid #E9E2F8;border-radius:10px;overflow:hidden;background:#FFF;cursor:pointer;display:block;width:100%;aspect-ratio:4/3;';
                 var img = document.createElement('img');
                 img.src = gif.previewUrl;
                 img.alt = gif.title || 'GIF رياكشن';
                 img.loading = 'lazy';
                 img.style.cssText = 'width:100%;height:100%;object-fit:cover;display:block;';
                 btn.appendChild(img);
                 btn.addEventListener('click', function(){
                   onSelect(gif);
                 });
                 gridEl.appendChild(btn);
               });
             } catch (err) {
               statusEl.textContent = 'تعذّر الاتصال بخدمة البحث عن GIFs حالياً.';
             }
           }

           document.querySelectorAll('[data-inline-editor]').forEach(function(editor){
             var secKey = editor.getAttribute('data-inline-editor');
             var articleSlug = editor.getAttribute('data-article-slug');
             var sectionIndex = Number(editor.getAttribute('data-section-index'));
             var sectionHeading = editor.getAttribute('data-section-heading') || '';
             var openBtn = editor.querySelector('[data-open-picker]');
             var clearBtn = editor.querySelector('[data-clear-gif]');
             var badgeEl = editor.querySelector('[data-save-badge]');
             var drawer = editor.querySelector('[data-picker-drawer]');
             var chipsWrap = editor.querySelector('[data-quick-chips]');
             var searchInput = editor.querySelector('[data-search-input]');
             var searchBtn = editor.querySelector('[data-search-btn]');
             var pickerStatus = editor.querySelector('[data-picker-status]');
             var gifGrid = editor.querySelector('[data-gif-grid]');
             var gifInput = editor.querySelector('[data-gif-input]');
             var altInput = editor.querySelector('[data-alt-input]');
             var applyManualBtn = editor.querySelector('[data-apply-manual]');

             if (chipsWrap) {
               quickTopics.forEach(function(t){
                 var chip = document.createElement('button');
                 chip.type = 'button';
                 chip.textContent = t.label;
                 chip.style.cssText = 'padding:5px 10px;border-radius:999px;border:1px solid #DDD6FE;background:#F3EEFF;color:#5B21B6;font-size:12px;font-weight:700;cursor:pointer;font-family:inherit;';
                 chip.addEventListener('click', function(){
                   searchInput.value = t.query;
                   searchGifs(t.query, gifGrid, pickerStatus, selectGif);
                 });
                 chipsWrap.appendChild(chip);
               });
             }

             function paintGif(url, altText) {
               var gSlot = document.querySelector('[data-gif-slot="' + secKey + '"]');
               var valid = /^https?:\\/\\//i.test(url);
               clearBtn.style.display = valid ? 'inline-block' : 'none';
               openBtn.textContent = valid ? 'تغيير GIF المقال' : '+ إضافة GIF للمقال';
               if (gSlot) {
                 if (valid) {
                   gSlot.innerHTML = '';
                   var img = document.createElement('img');
                   img.src = url;
                   img.alt = altText || sectionHeading || 'GIF رياكشن';
                   img.style.cssText = 'max-width:420px;width:100%;height:auto;border-radius:14px;border:1px solid #E9E2F8;display:block;margin:0 auto;';
                   gSlot.appendChild(img);
                   gSlot.style.display = 'block';
                 } else {
                   gSlot.innerHTML = '';
                   gSlot.style.display = 'none';
                 }
               }
             }

             async function selectGif(gif) {
               var url = gif.emailUrl || gif.previewUrl;
               var altText = (altInput.value || '').trim() || gif.title || ('GIF لقسم ' + sectionHeading);
               gifInput.value = url;
               altInput.value = altText;
               paintGif(url, altText);
               drawer.style.display = 'none';
               await persistGif(articleSlug, sectionIndex, url, altText, badgeEl);
             }

             openBtn.addEventListener('click', function(){
               var isOpen = drawer.style.display !== 'none';
               drawer.style.display = isOpen ? 'none' : 'block';
               if (!isOpen && gifGrid.children.length === 0) {
                 searchGifs(searchInput.value.trim() || 'mind blown', gifGrid, pickerStatus, selectGif);
               }
             });

             clearBtn.addEventListener('click', async function(){
               gifInput.value = '';
               altInput.value = '';
               paintGif('', '');
               await persistGif(articleSlug, sectionIndex, '', '', badgeEl);
             });

             applyManualBtn.addEventListener('click', async function(){
               var url = gifInput.value.trim();
               var altText = altInput.value.trim() || sectionHeading;
               paintGif(url, altText);
               drawer.style.display = 'none';
               await persistGif(articleSlug, sectionIndex, url, altText, badgeEl);
             });

             searchBtn.addEventListener('click', function(){
               searchGifs(searchInput.value.trim(), gifGrid, pickerStatus, selectGif);
             });
             searchInput.addEventListener('keydown', function(e){
               if (e.key === 'Enter') {
                 e.preventDefault();
                 searchGifs(searchInput.value.trim(), gifGrid, pickerStatus, selectGif);
               }
             });
           });

           if (saveAllBtn) {
             saveAllBtn.addEventListener('click', async function(){
               saveAllBtn.disabled = true;
               var editors = Array.from(document.querySelectorAll('[data-inline-editor]'));
               var savedCount = 0;
               var okAll = true;
               for (var i = 0; i < editors.length; i += 1) {
                 var ed = editors[i];
                 var slug = ed.getAttribute('data-article-slug');
                 var idx = Number(ed.getAttribute('data-section-index'));
                 var heading = ed.getAttribute('data-section-heading') || '';
                 var gInput = ed.querySelector('[data-gif-input]');
                 var aInput = ed.querySelector('[data-alt-input]');
                 var bEl = ed.querySelector('[data-save-badge]');
                 var url = (gInput && gInput.value ? gInput.value : '').trim();
                 var alt = (aInput && aInput.value ? aInput.value : '').trim() || heading;
                 if (url && /^https?:\\/\\//i.test(url)) {
                   var ok = await persistGif(slug, idx, url, alt, bEl);
                   if (ok) savedCount += 1;
                   else okAll = false;
                 }
               }
               saveAllBtn.disabled = false;
               if (copyStatus) {
                 copyStatus.textContent = okAll
                   ? ('تم حفظ ' + savedCount + ' GIF بنجاح داخل المقالات والنشرة — ستبقى محفوظة دائماً!')
                   : 'تعذّر حفظ بعض الروابط — تأكّدي من تسجيل الدخول بحساب المدير.';
                 copyStatus.style.display = 'block';
               }
             });
           }

           if (sendTestBtn) {
             sendTestBtn.addEventListener('click', async function(){
               sendTestBtn.disabled = true;
               if (copyStatus) {
                 copyStatus.textContent = 'جارٍ إرسال نسخة تجريبية إلى بريدك الآن...';
                 copyStatus.style.color = '#6D28D9';
                 copyStatus.style.display = 'block';
               }
               try {
                 var res = await fetch('/api/owner/newsletter/send-test', {
                   method: 'POST',
                   headers: { 'Content-Type': 'application/json' },
                   body: JSON.stringify({ customTitle: getCurrentCustomTitle() })
                 });
                 var out = await res.json().catch(function(){ return {}; });
                 if (copyStatus) {
                   copyStatus.textContent = res.ok && out.ok
                     ? ('تم إرسال النسخة التجريبية بنجاح بعنوان «' + (out.subject || baseSubject) + '» عبر ' + (out.provider || 'Brevo') + ' ✓')
                     : (out.error || 'تعذّر الإرسال التجريبي.');
                   copyStatus.style.color = res.ok && out.ok ? '#0E8A9E' : '#BE185D';
                   copyStatus.style.display = 'block';
                 }
               } catch (e) {
                 if (copyStatus) {
                   copyStatus.textContent = 'تعذّر الاتصال بالخادم للإرسال التجريبي.';
                   copyStatus.style.color = '#BE185D';
                   copyStatus.style.display = 'block';
                 }
               }
               sendTestBtn.disabled = false;
             });
           }

           if (reminderTestBtn) {
             reminderTestBtn.addEventListener('click', async function(){
               reminderTestBtn.disabled = true;
               if (copyStatus) {
                 copyStatus.textContent = 'جارٍ إرسال رسالة تذكير إضافة الـ GIFs إلى بريدك الآن...';
                 copyStatus.style.color = '#6D28D9';
                 copyStatus.style.display = 'block';
               }
               try {
                 var res = await fetch('/api/owner/newsletter/send-reminder-test', {
                   method: 'POST',
                   headers: { 'Content-Type': 'application/json' },
                   body: '{}'
                 });
                 var out = await res.json().catch(function(){ return {}; });
                 if (copyStatus) {
                   copyStatus.textContent = res.ok && out.ok
                     ? ('تم إرسال تذكير الـ GIFs التجريبي إلى بريدك بنجاح ✓')
                     : (out.error || 'تعذّر إرسال التذكير التجريبي.');
                   copyStatus.style.color = res.ok && out.ok ? '#0E8A9E' : '#BE185D';
                   copyStatus.style.display = 'block';
                 }
               } catch (e) {
                 if (copyStatus) {
                   copyStatus.textContent = 'تعذّر الاتصال بالخادم لإرسال التذكير.';
                   copyStatus.style.color = '#BE185D';
                   copyStatus.style.display = 'block';
                 }
               }
               reminderTestBtn.disabled = false;
             });
           }

           if (scheduleToggleBtn) {
             scheduleToggleBtn.addEventListener('click', async function(){
               var currentlyEnabled = scheduleToggleBtn.getAttribute('data-enabled') === '1';
               var nextEnabled = !currentlyEnabled;
               scheduleToggleBtn.disabled = true;
               try {
                 var res = await fetch('/api/owner/newsletter/schedule-toggle', {
                   method: 'POST',
                   headers: { 'Content-Type': 'application/json' },
                   body: JSON.stringify({ enabled: nextEnabled })
                 });
                 var out = await res.json().catch(function(){ return {}; });
                 if (res.ok && out.ok) {
                   window.location.reload();
                   return;
                 }
                 if (copyStatus) {
                   copyStatus.textContent = out.error || 'تعذّر تحديث حالة الجدول التلقائي.';
                   copyStatus.style.color = '#BE185D';
                   copyStatus.style.display = 'block';
                 }
               } catch (e) {
                 if (copyStatus) {
                   copyStatus.textContent = 'تعذّر الاتصال بالخادم لتحديث الجدول.';
                   copyStatus.style.color = '#BE185D';
                   copyStatus.style.display = 'block';
                 }
               }
               scheduleToggleBtn.disabled = false;
             });
           }

           if (sendAllBtn) {
             sendAllBtn.addEventListener('click', async function(){
               var statusRes = await fetch('/api/newsletter/status').then(function(r){ return r.json(); }).catch(function(){ return { subscribersCount: 0 }; });
               var count = Number(statusRes.subscribersCount || 0);
               if (count <= 0) {
                 if (copyStatus) {
                   copyStatus.textContent = 'لا يوجد مشتركون مفعّلون حالياً لإرسال النشرة إليهم.';
                   copyStatus.style.color = '#BE185D';
                   copyStatus.style.display = 'block';
                 }
                 return;
               }
               var extra = getCurrentCustomTitle();
               var finalSub = extra ? (baseSubject + ' — ' + extra) : baseSubject;
               var dailyLim = ${JSON.stringify(NEWSLETTER_DAILY_LIMIT)};
               var batchNote = (dailyLim > 0 && count > dailyLim)
                 ? ('\\n\\nملاحظة: الحد اليومي لمزوّد البريد هو ' + dailyLim + ' رسالة/يوم؛ سيتم إرسال الدفعة الأولى اليوم وسيُكمل الخادم إرسال البقية تلقائياً بمعدل ' + dailyLim + ' مشترك يومياً حتى يكتمل الجميع.')
                 : '';
               var okConfirm = window.confirm('هل أنتِ متأكدة من اعتماد وإرسال «' + finalSub + '» الآن إلى ' + count + ' مشترك مفعّل؟' + batchNote);
               if (!okConfirm) return;
               sendAllBtn.disabled = true;
               if (copyStatus) {
                 copyStatus.textContent = 'جارٍ إرسال النشرة مباشرة من الخادم...';
                 copyStatus.style.color = '#6D28D9';
                 copyStatus.style.display = 'block';
               }
               try {
                 var res = await fetch('/api/owner/newsletter/send-all', {
                   method: 'POST',
                   headers: { 'Content-Type': 'application/json' },
                   body: JSON.stringify({ confirm: true, customTitle: extra })
                 });
                 var out = await res.json().catch(function(){ return {}; });
                 if (res.ok && out.ok && out.nextIssueNumber) {
                   baseSubject = 'نشرة أخبار الوصولية الرقمية # ' + out.nextIssueNumber;
                   if (customTitleInput) customTitleInput.value = '';
                   syncSubjectPreview();
                 }
                 if (copyStatus) {
                   if (res.ok && out.ok) {
                     if (out.remainingPending > 0) {
                       copyStatus.textContent =
                         'تم اعتماد «' + (out.subject || finalSub) + '» وإرسال الدفعة الأولى (' + out.sentCount + ' من أصل ' + out.totalSubscribers + ' مشترك) ✓ — سيكمل الخادم تلقائياً إرسال الـ ' + out.remainingPending + ' المتبقين بمعدل ' + (out.dailyLimit || 300) + ' مشترك يومياً حتى يكتمل الجميع.';
                     } else {
                       copyStatus.textContent =
                         'تم إرسال «' + (out.subject || finalSub) + '» بنجاح إلى جميع المشتركين (' + out.sentCount + ' من أصل ' + out.totalSubscribers + ') ✓ (العدد القادم سيحمل رقم # ' + (out.nextIssueNumber || '') + ')';
                     }
                   } else {
                     copyStatus.textContent = out.error || 'تعذّر إرسال النشرة.';
                   }
                   copyStatus.style.color = res.ok && out.ok ? '#0E8A9E' : '#BE185D';
                   copyStatus.style.display = 'block';
                 }
               } catch (e) {
                 if (copyStatus) {
                   copyStatus.textContent = 'تعذّر الاتصال بالخادم لإرسال النشرة.';
                   copyStatus.style.color = '#BE185D';
                   copyStatus.style.display = 'block';
                 }
               }
               sendAllBtn.disabled = false;
             });
           }
         })();
       </script>`
    : '';

  const safeUnsub = unsubscribeUrl || `${baseOrigin}/#profile`;
  const issueKey = `issue-${safeIssueNum}`;
  const rateBaseUrl = `${baseOrigin}/api/newsletter/rate?issue=${encodeURIComponent(issueKey)}&rating=`;
  const saudiBannerUrl = `${baseOrigin}/assets/saudi-banner.png`;

  const previewFaviconTags = isPreview
    ? `\n  <link rel="icon" type="image/svg+xml" href="/assets/favicon.svg?v=1">\n  <link rel="icon" type="image/png" href="/assets/favicon.png?v=1">\n  <link rel="apple-touch-icon" href="/assets/favicon.png?v=1">`
    : '';

  return `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtmlAttr(fullSubject)}</title>${previewFaviconTags}
</head>
<body style="margin:0;padding:24px 12px;background-color:#FAF8FF;font-family:'IBM Plex Sans Arabic','Segoe UI',Tahoma,Arial,sans-serif;color:#1F1638;direction:rtl;text-align:right;">
  ${previewStudio}
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:640px;margin:0 auto;">
    <!-- الترويسة -->
    <tr>
      <td style="background:linear-gradient(135deg,#6D28D9 0%,#9333EA 55%,#0E8A9E 100%);background-color:#6D28D9;border-radius:20px;padding:28px 26px;text-align:right;direction:rtl;">
        <div style="margin:0 0 10px;">
          <span style="display:inline-block;padding:4px 12px;border-radius:999px;background-color:rgba(255,255,255,0.2);color:#FFFFFF;font-size:12px;font-weight:700;">
            ${escapeHtmlAttr(baseSubject)} • ${escapeHtmlAttr(issueDate)}
          </span>
        </div>
        <h1 id="newsletter-hero-heading" style="margin:0 0 8px;font-size:24px;line-height:1.38;color:#FFFFFF;font-weight:700;">
          ${escapeHtmlAttr(cleanCustomTitle || baseSubject)}
        </h1>
        <p style="margin:0;font-size:15px;line-height:1.7;color:#F5F0FF;">
          أهلاً ${firstName}! جمعنا لك أهم أخبار الوصولية الرقمية بلغة بسيطة وسريعة لتقرأها مباشرة هنا — ولمن يحب التوسّع أكثر، أضفنا رابط المصدر الرسمي أسفل كل موضوع.
        </p>
      </td>
    </tr>

    <tr><td style="height:16px;"></td></tr>

    <!-- شعار السيفين والنخلة ودعاء الأمن والأمان بخط الرقعة (صورة عالية الدقة لضمان ثبات الخط في جميع برامج البريد) -->
    <tr>
      <td align="center" style="background-color:#FFFFFF;border:1px solid #C6E7D4;border-radius:16px;padding:10px 14px;text-align:center;">
        <img src="${escapeHtmlAttr(saudiBannerUrl)}" alt="شعار السيفين والنخلة — رب اجعل هذا البلد آمنا" width="540" style="display:block;max-width:100%;width:540px;height:auto;margin:0 auto;border:0;">
      </td>
    </tr>

    <tr><td style="height:18px;"></td></tr>

    <!-- بطاقات الخلاصات الوافية -->
    <tr>
      <td>
        ${cardsHtml}
      </td>
    </tr>

    <!-- تقييم عدد اليوم (3 خيارات) -->
    <tr>
      <td style="background-color:#FFFFFF;border:1.5px solid #DDD6FE;border-radius:18px;padding:22px 24px;text-align:center;direction:rtl;">
        <h2 style="margin:0 0 6px;font-size:18px;font-weight:700;color:#1F1638;">
          كيف كان عدد اليوم؟
        </h2>
        <p style="margin:0 0 16px;font-size:14px;line-height:1.65;color:#52476B;">
          رأيك يساعدنا نجعل العدد القادم أفضل — اختر تقييمك بضغطة واحدة:
        </p>
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
          <tr>
            <td align="center" style="padding:0;">
              <a href="${escapeHtmlAttr(`${rateBaseUrl}great`)}" target="_blank" rel="noopener noreferrer" style="display:inline-block;margin:4px 5px;padding:12px 20px;border-radius:12px;background-color:#E6F7FA;border:1.5px solid #0E8A9E;color:#0B5563;font-size:14px;font-weight:700;text-decoration:none;">
                ممتاز ومفيد جداً
              </a>
              <a href="${escapeHtmlAttr(`${rateBaseUrl}good`)}" target="_blank" rel="noopener noreferrer" style="display:inline-block;margin:4px 5px;padding:12px 20px;border-radius:12px;background-color:#F3EEFF;border:1.5px solid #6D28D9;color:#4C1D95;font-size:14px;font-weight:700;text-decoration:none;">
                لا بأس
              </a>
              <a href="${escapeHtmlAttr(`${rateBaseUrl}needs_improvement`)}" target="_blank" rel="noopener noreferrer" style="display:inline-block;margin:4px 5px;padding:12px 20px;border-radius:12px;background-color:#FFF4EB;border:1.5px solid #EA580C;color:#9A3412;font-size:14px;font-weight:700;text-decoration:none;">
                يحتاج تحسيناً
              </a>
            </td>
          </tr>
        </table>
      </td>
    </tr>

    <tr><td style="height:20px;"></td></tr>

    <!-- دعوة لتجربة التحديات -->
    <tr>
      <td style="background-color:#FFF4EB;border:1px solid #FDBA74;border-radius:16px;padding:20px 24px;text-align:right;direction:rtl;">
        <h2 style="margin:0 0 8px;font-size:17px;color:#1F1638;"><span aria-hidden="true">🏆</span> خلصت كل التحديات ؟</h2>
        <p style="margin:0 0 14px;font-size:14px;line-height:1.7;color:#3A3154;">
          جميع محاور لعبة «تحدّي الوصولية» الـ 18 جاهزة الآن (126 تحدّياً بصرياً، من بينها محاور الذكاء الاصطناعي، الوضع الداكن، الوصولية المعرفية، التجارة الإلكترونية، البيانات، والجوال) — جرّبها واختبر ملاحظتك في التصميم السهل للجميع.
        </p>
        <a href="${baseOrigin}/#challenges" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:11px 20px;background-color:#0E8A9E;color:#FFFFFF;font-size:14px;font-weight:700;text-decoration:none;border-radius:10px;">
          ابدأ التحدّيات الآن ←
        </a>
      </td>
    </tr>

    <tr><td style="height:20px;"></td></tr>

    <!-- التذييل وحقوق الخصوصية وإلغاء الاشتراك -->
    <tr>
      <td style="padding:16px 12px;text-align:center;font-size:13px;line-height:1.8;color:#5B5273;direction:rtl;">
        <p style="margin:0 0 6px;">
          تصلك هذه الرسالة لأنك اشتركت في النشرة عبر حسابك في
          <a href="${baseOrigin}/" style="color:#6D28D9;font-weight:700;text-decoration:none;">تحدّي الوصولية</a>.
        </p>
        <p style="margin:0;">
          لا تريد استلام النشرة بعد الآن؟
          <a href="${escapeHtmlAttr(safeUnsub)}" style="color:#BE185D;font-weight:700;text-decoration:underline;">
            إلغاء الاشتراك بضغطة واحدة
          </a>
          &nbsp;•&nbsp;
          <a href="${baseOrigin}/#profile" style="color:#0E8A9E;text-decoration:underline;">
            تعديل إعداداتك
          </a>
        </p>
      </td>
    </tr>
  </table>
  ${previewStudioScript}
</body>
</html>`;
}

async function sendEmailViaProvider({ to, toName, subject, html, unsubscribeUrl }) {
  if (!hasEmailProvider || !to) return false;

  if (BREVO_API_KEY) {
    const res = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'api-key': BREVO_API_KEY,
      },
      body: JSON.stringify({
        sender: { name: NEWSLETTER_FROM_NAME, email: NEWSLETTER_FROM_EMAIL },
        to: [{ email: to, name: toName || to }],
        subject,
        htmlContent: html,
        headers: unsubscribeUrl ? { 'List-Unsubscribe': `<${unsubscribeUrl}>` } : undefined,
      }),
    });
    if (!res.ok) {
      throw new Error(`Brevo HTTP ${res.status}: ${await res.text()}`);
    }
    return true;
  }

  if (RESEND_API_KEY) {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${RESEND_API_KEY}`,
      },
      body: JSON.stringify({
        from: `${NEWSLETTER_FROM_NAME} <${NEWSLETTER_FROM_EMAIL}>`,
        to: [to],
        subject,
        html,
        headers: unsubscribeUrl ? { 'List-Unsubscribe': `<${unsubscribeUrl}>` } : undefined,
      }),
    });
    if (!res.ok) {
      throw new Error(`Resend HTTP ${res.status}: ${await res.text()}`);
    }
    return true;
  }

  return false;
}

function getTodayUtcKey() {
  return new Date().toISOString().slice(0, 10);
}

function getEmailsSentToday() {
  try {
    const row = db
      .prepare('SELECT COUNT(*) AS count FROM newsletter_daily_log WHERE sent_day = ?')
      .get(getTodayUtcKey());
    return Number(row?.count || 0);
  } catch {
    return 0;
  }
}

function getRemainingDailyQuota() {
  if (NEWSLETTER_DAILY_LIMIT <= 0) return Number.POSITIVE_INFINITY;
  return Math.max(0, NEWSLETTER_DAILY_LIMIT - getEmailsSentToday());
}

function recordDailyEmailSend(kind = 'broadcast') {
  try {
    db.prepare('INSERT INTO newsletter_daily_log (sent_day, kind) VALUES (?, ?)').run(
      getTodayUtcKey(),
      kind
    );
  } catch {
    /* تجاهل */
  }
}

function isProviderQuotaError(errMsg = '') {
  const m = String(errMsg || '').toLowerCase();
  return (
    m.includes('http 429') ||
    m.includes('too many requests') ||
    m.includes('not_enough_credits') ||
    m.includes('daily limit') ||
    m.includes('quota')
  );
}

function getNewsletterQueueSummary() {
  const sentToday = getEmailsSentToday();
  const remainingToday =
    NEWSLETTER_DAILY_LIMIT > 0 ? Math.max(0, NEWSLETTER_DAILY_LIMIT - sentToday) : null;

  let activeCampaign = null;
  let recentIssues = [];
  try {
    const activeRow = db
      .prepare(
        `SELECT issue_number, subject, custom_title, recipients_count, total_recipients, status, sent_at
         FROM newsletter_issues
         WHERE status = 'sending'
         ORDER BY issue_number ASC
         LIMIT 1`
      )
      .get();

    if (activeRow) {
      const counts = db
        .prepare(
          `SELECT
             SUM(CASE WHEN status = 'sent' THEN 1 ELSE 0 END) AS sent_c,
             SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) AS pending_c,
             SUM(CASE WHEN status = 'failed' THEN 1 ELSE 0 END) AS failed_c,
             COUNT(*) AS total_c
           FROM newsletter_send_queue
           WHERE issue_number = ?`
        )
        .get(activeRow.issue_number);

      const pendingCount = Number(counts?.pending_c || 0);
      const sentCount = Number(counts?.sent_c || activeRow.recipients_count || 0);
      const totalRecipients = Number(counts?.total_c || activeRow.total_recipients || sentCount);
      const failedCount = Number(counts?.failed_c || 0);
      const estimatedDaysLeft =
        NEWSLETTER_DAILY_LIMIT > 0 && pendingCount > 0
          ? Math.ceil(pendingCount / NEWSLETTER_DAILY_LIMIT)
          : 0;

      activeCampaign = {
        issueNumber: Number(activeRow.issue_number),
        subject: activeRow.subject,
        totalRecipients,
        sentCount,
        pendingCount,
        failedCount,
        startedAt: activeRow.sent_at,
        estimatedDaysLeft,
      };
    }

    recentIssues = db
      .prepare(
        `SELECT issue_number, subject, recipients_count, total_recipients, status, sent_at, completed_at
         FROM newsletter_issues
         ORDER BY issue_number DESC
         LIMIT 6`
      )
      .all()
      .map((r) => ({
        issueNumber: Number(r.issue_number),
        subject: r.subject,
        sentCount: Number(r.recipients_count || 0),
        totalRecipients: Number(r.total_recipients || r.recipients_count || 0),
        status: r.status || 'completed',
        sentAt: r.sent_at,
        completedAt: r.completed_at || '',
      }));
  } catch {
    /* تجاهل */
  }

  return {
    dailyLimit: NEWSLETTER_DAILY_LIMIT,
    sentToday,
    remainingToday,
    activeCampaign,
    recentIssues,
    schedule: getNewsletterScheduleStatus(),
  };
}

let isProcessingNewsletterQueue = false;

/* معالج الدفعات اليومية (300 مشترك/يوم): يُكمل فقط الأعداد المعتمدة سابقاً حتى تصل للجميع دون تكرار */
async function processNewsletterSendQueue() {
  if (!hasEmailProvider || isProcessingNewsletterQueue) {
    return { skipped: true, sentCount: 0, failedCount: 0, remainingPending: 0, quotaReached: false };
  }

  isProcessingNewsletterQueue = true;
  let sentCount = 0;
  let failedCount = 0;
  let quotaReached = false;
  let activeIssueNumber = null;

  try {
    const activeIssue = db
      .prepare(
        `SELECT issue_number, subject, custom_title, articles_json, base_origin
         FROM newsletter_issues
         WHERE status = 'sending'
         ORDER BY issue_number ASC
         LIMIT 1`
      )
      .get();

    if (!activeIssue) {
      return { skipped: false, sentCount: 0, failedCount: 0, remainingPending: 0, quotaReached: false };
    }

    activeIssueNumber = Number(activeIssue.issue_number);
    const remainingQuota = getRemainingDailyQuota();
    if (remainingQuota <= 0) {
      const pendingRow = db
        .prepare(
          "SELECT COUNT(*) AS c FROM newsletter_send_queue WHERE issue_number = ? AND status = 'pending'"
        )
        .get(activeIssueNumber);
      return {
        skipped: false,
        issueNumber: activeIssueNumber,
        sentCount: 0,
        failedCount: 0,
        remainingPending: Number(pendingRow?.c || 0),
        quotaReached: true,
      };
    }

    const batchLimit = Number.isFinite(remainingQuota) ? remainingQuota : 10000;
    const pendingRows = db
      .prepare(
        `SELECT q.id AS queue_id, q.user_id, u.name, u.email, u.newsletter_token, u.newsletter_opt_in
         FROM newsletter_send_queue q
         LEFT JOIN users u ON u.id = q.user_id
         WHERE q.issue_number = ? AND q.status = 'pending'
         ORDER BY q.id ASC
         LIMIT ?`
      )
      .all(activeIssueNumber, batchLimit);

    let snapshotArticles = [];
    try {
      const parsed = JSON.parse(activeIssue.articles_json || '[]');
      if (Array.isArray(parsed) && parsed.length > 0) snapshotArticles = parsed;
    } catch {
      snapshotArticles = [];
    }
    if (snapshotArticles.length === 0) {
      snapshotArticles = getDigestArticlesForIssue(loadBlogArticles());
    }

    const savedGifs = loadSavedSectionGifs();
    const baseOrigin = activeIssue.base_origin || 'https://accessibility-game.up.railway.app';

    for (const row of pendingRows) {
      if (getRemainingDailyQuota() <= 0) {
        quotaReached = true;
        break;
      }

      if (!row.email || Number(row.newsletter_opt_in) !== 1) {
        db.prepare(
          "UPDATE newsletter_send_queue SET status = 'skipped', sent_at = datetime('now') WHERE id = ?"
        ).run(row.queue_id);
        continue;
      }

      const token = row.newsletter_token || getOrCreateNewsletterToken(row.user_id);
      const unsubscribeUrl = `${baseOrigin}/api/newsletter/unsubscribe?token=${encodeURIComponent(token)}`;
      const html = buildNewsletterDigestHtml({
        recipientName: row.name,
        articles: snapshotArticles,
        baseOrigin,
        unsubscribeUrl,
        isPreview: false,
        savedGifs,
        issueNumber: activeIssueNumber,
        customTitle: activeIssue.custom_title || '',
      });

      try {
        await sendEmailViaProvider({
          to: row.email,
          toName: row.name,
          subject: activeIssue.subject,
          html,
          unsubscribeUrl,
        });
        db.prepare(
          "UPDATE newsletter_send_queue SET status = 'sent', sent_at = datetime('now') WHERE id = ?"
        ).run(row.queue_id);
        recordDailyEmailSend('broadcast');
        db.prepare(
          'UPDATE newsletter_issues SET recipients_count = recipients_count + 1 WHERE issue_number = ?'
        ).run(activeIssueNumber);
        sentCount += 1;
      } catch (err) {
        const errMsg = String(err?.message || 'خطأ غير معروف');
        if (isProviderQuotaError(errMsg)) {
          quotaReached = true;
          console.warn(`بلغ مزوّد البريد الحد اليومي أثناء العدد #${activeIssueNumber} — سيُستكمل تلقائياً غداً.`);
          break;
        }
        failedCount += 1;
        db.prepare(
          "UPDATE newsletter_send_queue SET status = 'failed', error_message = ?, sent_at = datetime('now') WHERE id = ?"
        ).run(errMsg.slice(0, 300), row.queue_id);
        console.error(`فشل إرسال العدد #${activeIssueNumber} للمشترك #${row.user_id}:`, errMsg);
      }
    }

    const leftRow = db
      .prepare(
        "SELECT COUNT(*) AS c FROM newsletter_send_queue WHERE issue_number = ? AND status = 'pending'"
      )
      .get(activeIssueNumber);
    const remainingPending = Number(leftRow?.c || 0);

    if (remainingPending === 0) {
      db.prepare(
        "UPDATE newsletter_issues SET status = 'completed', completed_at = datetime('now') WHERE issue_number = ?"
      ).run(activeIssueNumber);
      console.log(`اكتمل إرسال العدد #${activeIssueNumber} لجميع المشتركين بنجاح.`);
    } else if (sentCount > 0) {
      console.log(
        `أُرسلت دفعة اليوم للعدد #${activeIssueNumber} (${sentCount} مشترك) — متبقي ${remainingPending} مشترك للدفعات اليومية القادمة.`
      );
    }

    return {
      skipped: false,
      issueNumber: activeIssueNumber,
      sentCount,
      failedCount,
      remainingPending,
      quotaReached: quotaReached || (remainingPending > 0 && getRemainingDailyQuota() <= 0),
    };
  } catch (err) {
    console.error('خطأ في معالجة دفعات النشرة اليومية:', err.message);
    return {
      skipped: false,
      issueNumber: activeIssueNumber,
      sentCount,
      failedCount,
      remainingPending: 0,
      quotaReached,
      error: err.message,
    };
  } finally {
    isProcessingNewsletterQueue = false;
  }
}

/* ==========================================================================
   الجدول الأسبوعي التلقائي للنشرة البريدية (توقيت السعودية UTC+3):
   - الأحد 9:30 صباحاً: إرسال تذكير إضافة الـ GIFs على إيميل صاحبة الموقع بعد نزول المقالات الجديدة مباشرة
   - الخميس 9:00 صباحاً: اعتماد وإرسال العدد تلقائياً بالـ GIFs المحفوظة ما لم يُرسل يدوياً أو يُوقف مؤقتاً
   ========================================================================== */
function getNewsletterSetting(key, fallback = '') {
  try {
    const row = db.prepare('SELECT value FROM newsletter_settings WHERE key = ?').get(String(key));
    return row ? String(row.value) : fallback;
  } catch {
    return fallback;
  }
}

function setNewsletterSetting(key, value) {
  db.prepare(
    `INSERT INTO newsletter_settings (key, value, updated_at)
     VALUES (?, ?, datetime('now'))
     ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = datetime('now')`
  ).run(String(key), String(value));
}

function isAutoNewsletterEnabled() {
  return getNewsletterSetting('auto_send_enabled', '1') !== '0';
}

function getRiyadhNowParts(now = new Date()) {
  const riyadhMs = now.getTime() + 3 * 60 * 60 * 1000;
  const d = new Date(riyadhMs);
  const year = d.getUTCFullYear();
  const month = d.getUTCMonth() + 1;
  const day = d.getUTCDate();
  const dow = d.getUTCDay(); /* 0=الأحد .. 3=الأربعاء, 4=الخميس .. 6=السبت */
  const hour = d.getUTCHours();
  const minute = d.getUTCMinutes();
  const wedDate = new Date(Date.UTC(year, month - 1, day + (3 - dow)));
  const thuDate = new Date(Date.UTC(year, month - 1, day + (4 - dow)));
  return {
    year,
    month,
    day,
    dow,
    hour,
    minute,
    weekKey: wedDate.toISOString().slice(0, 10),
    sendDateKey: thuDate.toISOString().slice(0, 10),
  };
}

function hasScheduleEvent(weekKey, eventType) {
  try {
    const row = db
      .prepare('SELECT id FROM newsletter_schedule_events WHERE week_key = ? AND event_type = ?')
      .get(weekKey, eventType);
    return Boolean(row);
  } catch {
    return false;
  }
}

function recordScheduleEvent(weekKey, eventType, status = 'sent', details = '') {
  try {
    db.prepare(
      `INSERT OR IGNORE INTO newsletter_schedule_events (week_key, event_type, status, details)
       VALUES (?, ?, ?, ?)`
    ).run(weekKey, eventType, status, String(details || '').slice(0, 500));
  } catch {
    /* تجاهل */
  }
}

function countUnsentBlogArticles() {
  try {
    const all = loadBlogArticles();
    const sentSlugs = new Set(
      db.prepare('SELECT slug FROM newsletter_dispatches').all().map((r) => String(r.slug || ''))
    );
    return all.filter((a) => a && a.slug && !sentSlugs.has(a.slug)).length;
  } catch {
    return 0;
  }
}

function getNewsletterScheduleStatus() {
  const riyadh = getRiyadhNowParts();
  let lastReminder = null;
  let lastAutoSend = null;
  try {
    lastReminder =
      db
        .prepare(
          `SELECT week_key, created_at, details
           FROM newsletter_schedule_events
           WHERE event_type = 'gif_reminder'
           ORDER BY id DESC LIMIT 1`
        )
        .get() || null;
    lastAutoSend =
      db
        .prepare(
          `SELECT week_key, created_at, details
           FROM newsletter_schedule_events
           WHERE event_type IN ('auto_send', 'manual_send')
           ORDER BY id DESC LIMIT 1`
        )
        .get() || null;
  } catch {
    /* تجاهل */
  }
  return {
    autoSendEnabled: isAutoNewsletterEnabled(),
    reminderDayAr: 'الأحد 9:30 صباحاً (بعد نزول المقالات الجديدة بتوقيت السعودية)',
    sendDayAr: 'الخميس 9:00 صباحاً (بتوقيت السعودية)',
    currentWeekKey: riyadh.weekKey,
    unsentArticlesCount: countUnsentBlogArticles(),
    reminderSentThisWeek: hasScheduleEvent(riyadh.weekKey, 'gif_reminder'),
    sentThisWeek:
      hasScheduleEvent(riyadh.weekKey, 'auto_send') ||
      hasScheduleEvent(riyadh.weekKey, 'manual_send'),
    lastReminderAt: lastReminder?.created_at || '',
    lastAutoSendAt: lastAutoSend?.created_at || '',
  };
}

function getPrimaryOwnerRecipient() {
  const ownerEmail = Array.from(OWNER_EMAILS)[0] || '';
  if (!ownerEmail) return null;
  try {
    const row = db
      .prepare('SELECT name, email FROM users WHERE lower(email) = lower(?) LIMIT 1')
      .get(ownerEmail);
    if (row && row.email) {
      return { email: row.email, name: row.name || 'ميمونة الدغيثر' };
    }
  } catch {
    /* تجاهل */
  }
  return { email: ownerEmail, name: 'ميمونة الدغيثر' };
}

function buildGifReminderEmailHtml({
  ownerName = 'ميمونة',
  issueNumber = 1,
  articles = [],
  savedGifs = {},
  subscribersCount = 0,
  autoSendEnabled = true,
  baseOrigin = 'https://accessibility-game.up.railway.app',
  isTest = false,
}) {
  const subjectTitle = composeNewsletterSubject(issueNumber, '');
  const previewUrl = `${baseOrigin}/api/newsletter/preview`;
  const blogUrl = `${baseOrigin}/#blog`;
  const ownerUrl = `${baseOrigin}/owner`;

  const articlesRowsHtml = articles
    .map((art, idx) => {
      const slug = art.slug || '';
      const hasSavedGif =
        Object.keys(savedGifs).some(
          (k) => k.startsWith(`${slug}::`) && savedGifs[k] && /^https?:\/\//i.test(savedGifs[k].gifUrl || '')
        ) ||
        (Array.isArray(art.sections) &&
          art.sections.some((s) => s && /^https?:\/\//i.test(s.gifUrl || '')));
      const badgeBg = hasSavedGif ? '#E6F7FA' : '#FFF4EB';
      const badgeBorder = hasSavedGif ? '#99E2EE' : '#FDBA74';
      const badgeColor = hasSavedGif ? '#0B5563' : '#9A3412';
      const badgeText = hasSavedGif ? 'GIF مضاف ✓' : 'بدون GIF بعد — بانتظار الإضافة';
      const articleDirectUrl = `${baseOrigin}/#blog/${encodeURIComponent(slug)}`;

      return `
        <tr>
          <td style="padding:12px 14px;border-bottom:1px solid #EFEAF8;text-align:right;direction:rtl;">
            <div style="font-size:14.5px;font-weight:700;color:#1F1638;line-height:1.55;margin-bottom:5px;">
              ${idx + 1}. ${escapeHtmlAttr(art.title || '')}
            </div>
            <div style="font-size:12.5px;line-height:1.6;">
              <span style="display:inline-block;padding:3px 10px;border-radius:999px;background-color:${badgeBg};border:1px solid ${badgeBorder};color:${badgeColor};font-weight:700;">
                ${badgeText}
              </span>
              &nbsp;
              <a href="${articleDirectUrl}" target="_blank" rel="noopener noreferrer" style="color:#6D28D9;font-weight:700;text-decoration:underline;">
                فتح المقال لإضافة GIFs ←
              </a>
            </div>
          </td>
        </tr>`;
    })
    .join('');

  const autoNoteHtml = autoSendEnabled
    ? `<p style="margin:0;font-size:13.5px;line-height:1.75;color:#7C2D12;">
         <strong>تذكير بالموعد التلقائي:</strong> لديكِ متّسع من الوقت طوال الأسبوع لإضافة الـ GIFs، وسيبدأ الخادم إرسال هذا العدد تلقائياً إلى <strong>${subscribersCount} مشترك مفعّل</strong> يوم <strong>الخميس الساعة 9:00 صباحاً بتوقيت السعودية</strong> بالـ GIFs التي تحفظينها. يمكنكِ أيضاً الإرسال مبكراً يدوياً أو إيقاف الإرسال التلقائي مؤقتاً من صفحة المعاينة أو لوحة المدير.
       </p>`
    : `<p style="margin:0;font-size:13.5px;line-height:1.75;color:#7C2D12;">
         <strong>ملاحظة:</strong> الإرسال التلقائي متوقف مؤقتاً حالياً؛ يمكنكِ إضافة الـ GIFs ثم الإرسال يدوياً أو إعادة تفعيل الإرسال التلقائي من صفحة المعاينة.
       </p>`;

  const testRibbon = isTest
    ? `<div style="margin:0 0 14px;padding:8px 12px;border-radius:10px;background-color:#F3EEFF;border:1px solid #D8B4FE;color:#5B21B6;font-size:12.5px;font-weight:700;">
         هذه نسخة تجريبية من رسالة التذكير الأسبوعية (التي تصلكِ تلقائياً كل أحد الساعة 9:30 صباحاً بتوقيت السعودية بعد نزول المقالات الجديدة).
       </div>`
    : '';

  return `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>تذكير إضافة الـ GIFs — ${escapeHtmlAttr(subjectTitle)}</title>
</head>
<body style="margin:0;padding:0;background-color:#FAF8FF;font-family:'IBM Plex Sans Arabic',Tahoma,Arial,sans-serif;color:#1F1638;direction:rtl;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#FAF8FF;padding:24px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:620px;background-color:#FFFFFF;border:1px solid #E5DDF5;border-radius:18px;overflow:hidden;">
          <tr>
            <td style="background:linear-gradient(135deg,#6D28D9 0%,#5B21B6 100%);background-color:#6D28D9;padding:24px 26px;text-align:right;direction:rtl;">
              <div style="display:inline-block;padding:4px 11px;border-radius:999px;background-color:#FFF4EB;color:#9A3412;font-size:12px;font-weight:700;margin-bottom:10px;">
                ✨ نزلت مقالات الأسبوع الجديدة — وقت إضافة الـ GIFs
              </div>
              <h1 style="margin:0 0 6px;font-size:21px;line-height:1.4;color:#FFFFFF;font-weight:700;">
                مقالات الأسبوع جاهزة على الموقع!
              </h1>
              <p style="margin:0;font-size:14px;line-height:1.65;color:#EDE9FE;">
                أهلاً ${escapeHtmlAttr(ownerName)} — العدد القادم هو <strong>${escapeHtmlAttr(subjectTitle)}</strong>
              </p>
            </td>
          </tr>
          <tr>
            <td style="padding:22px 24px;text-align:right;direction:rtl;">
              ${testRibbon}
              <p style="margin:0 0 14px;font-size:14.5px;line-height:1.75;color:#3A3154;">
                نزلت المقالات الجديدة على الموقع وأصبحت جاهزة لنشرة يوم الخميس (${articles.length} مقالات). يمكنكِ الآن اختيار <strong>GIFs</strong> خفيفة ومعبّرة لكل قسم مباشرة من استوديو المعاينة أو من داخل صفحة المقالات، وستُحفظ تلقائياً في الموقع والنشرة معاً:
              </p>

              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="border:1px solid #E9E2F8;border-radius:12px;background-color:#FCF9FF;margin-bottom:18px;">
                ${articlesRowsHtml}
              </table>

              <div style="margin:0 0 18px;text-align:right;">
                <a href="${previewUrl}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:12px 20px;background-color:#6D28D9;color:#FFFFFF;font-size:14px;font-weight:700;text-decoration:none;border-radius:11px;margin-left:8px;margin-bottom:8px;">
                  فتح استوديو المعاينة وإضافة الـ GIFs ←
                </a>
                <a href="${blogUrl}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:11px 16px;background-color:#E6F7FA;border:1px solid #99E2EE;color:#0B5563;font-size:13.5px;font-weight:700;text-decoration:none;border-radius:11px;margin-bottom:8px;">
                  تصفّح المقالات في الموقع
                </a>
              </div>

              <div style="padding:14px 16px;border-radius:12px;background-color:#FFF4EB;border:1px solid #FDBA74;">
                ${autoNoteHtml}
              </div>

              <p style="margin:16px 0 0;font-size:12.5px;color:#62587D;line-height:1.7;">
                إدارة الجدول والإعدادات في أي وقت من <a href="${ownerUrl}" target="_blank" rel="noopener noreferrer" style="color:#6D28D9;font-weight:700;">لوحة المدير</a>.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

async function sendOwnerGifReminderEmail({
  recipientOverride = null,
  baseOrigin = 'https://accessibility-game.up.railway.app',
  isTest = false,
} = {}) {
  if (!hasEmailProvider) {
    throw new Error('مزوّد الإرسال (Brevo) غير مربوط حالياً.');
  }
  const owner = recipientOverride || getPrimaryOwnerRecipient();
  if (!owner || !owner.email) {
    throw new Error('لم يتم العثور على بريد صاحبة الموقع.');
  }
  if (getRemainingDailyQuota() <= 0) {
    throw new Error(`استُنفدت حصة الإرسال اليومية (${NEWSLETTER_DAILY_LIMIT} رسالة/يوم).`);
  }

  const articles = getDigestArticlesForIssue(loadBlogArticles());
  const savedGifs = loadSavedSectionGifs();
  const issueNumber = getNextNewsletterIssueNumber();
  const subRow = db
    .prepare("SELECT COUNT(*) AS c FROM users WHERE newsletter_opt_in = 1 AND email != ''")
    .get();
  const subscribersCount = Number(subRow?.c || 0);
  const autoSendEnabled = isAutoNewsletterEnabled();
  const subject = `${isTest ? '[تجربة] ' : ''}✨ نزلت مقالات الأسبوع الجديدة — تذكير إضافة الـ GIFs لنشرة # ${issueNumber}`;

  const html = buildGifReminderEmailHtml({
    ownerName: owner.name || 'ميمونة',
    issueNumber,
    articles,
    savedGifs,
    subscribersCount,
    autoSendEnabled,
    baseOrigin,
    isTest,
  });

  await sendEmailViaProvider({
    to: owner.email,
    toName: owner.name || owner.email,
    subject,
    html,
  });
  recordDailyEmailSend(isTest ? 'reminder_test' : 'reminder');

  return {
    ok: true,
    subject,
    issueNumber,
    articlesCount: articles.length,
    subscribersCount,
    provider: BREVO_API_KEY ? 'Brevo' : 'Resend',
  };
}

async function launchNewsletterIssue({
  customTitle = '',
  baseOrigin = 'https://accessibility-game.up.railway.app',
  trigger = 'manual',
} = {}) {
  const existingActive = getNewsletterQueueSummary().activeCampaign;
  if (existingActive) {
    return {
      ok: false,
      statusCode: 409,
      error: `يوجد حالياً عدد قيد الإرسال التراكمي («${existingActive.subject}»: تم إرسال ${existingActive.sentCount} من ${existingActive.totalRecipients}، متبقي ${existingActive.pendingCount}). سيُكمله الخادم تلقائياً بمعدل ${NEWSLETTER_DAILY_LIMIT} مشترك يومياً.`,
    };
  }

  const subscribers = db
    .prepare(
      `SELECT id, name, email, newsletter_token
       FROM users
       WHERE newsletter_opt_in = 1 AND email != ''
       ORDER BY id ASC`
    )
    .all();

  if (subscribers.length === 0) {
    return { ok: false, statusCode: 400, error: 'لا يوجد مشتركون مفعّلون حالياً.' };
  }

  const articles = getDigestArticlesForIssue(loadBlogArticles());
  const issueNumber = getNextNewsletterIssueNumber();
  const cleanTitle = String(customTitle || '').trim().slice(0, 160);
  const subject = composeNewsletterSubject(issueNumber, cleanTitle);

  const issueInsert = db
    .prepare(
      `INSERT INTO newsletter_issues
         (subject, custom_title, recipients_count, total_recipients, status, articles_json, base_origin)
       VALUES (?, ?, 0, ?, 'sending', ?, ?)`
    )
    .run(subject, cleanTitle, subscribers.length, JSON.stringify(articles), baseOrigin);

  const createdIssueNumber = Number(issueInsert.lastInsertRowid || issueNumber);
  const enqueueStmt = db.prepare(
    "INSERT OR IGNORE INTO newsletter_send_queue (issue_number, user_id, status) VALUES (?, ?, 'pending')"
  );
  for (const sub of subscribers) {
    enqueueStmt.run(createdIssueNumber, sub.id);
  }

  const dispatchStmt = db.prepare(
    'INSERT OR IGNORE INTO newsletter_dispatches (slug, recipients_count) VALUES (?, ?)'
  );
  for (const art of articles) {
    if (art && art.slug) dispatchStmt.run(art.slug, subscribers.length);
  }

  const riyadh = getRiyadhNowParts();
  recordScheduleEvent(
    riyadh.weekKey,
    trigger === 'auto' ? 'auto_send' : 'manual_send',
    'started',
    `issue #${createdIssueNumber} (${subscribers.length} subscribers)`
  );

  const batchResult = await processNewsletterSendQueue();
  const nextIssueNumber = getNextNewsletterIssueNumber();

  return {
    ok: batchResult.sentCount > 0 || batchResult.remainingPending > 0,
    statusCode: 200,
    subject,
    issueNumber: createdIssueNumber,
    nextIssueNumber,
    sentCount: batchResult.sentCount,
    failedCount: batchResult.failedCount,
    remainingPending: batchResult.remainingPending,
    dailyLimit: NEWSLETTER_DAILY_LIMIT,
    totalSubscribers: subscribers.length,
    provider: BREVO_API_KEY ? 'Brevo' : 'Resend',
  };
}

let isCheckingWeeklySchedule = false;

async function checkAndRunWeeklyNewsletterSchedule() {
  if (!hasEmailProvider || isCheckingWeeklySchedule) return;
  isCheckingWeeklySchedule = true;
  try {
    const riyadh = getRiyadhNowParts();
    const baseOrigin = 'https://accessibility-game.up.railway.app';

    /* 1) الأحد 9:30 صباحاً بتوقيت السعودية: إرسال تذكير إضافة الـ GIFs بعد نزول المقالات الجديدة مباشرة */
    if (
      riyadh.dow === 0 &&
      (riyadh.hour > 9 || (riyadh.hour === 9 && riyadh.minute >= 30)) &&
      !hasScheduleEvent(riyadh.weekKey, 'gif_reminder') &&
      !hasScheduleEvent(riyadh.weekKey, 'manual_send') &&
      !hasScheduleEvent(riyadh.weekKey, 'auto_send')
    ) {
      const unsentCount = countUnsentBlogArticles();
      if (unsentCount > 0) {
        const res = await sendOwnerGifReminderEmail({ baseOrigin, isTest: false });
        recordScheduleEvent(
          riyadh.weekKey,
          'gif_reminder',
          'sent',
          `issue #${res.issueNumber} (${res.articlesCount} articles)`
        );
        console.log(`✓ أُرسل تذكير إضافة الـ GIFs للأحد (${riyadh.weekKey}) للعدد #${res.issueNumber}.`);
      }
    }

    /* 2) الخميس 9:00 صباحاً بتوقيت السعودية: إرسال النشرة تلقائياً للمشتركين بالـ GIFs المحفوظة */
    if (
      riyadh.dow === 4 &&
      riyadh.hour >= 9 &&
      isAutoNewsletterEnabled() &&
      !hasScheduleEvent(riyadh.weekKey, 'auto_send') &&
      !hasScheduleEvent(riyadh.weekKey, 'manual_send')
    ) {
      const unsentCount = countUnsentBlogArticles();
      if (unsentCount > 0) {
        const launched = await launchNewsletterIssue({
          customTitle: '',
          baseOrigin,
          trigger: 'auto',
        });
        if (launched.ok) {
          console.log(
            `✓ بدأ الإرسال الأسبوعي التلقائي للعدد #${launched.issueNumber} (${launched.sentCount}/${launched.totalSubscribers} مشترك، متبقي ${launched.remainingPending}).`
          );
        } else {
          console.warn(`تعذّر الإرسال الأسبوعي التلقائي للخميس (${riyadh.weekKey}): ${launched.error}`);
        }
      }
    }
  } catch (err) {
    console.error('خطأ في فحص الجدول الأسبوعي للنشرة:', err.message);
  } finally {
    isCheckingWeeklySchedule = false;
  }
}

/* حذف حساب مستخدم وجميع بياناته ونتائجه نهائياً (وفق حق المحو في PDPL) */
function deleteUserAccountCompletely(userId) {
  const uid = Number(userId);
  if (!Number.isInteger(uid) || uid <= 0) return { deleted: false };
  const existing = db.prepare('SELECT id, name, email FROM users WHERE id = ?').get(uid);
  if (!existing) return { deleted: false };

  db.exec('BEGIN');
  try {
    db.prepare('DELETE FROM scores WHERE user_id = ?').run(uid);
    db.prepare('DELETE FROM user_activity WHERE user_id = ?').run(uid);
    db.prepare('DELETE FROM newsletter_send_queue WHERE user_id = ?').run(uid);
    db.prepare('DELETE FROM users WHERE id = ?').run(uid);
    db.exec('COMMIT');
    return { deleted: true, userId: uid, name: existing.name || '' };
  } catch (err) {
    try {
      db.exec('ROLLBACK');
    } catch {
      /* تجاهل */
    }
    throw err;
  }
}

/* تجميع بيانات الملف الشخصي (الخاص أو العام القابل للمشاركة) */
function buildUserProfilePayload(userId, { includePrivate = false } = {}) {
  const userRow = db
    .prepare(
      'SELECT id, provider, name, email, avatar_url, created_at, newsletter_opt_in FROM users WHERE id = ?'
    )
    .get(Number(userId));
  if (!userRow) return null;

  const scoreRows = db
    .prepare(
      `SELECT topic_id, topic, accuracy, errors, duration_seconds, duration_ms, score, created_at
       FROM scores
       WHERE user_id = ?
       ORDER BY datetime(created_at) DESC`
    )
    .all(userRow.id);

  const bestByTopic = {};
  for (const row of scoreRows) {
    const key = (row.topic_id && row.topic_id.trim()) || String(row.topic || '').trim();
    if (!key) continue;
    if (isBetterAttempt(row, bestByTopic[key])) {
      const rowMs = getRowDurationMs(row);
      bestByTopic[key] = {
        topicId: key,
        topic: row.topic,
        accuracy: Number(row.accuracy || 0),
        errors: Number(row.errors || 0),
        duration_ms: rowMs,
        durationSeconds: Number((rowMs / 1000).toFixed(2)),
        score: Number(row.score || 0),
        completedAt: row.created_at,
      };
    }
  }

  const lb = getAggregatedLeaderboard('all');
  const rankIdx = lb.entries.findIndex((entry) => entry.userId === userRow.id);
  const lbEntry = rankIdx >= 0 ? lb.entries[rankIdx] : null;
  const bestList = Object.values(bestByTopic);

  const stats = {
    rank: rankIdx >= 0 ? rankIdx + 1 : null,
    totalPlayers: lb.total,
    topicsCompleted: lbEntry ? lbEntry.topicsCompleted : bestList.length,
    avgAccuracy: lbEntry
      ? lbEntry.avgAccuracy
      : bestList.length > 0
        ? Math.round(bestList.reduce((s, r) => s + r.accuracy, 0) / bestList.length)
        : 0,
    avgDurationSeconds: lbEntry
      ? lbEntry.avgDurationSeconds
      : bestList.length > 0
        ? Math.round(bestList.reduce((s, r) => s + r.durationSeconds, 0) / bestList.length)
        : 0,
    bestTopic: lbEntry ? lbEntry.bestTopic : '',
    bestTopicErrors: lbEntry ? lbEntry.bestTopicErrors : 0,
    bestTopicDurationSeconds: lbEntry ? lbEntry.bestTopicDurationSeconds : 0,
  };

  const payload = {
    user: {
      id: userRow.id,
      name: userRow.name,
      provider: userRow.provider,
      avatarUrl: userRow.avatar_url || '',
      memberSince: userRow.created_at || '',
      ...(includePrivate
        ? {
            email: userRow.email || '',
            newsletterOptIn: Boolean(userRow.newsletter_opt_in),
            isAdmin: isOwnerUser(userRow),
          }
        : {}),
    },
    stats,
    topicScores: bestByTopic,
  };

  if (includePrivate) {
    const activities = db
      .prepare('SELECT activity_type, item_id FROM user_activity WHERE user_id = ?')
      .all(userRow.id);
    payload.readArticles = activities
      .filter((a) => a.activity_type === 'article')
      .map((a) => a.item_id);
    payload.triedEvents = activities
      .filter((a) => a.activity_type === 'event')
      .map((a) => a.item_id);
  }

  return payload;
}

/* =========================================================================
   محرّك غرف الفعاليات الجماعية الحية (بأسلوب Kahoot & Slido عبر SSE)
   ========================================================================= */

const EVENT_ROOMS = new Map();
const EVENT_ROOM_TTL_MS = 3 * 60 * 60 * 1000; /* 3 ساعات */
const VALID_EVENT_GAMES = new Set(['right-or-left', 'ten-in-a-row', 'speed-blitz']);

function cleanupExpiredEventRooms() {
  const now = Date.now();
  for (const [code, room] of EVENT_ROOMS.entries()) {
    if (now - room.updatedAt > EVENT_ROOM_TTL_MS) {
      for (const client of room.clients) {
        try {
          client.end();
        } catch {
          /* تجاهل */
        }
      }
      EVENT_ROOMS.delete(code);
    }
  }
}

setInterval(cleanupExpiredEventRooms, 15 * 60 * 1000).unref();

function generateRoomCode() {
  for (let i = 0; i < 30; i += 1) {
    const code = String(crypto.randomInt(100000, 999999));
    if (!EVENT_ROOMS.has(code)) return code;
  }
  return String(crypto.randomInt(100000, 999999));
}

function sanitizeEventDeck(rawDeck) {
  if (!Array.isArray(rawDeck)) return [];
  const cleaned = [];
  const seenIds = new Set();
  for (const item of rawDeck.slice(0, 60)) {
    if (!item || typeof item.challengeId !== 'string') continue;
    const challengeId = item.challengeId.trim().slice(0, 80);
    if (!challengeId || seenIds.has(challengeId)) continue;
    seenIds.add(challengeId);
    const goodSide = item.goodSide === 'left' ? 'left' : 'right';
    cleaned.push({ challengeId, goodSide });
  }
  return cleaned;
}

function serializeEventRoom(room) {
  const currentCard = room.deck[room.roundIndex] || null;
  const playersList = Array.from(room.players.values())
    .map((p) => ({
      id: p.id,
      name: p.name,
      score: p.score,
      correctCount: p.correctCount,
      streak: p.streak,
    }))
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      if (b.correctCount !== a.correctCount) return b.correctCount - a.correctCount;
      return a.name.localeCompare(b.name, 'ar');
    });

  let rightVotes = 0;
  let leftVotes = 0;
  for (const vote of room.votes.values()) {
    if (vote.side === 'right') rightVotes += 1;
    else if (vote.side === 'left') leftVotes += 1;
  }
  const totalVotes = rightVotes + leftVotes;

  return {
    code: room.code,
    gameType: room.gameType,
    status: room.status,
    roundIndex: room.roundIndex,
    totalRounds: room.totalRounds,
    streak: room.streak,
    bestStreak: room.bestStreak,
    attemptNumber: room.attemptNumber,
    streakFailed: room.streakFailed,
    won: room.won,
    timerSeconds: room.timerSeconds,
    roundStartedAt: room.roundStartedAt,
    blitzEndsAt: room.blitzEndsAt,
    serverNow: Date.now(),
    currentCard,
    playerCount: room.players.size,
    players: playersList,
    votesCount: totalVotes,
    votes:
      room.status === 'revealed' || room.status === 'finished'
        ? {
            right: rightVotes,
            left: leftVotes,
            total: totalVotes,
            rightPct: totalVotes > 0 ? Math.round((rightVotes / totalVotes) * 100) : 0,
            leftPct: totalVotes > 0 ? Math.round((leftVotes / totalVotes) * 100) : 0,
          }
        : {
            total: totalVotes,
          },
    lastOutcome: room.lastOutcome,
    groupCorrectTotal: room.groupCorrectTotal,
  };
}

function broadcastEventRoom(room) {
  room.updatedAt = Date.now();
  const payload = `data: ${JSON.stringify(serializeEventRoom(room))}\n\n`;
  for (const client of room.clients) {
    try {
      client.write(payload);
    } catch {
      room.clients.delete(client);
    }
  }
}

const server = http.createServer(async (req, res) => {
  try {
    const origin = getRequestOrigin(req);
    const secure = isSecureRequest(req);
    const reqUrl = new URL(req.url || '/', origin);
    const pathname = reqUrl.pathname;

    /* robots.txt للسماح لبوتات المعاينة مثل LinkedInBot بدون 404 */
    if (pathname === '/robots.txt' && (req.method === 'GET' || req.method === 'HEAD')) {
      const robotsTxt = 'User-agent: *\nAllow: /\n';
      res.writeHead(200, {
        'Content-Type': 'text/plain; charset=utf-8',
        'Cache-Control': 'public, max-age=86400',
      });
      return res.end(req.method === 'HEAD' ? undefined : robotsTxt);
    }

    /* أيقونة التبويب (favicon) — دائرة بالتدرج اللوني الخماسي للموقع */
    if (pathname === '/favicon.ico' && (req.method === 'GET' || req.method === 'HEAD')) {
      const iconPath = path.join(__dirname, 'assets', 'favicon.png');
      if (existsSync(iconPath)) {
        res.writeHead(200, {
          'Content-Type': 'image/png',
          'Cache-Control': 'public, max-age=3600',
        });
        return res.end(req.method === 'HEAD' ? undefined : await readFile(iconPath));
      }
    }

    /* صفحة مشاركة الملف العام للمستخدم مع بطاقة Open Graph مخصّصة لـ LinkedIn */
    const publicProfilePageMatch = pathname.match(/^\/u\/(\d+)$/);
    if (publicProfilePageMatch && (req.method === 'GET' || req.method === 'HEAD')) {
      const targetUid = Number(publicProfilePageMatch[1]);
      const profile = buildUserProfilePayload(targetUid, { includePrivate: false });
      const baseOrigin = 'https://accessibility-game.up.railway.app';
      const canonicalUrl = `${baseOrigin}/u/${targetUid}`;
      const ogTitle = profile
        ? `ملف إنجازات ${profile.user.name} في تحدّي الوصولية (WCAG 2.2)`
        : 'تحدّي الوصولية — اختبر مهاراتك في معايير WCAG 2.2';
      const ogDesc = profile
        ? `أتمّ ${profile.stats.topicsCompleted} من 18 محوراً${profile.stats.avgAccuracy ? ` بمتوسط دقة ${profile.stats.avgAccuracy}%` : ''}${profile.stats.rank ? ` • المركز #${profile.stats.rank} في لوحة الصدارة` : ''} — استعرض خريطة المهارات والإنجازات الآن!`
        : 'لعبة تعليمية تفاعلية لمعايير الوصولية الرقمية WCAG 2.2 ضمن مبادرات #عام_الذكاء_الاصطناعي.';

      const html = `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8">
  <title>${escapeHtmlAttr(ogTitle)}</title>
  <meta name="description" content="${escapeHtmlAttr(ogDesc)}">
  <meta property="og:type" content="profile">
  <meta property="og:locale" content="ar_SA">
  <meta property="og:site_name" content="تحدّي الوصولية">
  <meta property="og:title" content="${escapeHtmlAttr(ogTitle)}">
  <meta property="og:description" content="${escapeHtmlAttr(ogDesc)}">
  <meta property="og:url" content="${escapeHtmlAttr(canonicalUrl)}">
  <meta property="og:image" content="${baseOrigin}/og-share-card.png">
  <meta property="og:image:secure_url" content="${baseOrigin}/og-share-card.png">
  <meta property="og:image:type" content="image/png">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${escapeHtmlAttr(ogTitle)}">
  <meta name="twitter:description" content="${escapeHtmlAttr(ogDesc)}">
  <meta name="twitter:image" content="${baseOrigin}/og-share-card.png">
</head>
<body>
  <main>
    <h1>${escapeHtmlAttr(ogTitle)}</h1>
    <p>${escapeHtmlAttr(ogDesc)}</p>
    <p><a href="${baseOrigin}/#u/${targetUid}">عرض ملف الإنجازات التفاعلي</a></p>
  </main>
  <script>window.location.replace('${baseOrigin}/#u/${targetUid}');</script>
</body>
</html>`;

      res.writeHead(200, {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'public, max-age=180',
      });
      return res.end(req.method === 'HEAD' ? undefined : html);
    }

    /* صفحة مشاركة مخصّصة لـ LinkedIn Open Graph */
    if (pathname === '/share' && (req.method === 'GET' || req.method === 'HEAD')) {
      const topicId = reqUrl.searchParams.get('topic') || '';
      const topicAr = SHARE_TOPIC_NAMES[topicId];
      const correct = Math.max(0, Math.min(50, Math.round(Number(reqUrl.searchParams.get('correct') || 0))));
      const total = Math.max(1, Math.min(50, Math.round(Number(reqUrl.searchParams.get('total') || 9))));
      const acc = Math.max(0, Math.min(100, Math.round(Number(reqUrl.searchParams.get('acc') || 100))));
      const sec = reqUrl.searchParams.get('sec');

      const baseOrigin = 'https://accessibility-game.up.railway.app';
      const canonicalUrl = `${baseOrigin}${reqUrl.pathname}${reqUrl.search}`;
      const ogTitle = topicAr
        ? `أتممت محور «${topicAr}» بدقة ${acc}% في تحدّي الوصولية!`
        : 'تحدّي الوصولية — اختبر مهاراتك في معايير WCAG 2.2';
      const ogDesc = topicAr
        ? `${correct} من ${total} تحديات صحيحة${sec ? ` خلال ${formatShareDuration(sec)}` : ''} وفق معايير WCAG 2.2 — جرّب اختبار مهاراتك في الوصولية الرقمية الآن!`
        : 'لعبة تعليمية تفاعلية لاكتشاف أخطاء الوصولية الرقمية عبر 18 محوراً و126 تحدّياً بصرياً ضمن مبادرات #عام_الذكاء_الاصطناعي.';

      const html = `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8">
  <title>${escapeHtmlAttr(ogTitle)}</title>
  <meta name="description" content="${escapeHtmlAttr(ogDesc)}">
  <meta property="og:type" content="website">
  <meta property="og:locale" content="ar_SA">
  <meta property="og:site_name" content="تحدّي الوصولية">
  <meta property="og:title" content="${escapeHtmlAttr(ogTitle)}">
  <meta property="og:description" content="${escapeHtmlAttr(ogDesc)}">
  <meta property="og:url" content="${escapeHtmlAttr(canonicalUrl)}">
  <meta property="og:image" content="${baseOrigin}/og-share-card.png">
  <meta property="og:image:secure_url" content="${baseOrigin}/og-share-card.png">
  <meta property="og:image:type" content="image/png">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="بطاقة تعريف لعبة تحدّي الوصولية الرقمية WCAG 2.2">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${escapeHtmlAttr(ogTitle)}">
  <meta name="twitter:description" content="${escapeHtmlAttr(ogDesc)}">
  <meta name="twitter:image" content="${baseOrigin}/og-share-card.png">
</head>
<body>
  <main>
    <h1>${escapeHtmlAttr(ogTitle)}</h1>
    <p>${escapeHtmlAttr(ogDesc)}</p>
    <p><a href="${baseOrigin}/">انتقل إلى لعبة تحدّي الوصولية</a></p>
  </main>
  <script>window.location.replace('${baseOrigin}/');</script>
</body>
</html>`;

      res.writeHead(200, {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'public, max-age=300',
      });
      return res.end(req.method === 'HEAD' ? undefined : html);
    }

    /* =====================================================================
       مسارات المصادقة (Google OAuth 2.0 + LinkedIn OpenID Connect)
       ===================================================================== */

    if (pathname === '/api/auth/me' && req.method === 'GET') {
      const user = getSessionUser(req);
      return sendJson(res, 200, {
        user,
        providers: {
          google: hasGoogleAuth,
          linkedin: hasLinkedInAuth,
        },
        callbackUrls: {
          google: `${origin}/auth/google/callback`,
          linkedin: `${origin}/auth/linkedin/callback`,
        },
      });
    }

    if (pathname === '/api/auth/logout' && req.method === 'POST') {
      const clearCookie = serializeCookie(SESSION_COOKIE, '', { maxAge: 0, secure });
      return sendJson(res, 200, { ok: true }, { 'Set-Cookie': clearCookie });
    }

    /* حذف المستخدم لحسابه الشخصي نهائياً (حق المحو الذاتي وفق PDPL) */
    if (pathname === '/api/account/delete' && req.method === 'POST') {
      const sessionUser = getSessionUser(req);
      if (!sessionUser) {
        return sendJson(res, 401, { error: 'يرجى تسجيل الدخول أولاً.' });
      }
      let body = {};
      try {
        body = await readJsonBody(req);
      } catch {
        body = {};
      }
      if (body.confirm !== true) {
        return sendJson(res, 400, { error: 'يرجى تأكيد طلب حذف الحساب أولاً.' });
      }
      if (isOwnerUser(sessionUser)) {
        return sendJson(res, 400, {
          error: 'حساب المدير محمي من الحذف المباشر حتى لا تفقدي صلاحية إدارة المنصّة.',
        });
      }
      const outcome = deleteUserAccountCompletely(sessionUser.id);
      const clearCookie = serializeCookie(SESSION_COOKIE, '', { maxAge: 0, secure });
      return sendJson(
        res,
        200,
        { ok: Boolean(outcome.deleted) },
        { 'Set-Cookie': clearCookie }
      );
    }

    /* واجهات ملف المستخدم الشخصي والملف العام ونشاط القراءة والفعاليات */
    if (pathname === '/api/profile/me' && req.method === 'GET') {
      const sessionUser = getSessionUser(req);
      if (!sessionUser) {
        return sendJson(res, 401, { error: 'يرجى تسجيل الدخول أولاً.' });
      }
      const profile = buildUserProfilePayload(sessionUser.id, { includePrivate: true });
      return sendJson(res, 200, profile);
    }

    if (pathname === '/api/profile/activity' && req.method === 'POST') {
      const sessionUser = getSessionUser(req);
      if (!sessionUser) {
        return sendJson(res, 200, { ok: false, skipped: true });
      }
      let body;
      try {
        body = await readJsonBody(req);
      } catch {
        return sendJson(res, 400, { error: 'بيانات النشاط غير صالحة.' });
      }
      const type = body.type === 'article' || body.type === 'event' ? body.type : null;
      const itemId = typeof body.itemId === 'string' ? body.itemId.trim().slice(0, 80) : '';
      if (!type || !itemId) {
        return sendJson(res, 400, { error: 'نوع أو معرّف النشاط غير صالح.' });
      }
      db.prepare(
        `INSERT OR IGNORE INTO user_activity (user_id, activity_type, item_id) VALUES (?, ?, ?)`
      ).run(sessionUser.id, type, itemId);
      return sendJson(res, 200, { ok: true, type, itemId });
    }

    const publicProfileApiMatch = pathname.match(/^\/api\/profile\/public\/(\d+)$/);
    if (publicProfileApiMatch && req.method === 'GET') {
      const targetUid = Number(publicProfileApiMatch[1]);
      const profile = buildUserProfilePayload(targetUid, { includePrivate: false });
      if (!profile) {
        return sendJson(res, 404, { error: 'لم يتم العثور على هذا الملف العام.' });
      }
      return sendJson(res, 200, profile);
    }

    /* بدء تسجيل الدخول عبر Google */
    if (pathname === '/auth/google' && req.method === 'GET') {
      const returnHash = sanitizeReturnHash(reqUrl.searchParams.get('returnTo'));
      if (!hasGoogleAuth) {
        return redirect(res, `/?authError=google_not_configured${returnHash}`);
      }
      const nonce = crypto.randomBytes(16).toString('hex');
      const stateToken = signPayload({
        provider: 'google',
        nonce,
        returnHash,
        exp: Date.now() + 10 * 60 * 1000,
      });
      const stateCookie = serializeCookie(OAUTH_STATE_COOKIE, stateToken, {
        maxAge: 600,
        secure,
      });
      const params = new URLSearchParams({
        client_id: GOOGLE_CLIENT_ID,
        redirect_uri: `${origin}/auth/google/callback`,
        response_type: 'code',
        scope: 'openid email profile',
        state: nonce,
        prompt: 'select_account',
      });
      return redirect(
        res,
        `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`,
        [stateCookie]
      );
    }

    /* استقبال رد Google OAuth */
    if (pathname === '/auth/google/callback' && req.method === 'GET') {
      const cookies = parseCookies(req);
      const savedState = verifySignedToken(cookies[OAUTH_STATE_COOKIE]);
      const clearState = serializeCookie(OAUTH_STATE_COOKIE, '', { maxAge: 0, secure });
      const returnHash = sanitizeReturnHash(savedState?.returnHash);

      const code = reqUrl.searchParams.get('code');
      const stateParam = reqUrl.searchParams.get('state');
      if (!hasGoogleAuth || !code || !savedState || savedState.provider !== 'google' || savedState.nonce !== stateParam) {
        return redirect(res, `/?authError=google_failed${returnHash}`, [clearState]);
      }

      const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          code,
          client_id: GOOGLE_CLIENT_ID,
          client_secret: GOOGLE_CLIENT_SECRET,
          redirect_uri: `${origin}/auth/google/callback`,
          grant_type: 'authorization_code',
        }),
      });

      if (!tokenRes.ok) {
        console.error('Google token exchange failed:', await tokenRes.text());
        return redirect(res, `/?authError=google_failed${returnHash}`, [clearState]);
      }

      const tokenData = await tokenRes.json();
      const userInfoRes = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
        headers: { Authorization: `Bearer ${tokenData.access_token}` },
      });

      if (!userInfoRes.ok) {
        console.error('Google userinfo failed:', await userInfoRes.text());
        return redirect(res, `/?authError=google_failed${returnHash}`, [clearState]);
      }

      const profile = await userInfoRes.json();
      const user = upsertOAuthUser({
        provider: 'google',
        providerId: String(profile.sub),
        name: profile.name || profile.given_name || profile.email,
        email: profile.email || '',
        avatarUrl: profile.picture || '',
      });

      const sessionToken = signPayload({
        uid: user.id,
        exp: Date.now() + SESSION_MAX_AGE_SEC * 1000,
      });
      const sessionCookie = serializeCookie(SESSION_COOKIE, sessionToken, {
        maxAge: SESSION_MAX_AGE_SEC,
        secure,
      });

      return redirect(res, `/${returnHash}`, [clearState, sessionCookie]);
    }

    /* بدء تسجيل الدخول عبر LinkedIn (OpenID Connect) */
    if (pathname === '/auth/linkedin' && req.method === 'GET') {
      const returnHash = sanitizeReturnHash(reqUrl.searchParams.get('returnTo'));
      if (!hasLinkedInAuth) {
        return redirect(res, `/?authError=linkedin_not_configured${returnHash}`);
      }
      const nonce = crypto.randomBytes(16).toString('hex');
      const stateToken = signPayload({
        provider: 'linkedin',
        nonce,
        returnHash,
        exp: Date.now() + 10 * 60 * 1000,
      });
      const stateCookie = serializeCookie(OAUTH_STATE_COOKIE, stateToken, {
        maxAge: 600,
        secure,
      });
      const params = new URLSearchParams({
        response_type: 'code',
        client_id: LINKEDIN_CLIENT_ID,
        redirect_uri: `${origin}/auth/linkedin/callback`,
        scope: 'openid profile email',
        state: nonce,
      });
      return redirect(
        res,
        `https://www.linkedin.com/oauth/v2/authorization?${params.toString()}`,
        [stateCookie]
      );
    }

    /* استقبال رد LinkedIn OAuth */
    if (pathname === '/auth/linkedin/callback' && req.method === 'GET') {
      const cookies = parseCookies(req);
      const savedState = verifySignedToken(cookies[OAUTH_STATE_COOKIE]);
      const clearState = serializeCookie(OAUTH_STATE_COOKIE, '', { maxAge: 0, secure });
      const returnHash = sanitizeReturnHash(savedState?.returnHash);

      const code = reqUrl.searchParams.get('code');
      const stateParam = reqUrl.searchParams.get('state');
      if (!hasLinkedInAuth || !code || !savedState || savedState.provider !== 'linkedin' || savedState.nonce !== stateParam) {
        return redirect(res, `/?authError=linkedin_failed${returnHash}`, [clearState]);
      }

      const tokenRes = await fetch('https://www.linkedin.com/oauth/v2/accessToken', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          grant_type: 'authorization_code',
          code,
          redirect_uri: `${origin}/auth/linkedin/callback`,
          client_id: LINKEDIN_CLIENT_ID,
          client_secret: LINKEDIN_CLIENT_SECRET,
        }),
      });

      if (!tokenRes.ok) {
        console.error('LinkedIn token exchange failed:', await tokenRes.text());
        return redirect(res, `/?authError=linkedin_failed${returnHash}`, [clearState]);
      }

      const tokenData = await tokenRes.json();
      const userInfoRes = await fetch('https://api.linkedin.com/v2/userinfo', {
        headers: { Authorization: `Bearer ${tokenData.access_token}` },
      });

      if (!userInfoRes.ok) {
        console.error('LinkedIn userinfo failed:', await userInfoRes.text());
        return redirect(res, `/?authError=linkedin_failed${returnHash}`, [clearState]);
      }

      const profile = await userInfoRes.json();
      const fullName =
        profile.name ||
        [profile.given_name, profile.family_name].filter(Boolean).join(' ') ||
        profile.email;

      const user = upsertOAuthUser({
        provider: 'linkedin',
        providerId: String(profile.sub),
        name: fullName,
        email: profile.email || '',
        avatarUrl: profile.picture || '',
      });

      const sessionToken = signPayload({
        uid: user.id,
        exp: Date.now() + SESSION_MAX_AGE_SEC * 1000,
      });
      const sessionCookie = serializeCookie(SESSION_COOKIE, sessionToken, {
        maxAge: SESSION_MAX_AGE_SEC,
        secure,
      });

      return redirect(res, `/${returnHash}`, [clearState, sessionCookie]);
    }

    /* 1. فحص الصحة لـ Railway */
    if (pathname === '/api/health' && req.method === 'GET') {
      const totalScores = db.prepare('SELECT COUNT(*) AS count FROM scores').get().count;
      return sendJson(res, 200, {
        ok: true,
        service: 'accessibility-game',
        scoresCount: totalScores,
        providers: { google: hasGoogleAuth, linkedin: hasLinkedInAuth },
      });
    }

    /* 2. واجهة المقالات (تُعيد المقالات الكاملة للمدونة دون حقول النشرة المبسّطة) */
    if (pathname === '/api/blog' && req.method === 'GET') {
      const blogOnly = loadBlogArticles().map(({ newsletter, ...rest }) => rest);
      return sendJson(res, 200, blogOnly);
    }

    /* 2.5 واجهات الاشتراك ومعاينة وإلغاء الاشتراك في النشرة البريدية الدورية */
    if (pathname === '/api/newsletter/status' && req.method === 'GET') {
      const sessionUser = getSessionUser(req);
      const subscribersCount = db
        .prepare("SELECT COUNT(*) AS count FROM users WHERE newsletter_opt_in = 1 AND email != ''")
        .get().count;
      return sendJson(res, 200, {
        signedIn: Boolean(sessionUser),
        subscribed: Boolean(sessionUser && sessionUser.newsletterOptIn),
        email: sessionUser ? sessionUser.email || '' : '',
        subscribersCount: Number(subscribersCount || 0),
        intervalDays: NEWSLETTER_INTERVAL_DAYS,
      });
    }

    if (pathname === '/api/newsletter/toggle' && req.method === 'POST') {
      const sessionUser = getSessionUser(req);
      if (!sessionUser) {
        return sendJson(res, 401, {
          error: 'يرجى تسجيل الدخول عبر Google أو LinkedIn أولاً للاشتراك في النشرة البريدية.',
        });
      }
      if (!sessionUser.email || !sessionUser.email.includes('@')) {
        return sendJson(res, 400, {
          error: 'لا يتوفر بريد إلكتروني مرتبط بحسابك الحالي.',
        });
      }

      let body = {};
      try {
        body = await readJsonBody(req);
      } catch {
        body = {};
      }

      const nextOptIn =
        typeof body.subscribed === 'boolean'
          ? body.subscribed
          : !sessionUser.newsletterOptIn;

      const token = getOrCreateNewsletterToken(sessionUser.id);
      db.prepare(
        `UPDATE users
         SET newsletter_opt_in = ?, newsletter_token = ?, newsletter_updated_at = datetime('now')
         WHERE id = ?`
      ).run(nextOptIn ? 1 : 0, token, sessionUser.id);

      return sendJson(res, 200, {
        ok: true,
        subscribed: nextOptIn,
        email: sessionUser.email,
      });
    }

    if (pathname === '/api/newsletter/unsubscribe' && req.method === 'GET') {
      const token = (reqUrl.searchParams.get('token') || '').trim();
      let updated = false;
      if (token.length >= 24) {
        const resUpdate = db
          .prepare(
            `UPDATE users
             SET newsletter_opt_in = 0, newsletter_updated_at = datetime('now')
             WHERE newsletter_token = ?`
          )
          .run(token);
        updated = Number(resUpdate.changes || 0) > 0;
      }

      const unsubHtml = `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>إلغاء الاشتراك — تحدّي الوصولية</title>
  <link rel="icon" type="image/svg+xml" href="/assets/favicon.svg?v=1">
  <link rel="icon" type="image/png" href="/assets/favicon.png?v=1">
</head>
<body style="margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;padding:24px;background:#FAF8FF;font-family:'IBM Plex Sans Arabic','Segoe UI',Tahoma,sans-serif;color:#1F1638;">
  <main style="max-width:480px;width:100%;background:#FFFFFF;border:1px solid #E9E2F8;border-radius:20px;padding:32px 26px;text-align:center;box-shadow:0 12px 30px rgba(109,40,217,0.08);">
    <h1 style="margin:0 0 12px;font-size:22px;color:#1F1638;">${updated ? 'تم إلغاء اشتراكك في النشرة البريدية' : 'تم تحديث تفضيلات النشرة'}</h1>
    <p style="margin:0 0 22px;font-size:15px;line-height:1.75;color:#473E63;">
      ${
        updated
          ? 'لن تصلك أي رسائل دورية بعد الآن. يمكنك إعادة تفعيل الاشتراك في أي وقت من صفحة المقالات أو ملفك الشخصي.'
          : 'رابط إلغاء الاشتراك غير صالح أو تم استخدامه مسبقاً. يمكنك إدارة اشتراكك مباشرة من ملفك الشخصي.'
      }
    </p>
    <a href="/#blog" style="display:inline-block;padding:12px 24px;background:#6D28D9;color:#FFFFFF;font-weight:700;text-decoration:none;border-radius:12px;">
      العودة إلى تحدّي الوصولية
    </a>
  </main>
</body>
</html>`;
      res.writeHead(200, {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'no-store',
      });
      return res.end(unsubHtml);
    }

    if (pathname === '/api/newsletter/gifs' && req.method === 'GET') {
      if (!GIPHY_API_KEY) {
        return sendJson(res, 200, {
          configured: false,
          provider: 'giphy',
          setupUrl: 'https://developers.giphy.com/dashboard/',
          items: [],
        });
      }

      const rawQ = (reqUrl.searchParams.get('q') || '').trim().slice(0, 80);
      const limit = Math.max(1, Math.min(20, Number(reqUrl.searchParams.get('limit') || 12)));
      const blockedGifRegex =
        /\b(lgbt\w*|queer|transgender|pride\s*flag|nsfw|sexy|alcohol|beer|wine|gambling|casino)\b/i;

      if (blockedGifRegex.test(rawQ)) {
        return sendJson(res, 200, { configured: true, provider: 'giphy', items: [] });
      }

      const apiUrl = rawQ
        ? `https://api.giphy.com/v1/gifs/search?api_key=${encodeURIComponent(GIPHY_API_KEY)}&q=${encodeURIComponent(rawQ)}&limit=${limit}&rating=g&lang=en`
        : `https://api.giphy.com/v1/gifs/trending?api_key=${encodeURIComponent(GIPHY_API_KEY)}&limit=${limit}&rating=g`;

      try {
        const gRes = await fetch(apiUrl);
        if (!gRes.ok) {
          return sendJson(res, 502, {
            configured: true,
            provider: 'giphy',
            error: `تعذّر جلب GIFs من GIPHY (HTTP ${gRes.status}).`,
            items: [],
          });
        }
        const gData = await gRes.json();
        const items = (Array.isArray(gData.data) ? gData.data : [])
          .filter((g) => g && !blockedGifRegex.test(String(g.title || '')))
          .map((g) => ({
            id: String(g.id || ''),
            title: String(g.title || '').trim(),
            previewUrl:
              g.images?.fixed_width_small?.url ||
              g.images?.fixed_width?.url ||
              g.images?.downsized?.url ||
              '',
            emailUrl:
              g.images?.downsized?.url ||
              g.images?.fixed_width?.url ||
              g.images?.original?.url ||
              '',
          }))
          .filter((item) => item.previewUrl && item.emailUrl);

        return sendJson(res, 200, { configured: true, provider: 'giphy', items });
      } catch (err) {
        return sendJson(res, 502, {
          configured: true,
          provider: 'giphy',
          error: 'تعذّر الاتصال بخدمة GIPHY حالياً.',
          items: [],
        });
      }
    }

    if (pathname === '/api/newsletter/rate' && req.method === 'GET') {
      const rawIssue = (reqUrl.searchParams.get('issue') || '').trim();
      const issueKey = /^(\d{4}-\d{2}-\d{2}|issue-\d+)$/.test(rawIssue)
        ? rawIssue
        : `issue-${getNextNewsletterIssueNumber()}`;
      const rawRating = (reqUrl.searchParams.get('rating') || '').trim();
      const ratingLabels = {
        great: 'ممتاز ومفيد جداً',
        good: 'لا بأس',
        needs_improvement: 'يحتاج تحسيناً',
      };
      const validRating = ratingLabels[rawRating] ? rawRating : '';
      let ratingId = null;

      if (validRating) {
        const info = db
          .prepare('INSERT INTO newsletter_ratings (issue_key, rating) VALUES (?, ?)')
          .run(issueKey, validRating);
        ratingId = Number(info.lastInsertRowid || 0);
      }

      const countsRows = db
        .prepare(
          'SELECT rating, COUNT(*) AS count FROM newsletter_ratings WHERE issue_key = ? GROUP BY rating'
        )
        .all(issueKey);
      const counts = { great: 0, good: 0, needs_improvement: 0 };
      for (const r of countsRows) {
        if (r.rating in counts) counts[r.rating] = Number(r.count || 0);
      }
      const totalVotes = counts.great + counts.good + counts.needs_improvement;

      const thankYouHtml = `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>شكراً لتقييمك — تحدّي الوصولية</title>
  <link rel="icon" type="image/svg+xml" href="/assets/favicon.svg?v=1">
  <link rel="icon" type="image/png" href="/assets/favicon.png?v=1">
</head>
<body style="margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;padding:24px;background:#FAF8FF;font-family:'IBM Plex Sans Arabic','Segoe UI',Tahoma,sans-serif;color:#1F1638;">
  <main style="max-width:520px;width:100%;background:#FFFFFF;border:1.5px solid #DDD6FE;border-radius:20px;padding:30px 26px;text-align:right;box-shadow:0 12px 30px rgba(109,40,217,0.08);">
    <span style="display:inline-block;padding:4px 12px;border-radius:999px;background:#E6F7FA;color:#0B5563;border:1px solid #B5E8F0;font-size:12.5px;font-weight:700;margin-bottom:10px;">
      تم تسجيل تقييمك بنجاح
    </span>
    <h1 style="margin:0 0 8px;font-size:22px;color:#1F1638;">
      ${validRating ? `شكراً لك! اخترت: «${escapeHtmlAttr(ratingLabels[validRating])}»` : 'شكراً لمشاركتك رأيك'}
    </h1>
    <p style="margin:0 0 18px;font-size:14.5px;line-height:1.7;color:#473E63;">
      تقييمك يساعدنا على تحسين محتوى واختيارات الأعداد القادمة من النشرة الدورية للوصولية الرقمية.
    </p>
    <div style="margin:0 0 18px;padding:12px 14px;border-radius:12px;background:#FAF8FF;border:1px solid #E9E2F8;font-size:13.5px;color:#3A3154;">
      <strong style="display:block;margin-bottom:6px;color:#1F1638;">نتائج تقييم هذا العدد (${totalVotes} صوت):</strong>
      <div>ممتاز ومفيد جداً: <strong>${counts.great}</strong> • لا بأس: <strong>${counts.good}</strong> • يحتاج تحسيناً: <strong>${counts.needs_improvement}</strong></div>
    </div>
    ${
      ratingId
        ? `<form id="rating-note-form" style="margin:0 0 18px;">
             <label for="rating-note-input" style="display:block;margin-bottom:6px;font-size:13.5px;font-weight:700;color:#1F1638;">
               هل لديك ملاحظة أو موضوع تقترحه للعدد القادم؟ (اختياري)
             </label>
             <textarea id="rating-note-input" rows="3" maxlength="400" placeholder="اكتب اقتراحك باختصار هنا..." style="width:100%;box-sizing:border-box;padding:10px 12px;border-radius:10px;border:1.5px solid #D4CBEB;font-family:inherit;font-size:14px;color:#1F1638;resize:vertical;"></textarea>
             <div style="margin-top:10px;display:flex;flex-wrap:wrap;gap:10px;align-items:center;">
               <button type="submit" style="padding:10px 20px;border-radius:10px;border:none;background:#6D28D9;color:#FFFFFF;font-weight:700;font-size:14px;cursor:pointer;font-family:inherit;">
                 إرسال الملاحظة
               </button>
               <a href="/#blog" style="padding:10px 18px;border-radius:10px;border:1.5px solid #DDD6FE;background:#FFFFFF;color:#5B21B6;font-weight:700;font-size:14px;text-decoration:none;">
                 العودة إلى المقالات ←
               </a>
             </div>
             <p id="rating-note-status" role="status" style="margin:10px 0 0;font-size:13.5px;font-weight:700;color:#0E8A9E;display:none;"></p>
           </form>
           <script>
             (function(){
               var form = document.getElementById('rating-note-form');
               var input = document.getElementById('rating-note-input');
               var status = document.getElementById('rating-note-status');
               if (!form) return;
               form.addEventListener('submit', async function(e){
                 e.preventDefault();
                 var note = (input.value || '').trim();
                 if (!note) return;
                 try {
                   var res = await fetch('/api/newsletter/rate-note', {
                     method: 'POST',
                     headers: { 'Content-Type': 'application/json' },
                     body: JSON.stringify({ id: ${ratingId}, note: note })
                   });
                   if (res.ok) {
                     status.textContent = 'تم حفظ ملاحظتك بنجاح — شكراً لمساهمتك!';
                     status.style.display = 'block';
                     input.disabled = true;
                     form.querySelector('button[type="submit"]').disabled = true;
                   }
                 } catch (err) {}
               });
             })();
           </script>`
        : `<a href="/#blog" style="display:inline-block;padding:11px 22px;border-radius:10px;background:#6D28D9;color:#FFFFFF;font-weight:700;font-size:14px;text-decoration:none;">
             العودة إلى تحدّي الوصولية ←
           </a>`
    }
  </main>
</body>
</html>`;

      res.writeHead(200, {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'no-store',
      });
      return res.end(thankYouHtml);
    }

    if (pathname === '/api/newsletter/rate-note' && req.method === 'POST') {
      let body = {};
      try {
        body = await readJsonBody(req);
      } catch {
        return sendJson(res, 400, { error: 'طلب غير صالح.' });
      }
      const id = Number(body.id || 0);
      const note = typeof body.note === 'string' ? body.note.trim().slice(0, 400) : '';
      if (!Number.isInteger(id) || id <= 0 || !note) {
        return sendJson(res, 400, { error: 'بيانات الملاحظة غير مكتملة.' });
      }
      db.prepare('UPDATE newsletter_ratings SET note = ? WHERE id = ?').run(note, id);
      return sendJson(res, 200, { ok: true });
    }

    if (pathname === '/api/newsletter/save-gif' && req.method === 'POST') {
      const sessionUser = getSessionUser(req);
      if (!isOwnerUser(sessionUser)) {
        return sendJson(res, 403, { error: 'تعديل وحفظ الـ GIFs متاح لحساب المدير فقط.' });
      }
      const ownerKey = 'global';
      let body = {};
      try {
        body = await readJsonBody(req);
      } catch {
        return sendJson(res, 400, { error: 'طلب غير صالح.' });
      }
      const articleSlug = typeof body.articleSlug === 'string' ? body.articleSlug.trim().slice(0, 120) : '';
      const sectionIndex = Number(body.sectionIndex);
      const gifUrl = typeof body.gifUrl === 'string' ? body.gifUrl.trim().slice(0, 600) : '';
      const gifAlt = typeof body.gifAlt === 'string' ? body.gifAlt.trim().slice(0, 240) : '';

      if (!articleSlug || !Number.isInteger(sectionIndex) || sectionIndex < 0 || sectionIndex > 20) {
        return sendJson(res, 400, { error: 'معرّف المقال أو القسم غير صالح.' });
      }

      if (!gifUrl) {
        db.prepare(
          'DELETE FROM newsletter_section_gifs WHERE article_slug = ? AND section_index = ?'
        ).run(articleSlug, sectionIndex);
        return sendJson(res, 200, { ok: true, deleted: true });
      }

      if (!/^https?:\/\//i.test(gifUrl)) {
        return sendJson(res, 400, { error: 'يجب أن يبدأ رابط الـ GIF بـ https:// أو http://' });
      }

      db.prepare(
        `INSERT INTO newsletter_section_gifs (owner_key, article_slug, section_index, gif_url, gif_alt, updated_at)
         VALUES (?, ?, ?, ?, ?, datetime('now'))
         ON CONFLICT(owner_key, article_slug, section_index)
         DO UPDATE SET gif_url = excluded.gif_url, gif_alt = excluded.gif_alt, updated_at = datetime('now')`
      ).run(ownerKey, articleSlug, sectionIndex, gifUrl, gifAlt);

      return sendJson(res, 200, { ok: true, gifUrl, gifAlt });
    }

    if (pathname === '/api/newsletter/preview' && (req.method === 'GET' || req.method === 'HEAD')) {
      const sessionUser = getSessionUser(req);
      const canEdit = isOwnerUser(sessionUser);
      const savedGifs = loadSavedSectionGifs();
      const articles = getDigestArticlesForIssue(loadBlogArticles());
      const issueNumber = getNextNewsletterIssueNumber();
      const showStudio = reqUrl.searchParams.get('raw') !== '1' && canEdit;
      const html = buildNewsletterDigestHtml({
        recipientName: sessionUser?.name || 'صديق الوصولية',
        articles,
        baseOrigin: origin || 'https://accessibility-game.up.railway.app',
        unsubscribeUrl: `${origin || 'https://accessibility-game.up.railway.app'}/#profile`,
        isPreview: showStudio,
        savedGifs,
        issueNumber,
        queueSummary: showStudio ? getNewsletterQueueSummary() : null,
      });
      res.writeHead(200, {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'no-cache',
      });
      return res.end(req.method === 'HEAD' ? undefined : html);
    }

    /* =====================================================================
       مسارات لوحة المدير والبحث العلمي (محصورة بـ wr.maymunah@gmail.com فقط)
       ===================================================================== */

    if (pathname === '/owner' && (req.method === 'GET' || req.method === 'HEAD')) {
      const sessionUser = getSessionUser(req);
      if (!sessionUser) {
        const loginHtml = `<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>دخول المدير — تحدّي الوصولية</title></head><body style="margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;padding:24px;background:#FAF8FF;font-family:'IBM Plex Sans Arabic',sans-serif;color:#1F1638;"><main style="max-width:440px;width:100%;background:#FFF;border:1.5px solid #DDD6FE;border-radius:20px;padding:28px;text-align:center;"><h1 style="margin:0 0 10px;font-size:21px;">لوحة المدير</h1><p style="margin:0 0 20px;font-size:14.5px;color:#52476B;">يرجى تسجيل الدخول بحساب المدير المصرّح له للوصول إلى الإحصاءات وتقييمات النشرة.</p><a href="/auth/google?returnTo=%23profile" style="display:inline-block;padding:12px 24px;border-radius:12px;background:#6D28D9;color:#FFF;font-weight:700;text-decoration:none;">تسجيل الدخول عبر Google</a></main></body></html>`;
        res.writeHead(401, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
        return res.end(req.method === 'HEAD' ? undefined : loginHtml);
      }
      if (!isOwnerUser(sessionUser)) {
        const denyHtml = `<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>غير مصرّح</title></head><body style="margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;padding:24px;background:#FAF8FF;font-family:'IBM Plex Sans Arabic',sans-serif;color:#1F1638;"><main style="max-width:440px;width:100%;background:#FFF;border:1.5px solid #FBCFE8;border-radius:20px;padding:28px;text-align:center;"><h1 style="margin:0 0 10px;font-size:21px;color:#BE185D;">403 — وصول غير مصرّح</h1><p style="margin:0 0 20px;font-size:14.5px;color:#52476B;">هذه اللوحة محصورة بصاحب المشروع فقط.</p><a href="/" style="display:inline-block;padding:11px 22px;border-radius:12px;background:#6D28D9;color:#FFF;font-weight:700;text-decoration:none;">العودة للرئيسية</a></main></body></html>`;
        res.writeHead(403, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
        return res.end(req.method === 'HEAD' ? undefined : denyHtml);
      }
      const html = buildOwnerDashboardHtml({ user: sessionUser });
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
      return res.end(req.method === 'HEAD' ? undefined : html);
    }

    if (pathname === '/api/owner/analytics' && req.method === 'GET') {
      const sessionUser = getSessionUser(req);
      if (!sessionUser) return sendJson(res, 401, { error: 'يرجى تسجيل الدخول أولاً.' });
      if (!isOwnerUser(sessionUser)) return sendJson(res, 403, { error: 'وصول غير مصرّح.' });
      const payload = buildOwnerAnalyticsPayload(db, { ownerEmails: OWNER_EMAILS });
      payload.newsletter.queue = getNewsletterQueueSummary();
      return sendJson(res, 200, payload);
    }

    /* حذف حساب أي مستخدم مسجّل من لوحة المدير (محصور بحساب المدير فقط) */
    if (pathname === '/api/owner/users/delete' && req.method === 'POST') {
      const sessionUser = getSessionUser(req);
      if (!sessionUser) return sendJson(res, 401, { error: 'يرجى تسجيل الدخول أولاً.' });
      if (!isOwnerUser(sessionUser)) return sendJson(res, 403, { error: 'وصول غير مصرّح.' });
      let body = {};
      try {
        body = await readJsonBody(req);
      } catch {
        return sendJson(res, 400, { error: 'بيانات الطلب غير صالحة.' });
      }
      const targetUserId = Number(body.userId);
      if (!Number.isInteger(targetUserId) || targetUserId <= 0 || body.confirm !== true) {
        return sendJson(res, 400, { error: 'معرّف المستخدم أو التأكيد غير صالح.' });
      }
      const targetUser = db
        .prepare('SELECT id, name, email FROM users WHERE id = ?')
        .get(targetUserId);
      if (!targetUser) {
        return sendJson(res, 404, { error: 'الحساب غير موجود أو تم حذفه مسبقاً.' });
      }
      if (targetUser.id === sessionUser.id || isOwnerUser(targetUser)) {
        return sendJson(res, 400, {
          error: 'لا يمكن حذف حساب المدير من لوحة التحكم لحماية صلاحية الإدارة.',
        });
      }
      const outcome = deleteUserAccountCompletely(targetUser.id);
      return sendJson(res, 200, {
        ok: Boolean(outcome.deleted),
        deletedUserId: targetUser.id,
        deletedName: targetUser.name,
      });
    }

    if (pathname === '/api/owner/export/research.csv' && req.method === 'GET') {
      const sessionUser = getSessionUser(req);
      if (!sessionUser) return sendJson(res, 401, { error: 'يرجى تسجيل الدخول أولاً.' });
      if (!isOwnerUser(sessionUser)) return sendJson(res, 403, { error: 'وصول غير مصرّح.' });
      const csv = buildAnonymizedResearchCsv(db);
      res.writeHead(200, {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': 'attachment; filename="wcag-accessibility-research-anonymized.csv"',
        'Cache-Control': 'no-store',
      });
      return res.end(csv);
    }

    if (pathname === '/api/owner/export/topics-summary.csv' && req.method === 'GET') {
      const sessionUser = getSessionUser(req);
      if (!sessionUser) return sendJson(res, 401, { error: 'يرجى تسجيل الدخول أولاً.' });
      if (!isOwnerUser(sessionUser)) return sendJson(res, 403, { error: 'وصول غير مصرّح.' });
      const csv = buildTopicsSummaryCsv(db);
      res.writeHead(200, {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': 'attachment; filename="wcag-topics-statistical-summary.csv"',
        'Cache-Control': 'no-store',
      });
      return res.end(csv);
    }

    if (pathname === '/api/owner/newsletter/send-test' && req.method === 'POST') {
      const sessionUser = getSessionUser(req);
      if (!sessionUser) return sendJson(res, 401, { error: 'يرجى تسجيل الدخول أولاً.' });
      if (!isOwnerUser(sessionUser)) return sendJson(res, 403, { error: 'وصول غير مصرّح.' });
      if (!hasEmailProvider) {
        return sendJson(res, 400, {
          error: 'مزوّد الإرسال (Brevo) غير مربوط بعد — أضيفي BREVO_API_KEY و NEWSLETTER_FROM_EMAIL في Railway.',
        });
      }

      let body = {};
      try {
        body = await readJsonBody(req);
      } catch {
        body = {};
      }
      const articles = getDigestArticlesForIssue(loadBlogArticles());
      const savedGifs = loadSavedSectionGifs();
      const baseOrigin = origin || 'https://accessibility-game.up.railway.app';
      const issueNumber = getNextNewsletterIssueNumber();
      const customTitle =
        typeof body.customTitle === 'string' ? body.customTitle.trim().slice(0, 160) : '';
      const subject = composeNewsletterSubject(issueNumber, customTitle);
      const token = getOrCreateNewsletterToken(sessionUser.id);
      const unsubscribeUrl = `${baseOrigin}/api/newsletter/unsubscribe?token=${encodeURIComponent(token)}`;
      const html = buildNewsletterDigestHtml({
        recipientName: sessionUser.name,
        articles,
        baseOrigin,
        unsubscribeUrl,
        isPreview: false,
        savedGifs,
        issueNumber,
        customTitle,
      });

      if (getRemainingDailyQuota() <= 0) {
        return sendJson(res, 429, {
          error: `استُنفدت حصة الإرسال اليومية (${NEWSLETTER_DAILY_LIMIT} رسالة/يوم) — يمكنكِ تجربة الإرسال مجدداً بعد تجدّد الحصة غداً.`,
        });
      }

      try {
        await sendEmailViaProvider({
          to: sessionUser.email,
          toName: sessionUser.name,
          subject,
          html,
          unsubscribeUrl,
        });
        recordDailyEmailSend('test');
        return sendJson(res, 200, {
          ok: true,
          subject,
          issueNumber,
          remainingToday:
            NEWSLETTER_DAILY_LIMIT > 0 ? getRemainingDailyQuota() : null,
          provider: BREVO_API_KEY ? 'Brevo' : 'Resend',
        });
      } catch (err) {
        return sendJson(res, 502, {
          error: `فشل الإرسال عبر مزوّد البريد: ${err.message}`,
        });
      }
    }

    if (pathname === '/api/owner/newsletter/send-reminder-test' && req.method === 'POST') {
      const sessionUser = getSessionUser(req);
      if (!sessionUser) return sendJson(res, 401, { error: 'يرجى تسجيل الدخول أولاً.' });
      if (!isOwnerUser(sessionUser)) return sendJson(res, 403, { error: 'وصول غير مصرّح.' });
      if (!hasEmailProvider) {
        return sendJson(res, 400, {
          error: 'مزوّد الإرسال (Brevo) غير مربوط بعد — أضيفي BREVO_API_KEY و NEWSLETTER_FROM_EMAIL في Railway.',
        });
      }
      try {
        const result = await sendOwnerGifReminderEmail({
          recipientOverride: { email: sessionUser.email, name: sessionUser.name },
          baseOrigin: origin || 'https://accessibility-game.up.railway.app',
          isTest: true,
        });
        return sendJson(res, 200, result);
      } catch (err) {
        return sendJson(res, 502, {
          error: `فشل إرسال التذكير التجريبي: ${err.message}`,
        });
      }
    }

    if (pathname === '/api/owner/newsletter/schedule-toggle' && req.method === 'POST') {
      const sessionUser = getSessionUser(req);
      if (!sessionUser) return sendJson(res, 401, { error: 'يرجى تسجيل الدخول أولاً.' });
      if (!isOwnerUser(sessionUser)) return sendJson(res, 403, { error: 'وصول غير مصرّح.' });
      let body = {};
      try {
        body = await readJsonBody(req);
      } catch {
        return sendJson(res, 400, { error: 'طلب غير صالح.' });
      }
      const nextEnabled = body.enabled !== false && body.enabled !== '0';
      setNewsletterSetting('auto_send_enabled', nextEnabled ? '1' : '0');
      return sendJson(res, 200, {
        ok: true,
        autoSendEnabled: isAutoNewsletterEnabled(),
        schedule: getNewsletterScheduleStatus(),
      });
    }

    if (pathname === '/api/owner/newsletter/send-all' && req.method === 'POST') {
      const sessionUser = getSessionUser(req);
      if (!sessionUser) return sendJson(res, 401, { error: 'يرجى تسجيل الدخول أولاً.' });
      if (!isOwnerUser(sessionUser)) return sendJson(res, 403, { error: 'وصول غير مصرّح.' });
      if (!hasEmailProvider) {
        return sendJson(res, 400, {
          error: 'مزوّد الإرسال (Brevo) غير مربوط بعد — أضيفي BREVO_API_KEY و NEWSLETTER_FROM_EMAIL في Railway.',
        });
      }

      let body = {};
      try {
        body = await readJsonBody(req);
      } catch {
        return sendJson(res, 400, { error: 'طلب غير صالح.' });
      }
      if (body.confirm !== true) {
        return sendJson(res, 400, { error: 'يتطلب الإرسال تأكيداً صريحاً من المدير.' });
      }

      const launched = await launchNewsletterIssue({
        customTitle: typeof body.customTitle === 'string' ? body.customTitle : '',
        baseOrigin: origin || 'https://accessibility-game.up.railway.app',
        trigger: 'manual',
      });
      if (!launched.ok && launched.statusCode && launched.statusCode !== 200) {
        return sendJson(res, launched.statusCode, { error: launched.error });
      }
      return sendJson(res, 200, {
        ok: launched.ok,
        subject: launched.subject,
        issueNumber: launched.issueNumber,
        nextIssueNumber: launched.nextIssueNumber,
        sentCount: launched.sentCount,
        failedCount: launched.failedCount,
        remainingPending: launched.remainingPending,
        dailyLimit: launched.dailyLimit,
        totalSubscribers: launched.totalSubscribers,
        provider: launched.provider,
      });
    }

    /* 3. واجهة لوحة الصدارة (قراءة مجمّعة لكل لاعب) */
    if (pathname === '/api/leaderboard' && req.method === 'GET') {
      const filter = reqUrl.searchParams.get('filter') || 'all';
      const result = getAggregatedLeaderboard(filter);
      return sendJson(res, 200, result);
    }

    /* 4. واجهة لوحة الصدارة (إضافة نتيجة محور للاعب المسجّل عبر Google أو LinkedIn) */
    if (pathname === '/api/leaderboard' && req.method === 'POST') {
      const sessionUser = getSessionUser(req);
      if (!sessionUser) {
        return sendJson(res, 401, {
          error: 'يجب تسجيل الدخول عبر LinkedIn أو Google أولاً لحفظ نتيجتك في لوحة الصدارة.',
        });
      }

      const ip = getClientIp(req);
      if (isRateLimited(ip)) {
        return sendJson(res, 429, { error: 'تم تجاوز الحد المسموح مؤقتاً، حاول بعد دقيقة.' });
      }

      let body;
      try {
        body = await readJsonBody(req);
      } catch (err) {
        const status = err.message === 'PAYLOAD_TOO_LARGE' ? 413 : 400;
        return sendJson(res, status, { error: 'بيانات الطلب غير صالحة.' });
      }

      const topicId = typeof body.topicId === 'string' ? body.topicId.trim().slice(0, 60) : '';
      const topic = typeof body.topic === 'string' ? body.topic.trim().slice(0, 60) : 'تحدّي شامل';
      const accuracy = Math.round(Number(body.accuracy));
      const errors = Math.round(Number(body.errors ?? 0));
      const rawMs = Number(body.durationMs);
      const rawSec = Number(body.durationSeconds ?? 60);
      const durationMs =
        Number.isFinite(rawMs) && rawMs > 0
          ? Math.round(rawMs)
          : Number.isFinite(rawSec)
            ? Math.round(rawSec * 1000)
            : NaN;
      const durationSecondsLegacy = Math.max(1, Math.min(7200, Math.round(durationMs / 1000)));
      const score = Math.round(Number(body.score ?? 0));

      if (!Number.isFinite(accuracy) || accuracy < 0 || accuracy > 100) {
        return sendJson(res, 400, { error: 'قيمة الدقة غير صالحة.' });
      }
      if (!Number.isFinite(errors) || errors < 0 || errors > 100) {
        return sendJson(res, 400, { error: 'قيمة الأخطاء غير صالحة.' });
      }
      if (!Number.isFinite(durationMs) || durationMs < 50 || durationMs > 7_200_000) {
        return sendJson(res, 400, { error: 'قيمة الوقت غير صالحة.' });
      }
      if (!Number.isFinite(score) || score < 0 || score > 10000) {
        return sendJson(res, 400, { error: 'قيمة النقاط غير صالحة.' });
      }

      /* منع التكرار لنفس المستخدم ونفس المحور خلال آخر 24 ساعة */
      const recentSameTopic = db
        .prepare(
          `SELECT id FROM scores
           WHERE user_id = ? AND topic_id = ? AND datetime(created_at) >= datetime('now', '-24 hours')
           LIMIT 1`
        )
        .get(sessionUser.id, topicId);

      if (recentSameTopic) {
        return sendJson(res, 200, {
          id: recentSameTopic.id,
          name: sessionUser.name,
          topicId,
          topic,
          alreadySaved: true,
        });
      }

      const insert = db.prepare(
        `INSERT INTO scores (user_id, name, topic_id, topic, accuracy, errors, duration_seconds, duration_ms, score)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
      );
      const result = insert.run(
        sessionUser.id,
        sessionUser.name,
        topicId,
        topic,
        accuracy,
        errors,
        durationSecondsLegacy,
        durationMs,
        score
      );

      return sendJson(res, 201, {
        id: Number(result.lastInsertRowid),
        name: sessionUser.name,
        topicId,
        topic,
        accuracy,
        errors,
        durationMs,
        durationSeconds: Number((durationMs / 1000).toFixed(2)),
        score,
        period: 'week',
      });
    }

    /* =====================================================================
       5. واجهة غرف الفعاليات الجماعية (Kahoot / Slido Live Rooms)
       ===================================================================== */

    if (pathname === '/api/events/rooms' && req.method === 'POST') {
      let body;
      try {
        body = await readJsonBody(req);
      } catch {
        return sendJson(res, 400, { error: 'بيانات إنشاء الغرفة غير صالحة.' });
      }

      const gameType = VALID_EVENT_GAMES.has(body.gameType) ? body.gameType : 'right-or-left';
      const deck = sanitizeEventDeck(body.deck);
      if (deck.length < 2) {
        return sendJson(res, 400, { error: 'قائمة جولات الفعالية غير مكتملة.' });
      }

      const requestedRounds = Math.round(Number(body.totalRounds) || 10);
      const totalRounds =
        gameType === 'ten-in-a-row'
          ? 10
          : gameType === 'speed-blitz'
            ? deck.length
            : Math.max(3, Math.min(deck.length, requestedRounds));
      const timerSeconds = Math.max(0, Math.min(120, Math.round(Number(body.timerSeconds) || 0)));

      const code = generateRoomCode();
      const hostToken = crypto.randomBytes(18).toString('hex');
      const now = Date.now();
      const room = {
        code,
        hostToken,
        gameType,
        status: 'lobby',
        roundIndex: 0,
        totalRounds,
        streak: 0,
        bestStreak: 0,
        attemptNumber: 1,
        streakFailed: false,
        won: false,
        timerSeconds,
        roundStartedAt: null,
        blitzEndsAt: null,
        deck,
        players: new Map(),
        votes: new Map(),
        lastOutcome: null,
        groupCorrectTotal: 0,
        clients: new Set(),
        createdAt: now,
        updatedAt: now,
      };

      EVENT_ROOMS.set(code, room);
      return sendJson(res, 201, {
        code,
        hostToken,
        room: serializeEventRoom(room),
      });
    }

    const eventRoomMatch = pathname.match(/^\/api\/events\/rooms\/(\d{6})(?:\/(stream|join|vote|action))?$/);
    if (eventRoomMatch) {
      const [, roomCode, subAction] = eventRoomMatch;
      const room = EVENT_ROOMS.get(roomCode);
      if (!room) {
        return sendJson(res, 404, { error: 'لم يتم العثور على غرفة بهذا الرمز أو انتهت الجلسة.' });
      }

      /* قراءة حالة الغرفة */
      if (!subAction && req.method === 'GET') {
        return sendJson(res, 200, { room: serializeEventRoom(room) });
      }

      /* البث المباشر SSE */
      if (subAction === 'stream' && req.method === 'GET') {
        res.writeHead(200, {
          'Content-Type': 'text/event-stream; charset=utf-8',
          'Cache-Control': 'no-cache, no-transform',
          Connection: 'keep-alive',
          'X-Accel-Buffering': 'no',
        });
        res.write(`data: ${JSON.stringify(serializeEventRoom(room))}\n\n`);
        room.clients.add(res);

        const pingTimer = setInterval(() => {
          try {
            res.write(': ping\n\n');
          } catch {
            clearInterval(pingTimer);
            room.clients.delete(res);
          }
        }, 25000);

        req.on('close', () => {
          clearInterval(pingTimer);
          room.clients.delete(res);
        });
        return;
      }

      /* انضمام مشارك جديد للغرفة */
      if (subAction === 'join' && req.method === 'POST') {
        let body;
        try {
          body = await readJsonBody(req);
        } catch {
          return sendJson(res, 400, { error: 'بيانات الانضمام غير صالحة.' });
        }
        const rawName = typeof body.name === 'string' ? body.name.trim() : '';
        if (rawName.length < 2 || rawName.length > 26) {
          return sendJson(res, 400, { error: 'يرجى إدخال اسم من حرفين إلى 26 حرفاً.' });
        }
        if (room.players.size >= 250) {
          return sendJson(res, 400, { error: 'الغرفة وصلت إلى الحد الأقصى من المشاركين.' });
        }

        const playerId = crypto.randomBytes(8).toString('hex');
        room.players.set(playerId, {
          id: playerId,
          name: rawName,
          score: 0,
          correctCount: 0,
          streak: 0,
          joinedAt: Date.now(),
        });
        broadcastEventRoom(room);
        return sendJson(res, 201, {
          playerId,
          name: rawName,
          room: serializeEventRoom(room),
        });
      }

      /* تسجيل تصويت مشارك (يمين / يسار) */
      if (subAction === 'vote' && req.method === 'POST') {
        let body;
        try {
          body = await readJsonBody(req);
        } catch {
          return sendJson(res, 400, { error: 'بيانات التصويت غير صالحة.' });
        }
        const playerId = typeof body.playerId === 'string' ? body.playerId : '';
        const side = body.side === 'right' || body.side === 'left' ? body.side : null;
        if (!side || !room.players.has(playerId)) {
          return sendJson(res, 400, { error: 'تعذّر تسجيل الصوت — تأكد من انضمامك للغرفة.' });
        }
        if (room.status !== 'question') {
          return sendJson(res, 409, { error: 'التصويت مغلق حالياً في هذه الجولة.' });
        }

        room.votes.set(playerId, { side, answeredAt: Date.now() });
        broadcastEventRoom(room);
        return sendJson(res, 200, { ok: true, side, votesCount: room.votes.size });
      }

      /* أوامر المنسّق (Host Controls) */
      if (subAction === 'action' && req.method === 'POST') {
        let body;
        try {
          body = await readJsonBody(req);
        } catch {
          return sendJson(res, 400, { error: 'طلب غير صالح.' });
        }
        if (!body.hostToken || body.hostToken !== room.hostToken) {
          return sendJson(res, 403, { error: 'هذا الإجراء متاح لمنسّق الغرفة فقط.' });
        }

        const action = body.action;
        const now = Date.now();

        if (action === 'start') {
          room.status = 'question';
          room.roundIndex = 0;
          room.streak = 0;
          room.streakFailed = false;
          room.won = false;
          room.lastOutcome = null;
          room.votes.clear();
          room.roundStartedAt = now;
          if (room.gameType === 'speed-blitz') {
            room.blitzEndsAt = now + 60 * 1000;
          }
          broadcastEventRoom(room);
          return sendJson(res, 200, { room: serializeEventRoom(room) });
        }

        if (action === 'reveal') {
          if (room.status !== 'question') {
            return sendJson(res, 200, { room: serializeEventRoom(room) });
          }
          const currentCard = room.deck[room.roundIndex];
          if (!currentCard) {
            room.status = 'finished';
            broadcastEventRoom(room);
            return sendJson(res, 200, { room: serializeEventRoom(room) });
          }

          let rightVotes = 0;
          let leftVotes = 0;
          for (const v of room.votes.values()) {
            if (v.side === 'right') rightVotes += 1;
            else if (v.side === 'left') leftVotes += 1;
          }
          const totalVotes = rightVotes + leftVotes;
          const manualSide = body.manualSide === 'right' || body.manualSide === 'left' ? body.manualSide : null;

          let groupChoice = 'none';
          if (manualSide && totalVotes === 0) {
            groupChoice = manualSide;
          } else if (totalVotes > 0) {
            if (rightVotes > leftVotes) groupChoice = 'right';
            else if (leftVotes > rightVotes) groupChoice = 'left';
            else groupChoice = manualSide || 'tie';
          }

          const isGroupCorrect = groupChoice === currentCard.goodSide;
          const roundDurationWindow = Math.max(10, room.timerSeconds || 20) * 1000;

          /* احتساب نقاط كاهوت لكل لاعب أصاب */
          for (const [pid, player] of room.players.entries()) {
            const vote = room.votes.get(pid);
            if (vote && vote.side === currentCard.goodSide) {
              const elapsed = Math.max(0, vote.answeredAt - (room.roundStartedAt || now));
              const speedRatio = Math.max(0, Math.min(1, 1 - elapsed / roundDurationWindow));
              const gained = 100 + Math.round(speedRatio * 100) + player.streak * 20;
              player.score += gained;
              player.correctCount += 1;
              player.streak += 1;
            } else {
              player.streak = 0;
            }
          }

          if (isGroupCorrect) {
            room.groupCorrectTotal += 1;
            room.streak += 1;
            if (room.streak > room.bestStreak) room.bestStreak = room.streak;
            room.streakFailed = false;
          } else {
            if (room.gameType === 'ten-in-a-row') {
              room.streakFailed = true;
            } else {
              room.streak = 0;
            }
          }

          room.lastOutcome = {
            groupChoice,
            goodSide: currentCard.goodSide,
            isGroupCorrect,
            rightVotes,
            leftVotes,
            totalVotes,
            rightPct: totalVotes > 0 ? Math.round((rightVotes / totalVotes) * 100) : 0,
            leftPct: totalVotes > 0 ? Math.round((leftVotes / totalVotes) * 100) : 0,
          };

          if (room.gameType === 'ten-in-a-row' && isGroupCorrect && room.streak >= 10) {
            room.won = true;
            room.status = 'finished';
          } else {
            room.status = 'revealed';
          }

          broadcastEventRoom(room);
          return sendJson(res, 200, { room: serializeEventRoom(room) });
        }

        if (action === 'next') {
          if (room.gameType === 'speed-blitz' && room.blitzEndsAt && now >= room.blitzEndsAt) {
            room.status = 'finished';
            broadcastEventRoom(room);
            return sendJson(res, 200, { room: serializeEventRoom(room) });
          }

          const nextIdx = room.roundIndex + 1;
          if (nextIdx >= room.totalRounds || nextIdx >= room.deck.length) {
            room.status = 'finished';
          } else {
            room.roundIndex = nextIdx;
            room.status = 'question';
            room.votes.clear();
            room.lastOutcome = null;
            room.roundStartedAt = now;
          }
          broadcastEventRoom(room);
          return sendJson(res, 200, { room: serializeEventRoom(room) });
        }

        if (action === 'reset-streak') {
          const freshDeck = sanitizeEventDeck(body.deck);
          if (freshDeck.length >= 10) {
            room.deck = freshDeck;
          }
          room.attemptNumber += 1;
          room.streak = 0;
          room.streakFailed = false;
          room.won = false;
          room.roundIndex = 0;
          room.votes.clear();
          room.lastOutcome = null;
          room.status = 'question';
          room.roundStartedAt = now;
          broadcastEventRoom(room);
          return sendJson(res, 200, { room: serializeEventRoom(room) });
        }

        if (action === 'finish') {
          room.status = 'finished';
          broadcastEventRoom(room);
          return sendJson(res, 200, { room: serializeEventRoom(room) });
        }

        if (action === 'restart') {
          const freshDeck = sanitizeEventDeck(body.deck);
          if (freshDeck.length >= 2) {
            room.deck = freshDeck;
          }
          room.roundIndex = 0;
          room.streak = 0;
          room.streakFailed = false;
          room.won = false;
          room.groupCorrectTotal = 0;
          room.attemptNumber = 1;
          room.votes.clear();
          room.lastOutcome = null;
          room.blitzEndsAt = null;
          for (const p of room.players.values()) {
            p.score = 0;
            p.correctCount = 0;
            p.streak = 0;
          }
          room.status = 'question';
          room.roundStartedAt = now;
          if (room.gameType === 'speed-blitz') {
            room.blitzEndsAt = now + 60 * 1000;
          }
          broadcastEventRoom(room);
          return sendJson(res, 200, { room: serializeEventRoom(room) });
        }

        return sendJson(res, 400, { error: 'إجراء غير معروف.' });
      }

      return sendJson(res, 405, { error: 'Method Not Allowed' });
    }

    /* 6. تقديم الملفات الساكنة بأمان */
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('Method Not Allowed');
    }

    let decodedPath;
    try {
      decodedPath = decodeURIComponent(pathname);
    } catch {
      res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('Bad Request');
    }

    const relativePath = decodedPath === '/' ? 'index.html' : decodedPath.replace(/^\/+/, '');
    const segments = relativePath.split('/').filter(Boolean);

    if (
      segments.some((seg) => seg === '..' || seg.startsWith('.') || /^client_secret/i.test(seg)) ||
      (segments.length > 0 && BLOCKED_TOP_LEVEL.has(segments[0]))
    ) {
      res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('Forbidden');
    }

    const filePath = path.resolve(__dirname, relativePath);
    if (!filePath.startsWith(__dirname + path.sep) && filePath !== path.join(__dirname, 'index.html')) {
      res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('Forbidden');
    }

    const fileStat = await stat(filePath).catch(() => null);
    if (!fileStat || !fileStat.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('Not Found');
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';
    const isHtmlOrJson = ext === '.html' || ext === '.json';

    res.writeHead(200, {
      'Content-Type': contentType,
      'Cache-Control': isHtmlOrJson ? 'no-cache' : 'public, max-age=3600',
    });

    if (req.method === 'HEAD') {
      return res.end();
    }

    const content = await readFile(filePath);
    res.end(content);
  } catch (error) {
    console.error('Server error:', error);
    if (!res.headersSent) {
      sendJson(res, 500, { error: 'حدث خطأ داخلي في الخادم.' });
    }
  }
});

server.listen(PORT, HOST, () => {
  console.log(`Accessibility Game server listening on http://${HOST}:${PORT}`);
  console.log(`Persistent storage directory: ${DATA_DIR}`);
  console.log(`OAuth providers configured -> Google: ${hasGoogleAuth}, LinkedIn: ${hasLinkedInAuth}`);
  console.log(
    `Newsletter weekly schedule -> Reminder: Sun 09:30 Riyadh | Auto-send: Thu 09:00 Riyadh (${isAutoNewsletterEnabled() ? 'enabled' : 'paused'}) | Daily batch cap: ${NEWSLETTER_DAILY_LIMIT > 0 ? `${NEWSLETTER_DAILY_LIMIT}/day` : 'unlimited'}`
  );

  /* استكمال الدفعات اليومية (300 مشترك/يوم) + فحص الجدول الأسبوعي (تذكير الأحد 9:30 ص + إرسال الخميس 9 ص بتوقيت السعودية) */
  if (hasEmailProvider) {
    setTimeout(() => {
      processNewsletterSendQueue().catch(() => {});
      checkAndRunWeeklyNewsletterSchedule().catch(() => {});
    }, 15_000);
    setInterval(() => {
      processNewsletterSendQueue().catch(() => {});
    }, 15 * 60 * 1000);
    setInterval(() => {
      checkAndRunWeeklyNewsletterSchedule().catch(() => {});
    }, 10 * 60 * 1000);
  }
});
