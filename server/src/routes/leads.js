/**
 * Website join / free-trial requests.
 *  - publicLeadApi(app, json): POST /api/join  (used by the website form, no login)
 *  - leadRoutes(r):            "Requests" screen of the admin
 */
import { db } from '../db.js';
import { nowLocal, requireLogin } from '../lib.js';

const clean = (v, max) => String(v ?? '').replace(/<[^>]*>/g, '').replace(/[\r\n]+/g, ' ').trim().slice(0, max);

// At most 5 requests per hour per visitor (stops spam)
const hits = new Map();
const WINDOW = 60 * 60 * 1000, MAX = 5;

export function publicLeadApi(app, json) {
    app.post('/api/join', json, (req, res) => {
        const b = req.body || {};
        if (b.website) return res.json({ ok: true });          // honeypot: bots fill this hidden field

        const now = Date.now();
        const list = (hits.get(req.ip) || []).filter(t => now - t < WINDOW);
        if (list.length >= MAX) return res.status(429).json({ ok: false, error: 'Too many requests. Please try later.' });

        const name = clean(b.name, 80);
        const phone = clean(b.phone, 20);
        const email = clean(b.email, 100);
        const plan = clean(b.plan || 'Free Trial', 30);
        const message = String(b.message ?? '').replace(/<[^>]*>/g, '').trim().slice(0, 1000);

        if (!name || !phone) return res.status(422).json({ ok: false, error: 'Name and phone are required' });
        if (!/^[0-9+\-\s()]{7,20}$/.test(phone)) return res.status(422).json({ ok: false, error: 'Invalid phone number' });
        if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(422).json({ ok: false, error: 'Invalid email' });

        list.push(now);
        hits.set(req.ip, list);
        db.prepare('INSERT INTO leads (name, phone, email, plan, message, created_at) VALUES (?,?,?,?,?,?)')
            .run(name, phone, email || null, plan, message || null, nowLocal());
        res.json({ ok: true });
    });
}

export default function leadRoutes(r) {

    r.get('/requests', requireLogin, (req, res) => {
        const f = req.query.f === 'all' ? 'all' : 'new';
        const rows = db.prepare(`SELECT * FROM leads ${f === 'new' ? "WHERE status <> 'joined'" : ''}
            ORDER BY (status = 'new') DESC, id DESC LIMIT 300`).all();
        const open = db.prepare("SELECT COUNT(*) AS n FROM leads WHERE status = 'new'").get().n;
        res.json({ rows, open });
    });

    r.get('/requests/:id', requireLogin, (req, res) => {
        const lead = db.prepare('SELECT * FROM leads WHERE id = ?').get(Number(req.params.id) || 0);
        if (!lead) return res.status(404).json({ ok: false, error: 'Request not found' });
        res.json({ lead });
    });

    r.post('/requests/:id/contacted', requireLogin, (req, res) => {
        db.prepare("UPDATE leads SET status = 'contacted' WHERE id = ? AND status = 'new'").run(Number(req.params.id) || 0);
        res.json({ ok: true });
    });

    r.delete('/requests/:id', requireLogin, (req, res) => {
        db.prepare('DELETE FROM leads WHERE id = ?').run(Number(req.params.id) || 0);
        res.json({ ok: true });
    });
}
