import { db, tx } from '../db.js';
import { sportsList, paymentMethods, requireLogin, hashPassword, verifyPassword } from '../lib.js';

const text = (v, max) => String(v ?? '').trim().slice(0, max);
const nonNeg = v => Math.max(0, Number(v) || 0);

export default function settingsRoutes(r) {

    r.get('/settings', requireLogin, (req, res) => {
        res.json({ sports: sportsList(false), methods: paymentMethods(false) });
    });

    /** Save a list of rows: rows with an id are updated, rows without are added. */
    function saveRows(res, fn) {
        try {
            tx(fn);
            res.json({ ok: true });
        } catch (err) {
            const dup = /UNIQUE/i.test(err.message);
            res.status(dup ? 409 : 500).json({ ok: false, error: dup ? 'That name already exists. Names must be different.' : `Could not save: ${err.message}` });
        }
    }

    r.put('/settings/sports', requireLogin, (req, res) => {
        saveRows(res, () => {
            const upd = db.prepare('UPDATE sports SET name=?, monthly_fee=?, rent_item=?, rent_fee=?, is_active=?, sort_order=? WHERE id=?');
            const ins = db.prepare('INSERT INTO sports (name, monthly_fee, rent_item, rent_fee, is_active, sort_order) VALUES (?,?,?,?,?,?)');
            for (const x of [].concat(req.body?.rows ?? [])) {
                const name = text(x.name, 60);
                if (!name) continue;
                const item = text(x.rent_item, 60);
                const vals = [name, nonNeg(x.monthly_fee), item || null, item ? nonNeg(x.rent_fee) : 0, x.is_active ? 1 : 0, parseInt(x.sort_order, 10) || 0];
                x.id ? upd.run(...vals, Number(x.id)) : ins.run(...vals);
            }
        });
    });

    r.put('/settings/methods', requireLogin, (req, res) => {
        saveRows(res, () => {
            const upd = db.prepare('UPDATE payment_methods SET name=?, needs_ref=?, is_active=?, sort_order=? WHERE id=?');
            const ins = db.prepare('INSERT INTO payment_methods (name, needs_ref, is_active, sort_order) VALUES (?,?,?,?)');
            for (const x of [].concat(req.body?.rows ?? [])) {
                const name = text(x.name, 40);
                if (!name) continue;
                const vals = [name, x.needs_ref ? 1 : 0, x.is_active ? 1 : 0, parseInt(x.sort_order, 10) || 0];
                x.id ? upd.run(...vals, Number(x.id)) : ins.run(...vals);
            }
        });
    });

    r.post('/settings/password', requireLogin, (req, res) => {
        const { current, new1, new2 } = req.body || {};
        const admin = db.prepare('SELECT * FROM admins WHERE username = ?').get(req.session.user);
        if (!admin || !verifyPassword(current, admin.pass_hash)) return res.status(422).json({ ok: false, error: 'Current password is wrong.' });
        if (String(new1 ?? '').length < 8) return res.status(422).json({ ok: false, error: 'New password must be at least 8 characters.' });
        if (new1 !== new2) return res.status(422).json({ ok: false, error: 'The two new passwords are different.' });
        db.prepare('UPDATE admins SET pass_hash = ? WHERE id = ?').run(hashPassword(new1), admin.id);
        res.json({ ok: true, message: 'Password changed.' });
    });
}
