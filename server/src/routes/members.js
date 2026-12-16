import { db, tx } from '../db.js';
import {
    today, addDays, isYmd, daysUntil, normalizePhone, sportsList, memberSports, getMember,
    reminderCount, requireLogin, sendSms, renderSms, SMS,
} from '../lib.js';

export default function memberRoutes(r) {

    /* ----- list (with filters + stats) ----- */
    r.get('/members', requireLogin, (req, res) => {
        const filter = String(req.query.f || 'all');
        const q = String(req.query.q || '').trim();
        const sport = parseInt(req.query.sport, 10) || 0;
        const t = today(), week = addDays(t, 7);

        let where = ["status <> 'cancelled'"];
        const args = [];
        if (filter === 'soon') { where.push('expiry_date BETWEEN ? AND ?'); args.push(t, week); }
        if (filter === 'overdue') { where.push('expiry_date < ?'); args.push(t); }
        if (filter === 'active') { where.push('expiry_date >= ?'); args.push(t); }
        if (filter === 'cancelled') where = ["status = 'cancelled'"];
        if (q) {
            const digits = q.replace(/\D/g, '').replace(/^0+/, '');
            where.push('(full_name LIKE ? OR phone LIKE ?)');
            args.push(`%${q}%`, digits ? `%${digits}%` : `%${q}%`);
        }
        if (sport) { where.push('id IN (SELECT member_id FROM member_sports WHERE sport_id = ?)'); args.push(sport); }

        const members = db.prepare(`SELECT * FROM members WHERE ${where.join(' AND ')} ORDER BY expiry_date LIMIT 500`).all(...args)
            .map(m => ({ ...m, days: daysUntil(m.expiry_date) }));
        const stats = db.prepare(`SELECT
            COALESCE(SUM(status <> 'cancelled'), 0) AS total,
            COALESCE(SUM(status <> 'cancelled' AND expiry_date >= ?), 0) AS active,
            COALESCE(SUM(status <> 'cancelled' AND expiry_date BETWEEN ? AND ?), 0) AS soon,
            COALESCE(SUM(status <> 'cancelled' AND expiry_date < ?), 0) AS overdue
            FROM members`).get(t, t, week, t);
        const smsToday = db.prepare('SELECT COUNT(*) AS n FROM sms_log WHERE substr(created_at, 1, 10) = ?').get(t).n;
        res.json({ members, stats, smsToday, toRemind: reminderCount() });
    });

    /* ----- sports (all, incl. inactive; the form decides what to show) ----- */
    r.get('/sports', requireLogin, (req, res) => res.json({ sports: sportsList(false) }));

    /* ----- one member + sports + payment history ----- */
    r.get('/members/:id', requireLogin, (req, res) => {
        const member = getMember(req.params.id);
        if (!member) return res.status(404).json({ ok: false, error: 'Member not found' });
        const history = db.prepare('SELECT * FROM payments WHERE member_id = ? ORDER BY paid_on DESC, id DESC LIMIT 20').all(member.id);
        res.json({ member, sports: [...memberSports(member.id).values()], history });
    });

    /* ----- validate + price a member form ----- */
    function parse(b, existingId) {
        const allowed = new Map(sportsList(true).map(s => [Number(s.id), s]));
        if (existingId) {
            const all = new Map(sportsList(false).map(s => [Number(s.id), s]));
            for (const sid of memberSports(existingId).keys()) allowed.set(sid, all.get(sid));
        }
        const m = {
            full_name: String(b.full_name || '').trim().slice(0, 100),
            start_date: String(b.start_date || ''),
            expiry_date: String(b.expiry_date || ''),
            sms_enabled: b.sms_enabled ? 1 : 0,
            status: ['active', 'frozen', 'cancelled'].includes(b.status) ? b.status : 'active',
            notes: String(b.notes || '').trim().slice(0, 255),
        };
        const phone = normalizePhone(b.phone);
        m.phone = phone || '';

        const rows = [];
        let total = 0;
        for (const x of [].concat(b.sports ?? [])) {
            const sid = parseInt(x?.id, 10);
            const s = allowed.get(sid);
            if (!s || rows.some(r2 => r2.sid === sid)) continue;
            const rent = s.rent_item && x.rent ? 1 : 0;
            const rentFee = rent ? Number(s.rent_fee) : 0;
            rows.push({ sid, rent, fee: Number(s.monthly_fee), rentFee, name: s.name });
            total += Number(s.monthly_fee) + rentFee;
        }
        m.plan = rows.map(x => x.name + (x.rent ? ' (+rent)' : '')).join(' + ').slice(0, 255);
        const feeIn = String(b.monthly_fee ?? '').trim();
        m.monthly_fee = feeIn === '' ? total : Math.max(0, Number(feeIn) || 0);

        const errors = [];
        if (!m.full_name) errors.push('Name is required.');
        if (!phone) errors.push('Enter a valid Ethiopian mobile number (e.g. 0911223344).');
        if (!rows.length) errors.push('Choose at least one sport.');
        if (!isYmd(m.start_date) || !isYmd(m.expiry_date)) errors.push('Invalid date.');
        return { m, rows, errors };
    }

    function save(id, m, rows, leadId) {
        return tx(() => {
            const vals = [m.full_name, m.phone, m.plan, m.monthly_fee, m.start_date, m.expiry_date, m.sms_enabled, m.status, m.notes];
            let mid = id;
            if (id) {
                db.prepare(`UPDATE members SET full_name=?, phone=?, plan=?, monthly_fee=?, start_date=?, expiry_date=?,
                    sms_enabled=?, status=?, notes=? WHERE id=?`).run(...vals, id);
                db.prepare('DELETE FROM member_sports WHERE member_id = ?').run(id);
            } else {
                mid = Number(db.prepare(`INSERT INTO members (full_name, phone, plan, monthly_fee, start_date, expiry_date,
                    sms_enabled, status, notes, created_at) VALUES (?,?,?,?,?,?,?,?,?,?)`).run(...vals, today()).lastInsertRowid);
            }
            const ins = db.prepare('INSERT INTO member_sports (member_id, sport_id, needs_rent, fee, rent_fee) VALUES (?,?,?,?,?)');
            for (const x of rows) ins.run(mid, x.sid, x.rent, x.fee, x.rentFee);
            if (leadId) db.prepare("UPDATE leads SET status = 'joined' WHERE id = ?").run(leadId);
            return mid;
        });
    }

    r.post('/members', requireLogin, (req, res) => {
        const { m, rows, errors } = parse(req.body || {}, 0);
        if (errors.length) return res.status(422).json({ ok: false, errors });
        const id = save(0, m, rows, parseInt(req.body.lead, 10) || 0);
        res.json({ ok: true, id });
    });

    r.put('/members/:id', requireLogin, (req, res) => {
        const id = Number(req.params.id) || 0;
        if (!getMember(id)) return res.status(404).json({ ok: false, error: 'Member not found' });
        const { m, rows, errors } = parse(req.body || {}, id);
        if (errors.length) return res.status(422).json({ ok: false, errors });
        save(id, m, rows, 0);
        res.json({ ok: true, id });
    });

    r.delete('/members/:id', requireLogin, (req, res) => {
        db.prepare('DELETE FROM members WHERE id = ?').run(Number(req.params.id) || 0);
        res.json({ ok: true });
    });

    /* ----- SMS reminder now (only when smsEnabled) ----- */
    r.post('/members/:id/remind', requireLogin, async (req, res) => {
        if (!SMS) return res.status(404).json({ ok: false, error: 'SMS is off' });
        const m = getMember(req.params.id);
        if (!m) return res.status(404).json({ ok: false, error: 'Member not found' });
        const d = daysUntil(m.expiry_date);
        const tpl = d < 0 ? 'overdue' : d === 0 ? 'due' : 'before';
        const ok = await sendSms(m.id, m.phone, renderSms(tpl, m), 'manual', m.expiry_date);
        res.json({ ok, message: ok ? `Reminder sent to ${m.full_name}.` : 'SMS failed – check the SMS log.' });
    });
}
