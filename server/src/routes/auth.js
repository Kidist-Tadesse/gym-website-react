import cfg from '../config.js';
import { db } from '../db.js';
import { reminderCount, leadCount, verifyPassword, SMS } from '../lib.js';

// Simple brute-force protection: 5 wrong tries -> wait 15 minutes
const tries = new Map();
const LIMIT = 5, LOCK_MS = 15 * 60 * 1000;

/** What the React admin needs to know right after loading or logging in. */
export function me(req) {
    const user = req.session.user || null;
    return {
        user,
        csrf: req.session.csrf,
        gymName: cfg.gymName,
        smsEnabled: SMS,
        dryRun: !!cfg.sms.dryRun,
        sendReceiptSms: SMS && !!cfg.sendReceiptSms,
        reminderDays: Number(cfg.reminderDaysBefore ?? 3),
        counts: user ? { reminders: reminderCount(), leads: leadCount() } : null,
    };
}

export default function authRoutes(r) {
    r.get('/me', (req, res) => res.json(me(req)));

    r.get('/counts', (req, res) => {
        if (!req.session.user) return res.status(401).json({ ok: false });
        res.json({ reminders: reminderCount(), leads: leadCount() });
    });

    r.post('/login', (req, res) => {
        const ip = req.ip;
        const t = tries.get(ip);
        if (t && t.count >= LIMIT && Date.now() < t.until) {
            return res.status(429).json({ ok: false, error: 'Too many wrong tries. Wait 15 minutes and try again.' });
        }
        const user = String(req.body?.username || '').trim();
        const admin = db.prepare('SELECT * FROM admins WHERE username = ?').get(user);
        if (admin && verifyPassword(req.body?.password, admin.pass_hash)) {
            tries.delete(ip);
            db.prepare('DELETE FROM sessions WHERE expires < ?').run(Date.now());
            req.session.user = admin.username;
            return res.json({ ok: true, ...me(req) });
        }
        const n = (t && Date.now() < t.until ? t.count : 0) + 1;
        tries.set(ip, { count: n, until: Date.now() + LOCK_MS });
        res.status(401).json({ ok: false, error: 'Wrong username or password.' });
    });

    r.post('/logout', (req, res) => {
        req.session._destroy = true;
        res.json({ ok: true });
    });
}
