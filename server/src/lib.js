/**
 * Shared helpers: formatting, dates, phone numbers, sessions, auth, SMS.
 */
import crypto from 'node:crypto';
import cfg from './config.js';
import { db } from './db.js';

export const B = cfg.basePath;   // URL prefix, e.g. "/admin"
export const SMS = !!cfg.smsEnabled;   // false = no SMS anywhere, reminders only in the panel

/* ---------------- Formatting ---------------- */
export const e = s => String(s ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

export const num = n => Math.round(Number(n) || 0).toLocaleString('en-US');
export const money = n => `${num(n)} ETB`;

/* ---------------- Dates (YYYY-MM-DD strings, gym local time) ---------------- */
const pad = n => String(n).padStart(2, '0');

export function today() {
    const d = new Date();
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
export function nowLocal() {
    const d = new Date();
    return `${today()} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}
export function isYmd(s) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(s))) return false;
    const [y, m, d] = s.split('-').map(Number);
    const t = new Date(Date.UTC(y, m - 1, d));
    return t.getUTCMonth() === m - 1 && t.getUTCDate() === d;
}
const utc = ymd => { const [y, m, d] = ymd.split('-').map(Number); return Date.UTC(y, m - 1, d); };
const iso = ms => new Date(ms).toISOString().slice(0, 10);

export function addDays(ymd, n) { return iso(utc(ymd) + n * 86400000); }

/** Add months, keeping the day (31 Jan + 1 month = 28/29 Feb). */
export function addMonths(ymd, n) {
    const [y, m, d] = ymd.split('-').map(Number);
    const first = new Date(Date.UTC(y, m - 1 + n, 1));
    const last = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
    first.setUTCDate(Math.min(d, last));
    return iso(first.getTime());
}
export function daysUntil(ymd) { return Math.round((utc(ymd) - utc(today())) / 86400000); }
export function fmtDate(ymd) {
    if (!ymd) return '-';
    const [y, m, d] = String(ymd).slice(0, 10).split('-');
    return `${d}/${m}/${y}`;
}

/* ---------------- Phone ---------------- */
/** Ethiopian mobile -> +2519XXXXXXXX / +2517XXXXXXXX, or null if invalid. */
export function normalizePhone(p) {
    const d = String(p ?? '').replace(/\D+/g, '');
    let m;
    if ((m = d.match(/^251([79]\d{8})$/))) return '+251' + m[1];
    if ((m = d.match(/^0([79]\d{8})$/))) return '+251' + m[1];
    if ((m = d.match(/^([79]\d{8})$/))) return '+251' + m[1];
    return null;
}

/* ---------------- Sports & payment methods ---------------- */
export function sportsList(activeOnly = true) {
    return db.prepare(`SELECT * FROM sports ${activeOnly ? 'WHERE is_active = 1' : ''} ORDER BY sort_order, name`).all();
}
export function paymentMethods(activeOnly = true) {
    return db.prepare(`SELECT * FROM payment_methods ${activeOnly ? 'WHERE is_active = 1' : ''} ORDER BY sort_order, name`).all();
}
/** A member's sports (with names), as a Map keyed by sport_id. */
export function memberSports(memberId) {
    const rows = db.prepare(`SELECT ms.*, s.name, s.rent_item FROM member_sports ms
        JOIN sports s ON s.id = ms.sport_id WHERE ms.member_id = ? ORDER BY s.sort_order, s.name`).all(memberId);
    return new Map(rows.map(r => [Number(r.sport_id), r]));
}
export function getMember(id) {
    return db.prepare('SELECT * FROM members WHERE id = ?').get(Number(id) || 0);
}

/* ---------------- Payment reminders (shown in the panel) ---------------- */
/** Active members whose payment is overdue, due today, or due within reminderDaysBefore days. */
export function reminderList() {
    const until = addDays(today(), Number(cfg.reminderDaysBefore ?? 3));
    return db.prepare(`SELECT m.*, r.marked_at, r.marked_by FROM members m
        LEFT JOIN reminder_marks r ON r.member_id = m.id AND r.due_date = m.expiry_date
        WHERE m.status = 'active' AND m.sms_enabled = 1 AND m.expiry_date <= ?
        ORDER BY m.expiry_date, m.full_name`).all(until);
}
/** How many of them nobody has reminded yet (the red number in the menu). */
export function reminderCount() {
    const until = addDays(today(), Number(cfg.reminderDaysBefore ?? 3));
    return db.prepare(`SELECT COUNT(*) AS n FROM members m
        LEFT JOIN reminder_marks r ON r.member_id = m.id AND r.due_date = m.expiry_date
        WHERE m.status = 'active' AND m.sms_enabled = 1 AND m.expiry_date <= ? AND r.id IS NULL`).get(until).n;
}

/** New website join requests nobody has handled yet (the number on the "Requests" menu). */
export function leadCount() {
    return db.prepare("SELECT COUNT(*) AS n FROM leads WHERE status = 'new'").get().n;
}

/* ---------------- Passwords ---------------- */
export function hashPassword(pw) {
    const salt = crypto.randomBytes(16).toString('hex');
    return `${salt}:${crypto.scryptSync(String(pw), salt, 64).toString('hex')}`;
}
export function verifyPassword(pw, stored) {
    const [salt, hash] = String(stored).split(':');
    if (!salt || !hash) return false;
    const test = crypto.scryptSync(String(pw), salt, 64);
    const real = Buffer.from(hash, 'hex');
    return real.length === test.length && crypto.timingSafeEqual(real, test);
}
// Create the first admin from config.js (or ADMIN_USER / ADMIN_PASSWORD on a hosting service)
if (!db.prepare('SELECT COUNT(*) AS n FROM admins').get().n) {
    const user = process.env.ADMIN_USER || cfg.adminUser || 'admin';
    const pass = process.env.ADMIN_PASSWORD || cfg.adminPassword || 'ChangeMe123';
    db.prepare('INSERT INTO admins (username, pass_hash) VALUES (?, ?)').run(user, hashPassword(pass));
    console.log(`Created admin login "${user}". Change the password in Settings.`);
}

/* ---------------- Sessions (stored in SQLite, survive restarts) ---------------- */
const COOKIE = 'gym_sid';
const SESSION_MS = 12 * 60 * 60 * 1000;

export function sessionMiddleware(req, res, next) {
    const cookies = Object.fromEntries((req.headers.cookie || '').split(';')
        .map(c => c.trim().split('=')).filter(p => p[0]).map(([k, ...v]) => [k, decodeURIComponent(v.join('='))]));
    let token = cookies[COOKIE];
    let row = token ? db.prepare('SELECT data, expires FROM sessions WHERE token = ?').get(token) : null;

    if (row && row.expires > Date.now()) {
        req.session = JSON.parse(row.data);
    } else {
        row = null;
        token = crypto.randomBytes(32).toString('hex');
        req.session = { csrf: crypto.randomBytes(16).toString('hex') };
        res.append('Set-Cookie', `${COOKIE}=${token}; Path=/; HttpOnly; SameSite=Strict${req.secure ? '; Secure' : ''}`);
    }
    const before = JSON.stringify(req.session);

    // Save the session just before the response is sent
    const end = res.end;
    res.end = function (...args) {
        if (req.session._destroy) {
            db.prepare('DELETE FROM sessions WHERE token = ?').run(token);
        } else {
            const data = JSON.stringify(req.session);
            if (row || data !== before) {
                db.prepare(`INSERT INTO sessions (token, data, expires) VALUES (?, ?, ?)
                    ON CONFLICT(token) DO UPDATE SET data = excluded.data, expires = excluded.expires`)
                    .run(token, data, Date.now() + SESSION_MS);
            }
        }
        return end.apply(this, args);
    };
    next();
}

/** API guard: 401 JSON when not logged in (the React admin then shows the login screen). */
export function requireLogin(req, res, next) {
    if (!req.session.user) return res.status(401).json({ ok: false, error: 'Please log in.' });
    next();
}
/** The React app sends the token it got from /api/admin/me in the X-CSRF-Token header. */
export function checkCsrf(req, res, next) {
    const sent = String(req.get('x-csrf-token') ?? '');
    const real = String(req.session.csrf ?? '');
    if (!sent || sent.length !== real.length || !crypto.timingSafeEqual(Buffer.from(sent), Buffer.from(real))) {
        return res.status(400).json({ ok: false, error: 'Session expired. Refresh the page and try again.' });
    }
    next();
}

/* ---------------- SMS ---------------- */
export function renderSms(type, m, extra = {}) {
    const vars = {
        '{name}': String(m.full_name || '').trim().split(/\s+/)[0],
        '{plan}': m.plan || '',
        '{amount}': num(m.monthly_fee),
        '{date}': fmtDate(extra.date || m.expiry_date),
        '{days}': String(Math.abs(daysUntil(m.expiry_date))),
        '{gym}': cfg.gymName || '',
        '{phone}': cfg.gymPhone || '',
    };
    return (cfg.templates[type] || '').replace(/\{(name|plan|amount|date|days|gym|phone)\}/g, k => vars[k]);
}

/**
 * Gateway-specific code (AfroMessage). If your SMS provider is different,
 * only this function needs to change.
 * IMPORTANT: confirm endpoint and parameter names in your AfroMessage
 * dashboard docs, then test with "Send test SMS" before going live.
 */
async function sendSmsGateway(phone, message) {
    const s = cfg.sms;
    const params = new URLSearchParams();
    if (s.identifier) params.set('from', s.identifier);
    if (s.senderName) params.set('sender', s.senderName);
    params.set('to', phone);
    params.set('message', message);
    try {
        const r = await fetch(`${s.apiUrl}?${params}`, {
            headers: { Authorization: `Bearer ${s.token}` },
            signal: AbortSignal.timeout(20000),
        });
        const body = await r.text();
        let json = null;
        try { json = JSON.parse(body); } catch { /* not JSON */ }
        return [r.status === 200 && json?.acknowledge === 'success', body.slice(0, 1000)];
    } catch (err) {
        return [false, `Network error: ${err.message}`];
    }
}

/** Send (or dry-run) an SMS and write it to sms_log. Returns true on success. */
export async function sendSms(memberId, phone, message, type, dueDate = null) {
    let ok, resp, status;
    if (cfg.sms.dryRun) {
        [ok, resp, status] = [true, 'Dry run – not sent', 'dry-run'];
    } else {
        [ok, resp] = await sendSmsGateway(phone, message);
        status = ok ? 'sent' : 'failed';
    }
    db.prepare(`INSERT INTO sms_log (member_id, phone, type, due_date, message, status, response, created_at)
        VALUES (?,?,?,?,?,?,?,?)`).run(memberId ?? null, phone, type, dueDate ?? null, message, status, resp, nowLocal());
    return ok;
}

export function alreadySent(memberId, type, dueDate) {
    return !!db.prepare(`SELECT 1 FROM sms_log WHERE member_id = ? AND type = ? AND due_date = ?
        AND status IN ('sent','dry-run') LIMIT 1`).get(memberId, type, dueDate);
}

/** Monthly payment reminders: before / on / after the due date, once each per due date. */
export async function runReminders() {
    const t = today();
    const rules = [];
    if (cfg.remindDaysBefore > 0) rules.push(['before', addDays(t, cfg.remindDaysBefore)]);
    if (cfg.remindOnDueDate !== false) rules.push(['due', t]);
    if (cfg.remindDaysAfter > 0) rules.push(['overdue', addDays(t, -cfg.remindDaysAfter)]);

    let sent = 0, skipped = 0, failed = 0;
    const st = db.prepare("SELECT * FROM members WHERE status = 'active' AND sms_enabled = 1 AND expiry_date = ?");
    for (const [type, date] of rules) {
        for (const m of st.all(date)) {
            if (alreadySent(m.id, type, m.expiry_date)) { skipped++; continue; }
            const ok = await sendSms(m.id, m.phone, renderSms(type, m), type, m.expiry_date);
            ok ? sent++ : failed++;
            if (!cfg.sms.dryRun) await new Promise(r => setTimeout(r, 300));
        }
    }
    return { sent, skipped, failed };
}
