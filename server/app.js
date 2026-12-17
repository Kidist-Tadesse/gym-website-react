/**
 * PowerHouse Fitness – backend (Node.js + Express + SQLite)
 *
 * One server for everything:
 *   /              the website            (React, built into dist/)
 *   /admin/...     the admin screens      (React, same build)
 *   /api/join      website form           (public)
 *   /api/admin/... admin JSON API         (login required)
 *
 *   npm run serve   builds the React app and starts this server
 */
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import cfg, { ROOT } from './src/config.js';
import './src/db.js';
import { sessionMiddleware, checkCsrf, runReminders } from './src/lib.js';
import authRoutes from './src/routes/auth.js';
import memberRoutes from './src/routes/members.js';
import dashboardRoutes from './src/routes/dashboard.js';
import paymentRoutes from './src/routes/payments.js';
import settingsRoutes from './src/routes/settings.js';
import smsRoutes from './src/routes/sms.js';
import reminderRoutes from './src/routes/reminders.js';
import leadRoutes, { publicLeadApi } from './src/routes/leads.js';

const app = express();
app.set('trust proxy', true);        // correct IP / https behind cPanel's proxy
app.disable('x-powered-by');

/* ---------------- API ---------------- */
const json = express.json({ limit: '50kb' });
publicLeadApi(app, json);                       // POST /api/join

const admin = express.Router();
admin.use(json, sessionMiddleware);
admin.use((req, res, next) => {
    res.set({ 'X-Robots-Tag': 'noindex', 'Cache-Control': 'no-store' });
    if (req.method !== 'GET' && req.path !== '/login') return checkCsrf(req, res, next);
    next();
});
authRoutes(admin);
dashboardRoutes(admin);
memberRoutes(admin);
paymentRoutes(admin);
settingsRoutes(admin);
reminderRoutes(admin);
leadRoutes(admin);
if (cfg.smsEnabled) smsRoutes(admin);
app.use('/api/admin', admin);
app.use('/api', (req, res) => res.status(404).json({ ok: false, error: 'Not found' }));

/* ---------------- React app (website + admin screens) ---------------- */
const dist = path.join(ROOT, '..', 'dist');
if (fs.existsSync(path.join(dist, 'index.html'))) {
    app.use(express.static(dist, { index: false, maxAge: '1h' }));
    // Any other page address (e.g. /admin/members) is handled by React in the browser
    app.get('/{*splat}', (req, res) => {
        if (req.path.startsWith('/admin')) res.set({ 'X-Robots-Tag': 'noindex', 'X-Frame-Options': 'DENY' });
        res.set('Cache-Control', 'no-cache');
        res.sendFile(path.join(dist, 'index.html'));
    });
} else {
    app.get('/{*splat}', (req, res) => res.status(503).send('The website is not built yet. Run: npm run build'));
}

app.use((err, req, res, next) => {
    console.error(err);
    if (res.headersSent) return next(err);
    res.status(err.status || 500).json({ ok: false, error: err.status === 400 ? 'Bad request' : 'Server error: ' + err.message });
});

/* ---------- Daily SMS reminders inside the app (only if smsEnabled) ----------
 * Checks every 30 minutes; after `reminderHour` it sends today's reminders.
 * Each reminder is sent only once per due date, so repeated checks are safe. */
if (cfg.smsEnabled && cfg.autoReminders !== false) {
    const { today } = await import('./src/lib.js');
    let lastDay = '';
    const tick = async () => {
        if (new Date().getHours() < (cfg.reminderHour ?? 9) || lastDay === today()) return;
        lastDay = today();
        try {
            const x = await runReminders();
            console.log(`${new Date().toLocaleString()} reminders: sent=${x.sent} skipped=${x.skipped} failed=${x.failed}`);
        } catch (err) { console.error('Reminder error:', err); lastDay = ''; }
    };
    setInterval(tick, 30 * 60 * 1000).unref();
    setTimeout(tick, 10 * 1000).unref();
}

const port = Number(process.env.PORT) || cfg.port || 3000;
app.listen(port, () => {
    console.log(`Website:  http://localhost:${port}/`);
    console.log(`Admin:    http://localhost:${port}/admin`);
});
